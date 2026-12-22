import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(serverRoot, '..');

// Load .env from project root or server root (local dev; Vercel injects process.env directly)
dotenv.config({ path: path.join(projectRoot, '.env') });
dotenv.config({ path: path.join(serverRoot, '.env') });

const isVercel = Boolean(process.env.VERCEL);

const resolveServerPath = (relOrAbs, fallback) => {
  const val = relOrAbs || fallback;
  return path.isAbsolute(val) ? val : path.resolve(serverRoot, val);
};

const vercelPublicUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : '';

export const config = {
  nodeEnv: process.env.NODE_ENV || (isVercel ? 'production' : 'development'),
  isProd: process.env.NODE_ENV === 'production' || isVercel,
  isVercel,
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || vercelPublicUrl || 'http://localhost:5173',
  publicSiteUrl: process.env.PUBLIC_SITE_URL || vercelPublicUrl || 'http://localhost:5173',
  projectRoot,
  serverRoot,
  clientDistDir: path.join(projectRoot, 'client', 'dist'),
  // Turso (libSQL) cloud database credentials — takes priority over local SQLite file
  tursoDatabaseUrl: (process.env.TURSO_DATABASE_URL || '').trim(),
  tursoAuthToken: (process.env.TURSO_AUTH_TOKEN || '').trim(),
  databasePath: resolveServerPath(
    process.env.DATABASE_PATH,
    isVercel ? '/tmp/eyefinity/eyefinity.sqlite' : './data/eyefinity.sqlite'
  ),
  // Private non-public directory for local disk backup of prescription uploads (Turso persists primary copy)
  privatePrescriptionsDir: resolveServerPath(
    process.env.PRIVATE_PRESCRIPTIONS_DIR,
    isVercel ? '/tmp/eyefinity/prescriptions' : './private_storage/prescriptions'
  ),
  // Publicly served directory for local disk product uploads (Turso persists primary copy for Vercel)
  publicUploadsDir: resolveServerPath(
    process.env.PUBLIC_UPLOADS_DIR,
    isVercel ? '/tmp/eyefinity/uploads/products' : './uploads/products'
  ),
  jwtSecret:
    process.env.JWT_SECRET ||
    'eyefinity-dev-jwt-secret-replace-before-production-deployment-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  csrfCookieSecret:
    process.env.CSRF_COOKIE_SECRET ||
    'eyefinity-dev-csrf-secret-replace-before-production-deployment-2026',
  adminSeedEmail: process.env.ADMIN_SEED_EMAIL || 'admin@eyefinity.ca',
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || 'EyefinityAdmin!2026',
  whatsappNumber: (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, ''),
  whatsappDefaultMessage:
    process.env.WHATSAPP_DEFAULT_MESSAGE ||
    'Hello EYEFINITY, I would like assistance choosing frames or prescription lenses.',
  paymentGatewayProvider:
    process.env.PAYMENT_GATEWAY_PROVIDER || 'pending_client_configuration',
  paymentGatewayEnabled: process.env.PAYMENT_GATEWAY_ENABLED === 'true',
};

// Safely ensure writable local temp/storage directories exist (never throw on read-only serverless FS)
for (const dir of [
  path.dirname(config.databasePath),
  config.privatePrescriptionsDir,
  config.publicUploadsDir,
]) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    // Serverless read-only filesystem: Turso stores DB records & uploaded assets cleanly
  }
}
