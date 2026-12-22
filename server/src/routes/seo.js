import express from 'express';
import { config } from '../config.js';
import { getDb } from '../db/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

function resolveRequestBaseUrl(req) {
  const host = req.get('host');
  if (host) {
    const proto = req.headers['x-forwarded-proto']?.split(',')[0]?.trim() || req.protocol || 'https';
    return `${proto}://${host}`.replace(/\/$/, '');
  }
  return config.publicSiteUrl.replace(/\/$/, '');
}

router.get('/robots.txt', (req, res) => {
  const baseUrl = resolveRequestBaseUrl(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nDisallow: /account\nDisallow: /checkout\n\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

router.get(
  '/sitemap.xml',
  asyncHandler(async (req, res) => {
    const baseUrl = resolveRequestBaseUrl(req);
    const staticRoutes = [
      '/',
      '/shop',
      '/eyeglasses',
      '/sunglasses',
      '/lenses',
      '/lens-replacement',
      '/lens-guides',
      '/lens-guides/single-vision',
      '/lens-guides/progressive',
      '/lens-guides/blue-light',
      '/lens-guides/photochromic',
      '/frame-size-guide',
      '/virtual-try-on',
      '/our-story',
      '/contact',
      '/privacy-policy',
      '/terms',
      '/shipping-returns',
    ];

    const db = getDb();
    const products = await db.all(
      'SELECT slug, updated_at FROM products WHERE is_visible = 1 ORDER BY id ASC'
    );

    const urls = [
      ...staticRoutes.map(
        (route) =>
          `  <url>\n    <loc>${baseUrl}${route}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${
            route === '/' ? '1.0' : '0.8'
          }</priority>\n  </url>`
      ),
      ...products.map(
        (p) =>
          `  <url>\n    <loc>${baseUrl}/product/${p.slug}</loc>\n    <lastmod>${String(
            p.updated_at
          ).slice(0, 10)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
      '\n'
    )}\n</urlset>`;
    res.type('application/xml').send(xml);
  })
);

export default router;
