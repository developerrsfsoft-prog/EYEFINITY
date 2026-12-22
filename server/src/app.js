import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import {
  attachAuth,
  ensureCsrfCookie,
  ensureSessionToken,
  verifyCsrf,
} from './middleware/auth.js';
import { asyncHandler } from './utils/asyncHandler.js';

import authRoutes from './routes/auth.js';
import catalogRoutes from './routes/catalog.js';
import prescriptionRoutes from './routes/prescriptions.js';
import cartRoutes from './routes/cart.js';
import wishlistRoutes from './routes/wishlist.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import lensReplacementRoutes from './routes/lensReplacement.js';
import publicFormsRoutes from './routes/publicForms.js';
import adminRoutes from './routes/admin.js';
import seoRoutes from './routes/seo.js';
import tryonRoutes from './routes/tryon.js';

let dbInitPromise = null;
export function ensureDbReady() {
  if (!dbInitPromise) {
    dbInitPromise = seedDatabase().catch((err) => {
      dbInitPromise = null;
      throw err;
    });
  }
  return dbInitPromise;
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  // HTTP Security Headers (relaxed CSP for MediaPipe WASM & Google Fonts)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "'unsafe-eval'",
            "'wasm-unsafe-eval'",
            'blob:',
            'https://cdn.jsdelivr.net',
          ],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://cdn.jsdelivr.net',
            'https://storage.googleapis.com',
          ],
          mediaSrc: ["'self'", 'blob:'],
          workerSrc: ["'self'", 'blob:'],
        },
      },
    })
  );

  const staticAllowedOrigins = new Set([
    config.clientOrigin,
    config.publicSiteUrl,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5000',
    'http://localhost:5055',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:5000',
    'http://127.0.0.1:5055',
  ]);
  const dynamicOriginPattern =
    /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$|^https:\/\/[a-z0-9-]+\.vercel\.app$/i;

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || staticAllowedOrigins.has(origin) || dynamicOriginPattern.test(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser());

  // Rate limiting
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please try again shortly.' },
  });

  app.use('/api', apiLimiter);
  app.use('/api/auth/login', authLimiter);
  app.use('/api/auth/register', authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);

  // Ensure Turso / libSQL migrations & seed are initialized before handling requests
  const dbReadyMiddleware = asyncHandler(async (_req, _res, next) => {
    await ensureDbReady();
    next();
  });

  // Serve Admin-uploaded catalog/CMS assets directly from Turso (works identically locally & on Vercel)
  const serveUploadedAsset = asyncHandler(async (req, res, next) => {
    const safeName = path.basename(req.params.filename || '');
    if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
      return res.status(400).json({ error: 'Invalid asset filename.' });
    }
    await ensureDbReady();
    const db = getDb();
    const asset = await db.get(
      'SELECT mime_type, data_base64 FROM uploaded_assets WHERE filename = ?',
      safeName
    );
    if (asset?.data_base64) {
      res.setHeader('Content-Type', asset.mime_type || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.send(Buffer.from(asset.data_base64, 'base64'));
    }
    // Fallback to local disk uploads dir if present
    const fullPath = path.join(config.publicUploadsDir, safeName);
    if (fs.existsSync(fullPath)) {
      return res.sendFile(fullPath);
    }
    return next();
  });

  app.get('/api/assets/:filename', serveUploadedAsset);
  app.get('/uploads/products/:filename', serveUploadedAsset);

  // SEO endpoints (robots.txt & sitemap.xml)
  app.use('/', dbReadyMiddleware, seoRoutes);

  // Health check
  app.get(
    '/api/health',
    dbReadyMiddleware,
    asyncHandler(async (_req, res) => {
      const db = getDb();
      await db.get('SELECT 1 AS ok');
      res.json({
        status: 'ok',
        service: 'eyefinity-api',
        database: db.isTurso ? 'turso-libsql' : 'local-sqlite',
        timestamp: new Date().toISOString(),
      });
    })
  );

  // Public, cookie-free read-only catalog API (eligible for Vercel Edge CDN caching: X-Vercel-Cache: HIT)
  app.use('/api/catalog', dbReadyMiddleware, catalogRoutes);

  // Auth, guest session, and CSRF middleware for stateful/authenticated API routes
  app.use('/api', dbReadyMiddleware, ensureSessionToken, ensureCsrfCookie, attachAuth, verifyCsrf);

  // Mount stateful API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/prescriptions', prescriptionRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/wishlist', wishlistRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/lens-replacement', lensReplacementRoutes);
  app.use('/api/public', publicFormsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/tryon', tryonRoutes);

  // Serve built React frontend locally (Vercel CDN handles static client/dist automatically)
  if (!config.isVercel && fs.existsSync(config.clientDistDir)) {
    app.use(express.static(config.clientDistDir, { maxAge: '1d' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return next();
      }
      res.sendFile(path.join(config.clientDistDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('[API ERROR]', err);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Uploaded file exceeds the maximum allowed size.' });
    }
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error.',
    });
  });

  return app;
}
