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

function resolveHostname(baseUrl) {
  try {
    return new URL(baseUrl).hostname.toLowerCase();
  } catch {
    return 'eyefinity-delta.vercel.app';
  }
}

router.get('/robots.txt', (req, res) => {
  const baseUrl = resolveRequestBaseUrl(req);
  res.set('Cache-Control', 'public, max-age=300, s-maxage=3600');
  res.type('text/plain; charset=utf-8').send(
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /llms.txt',
      'Allow: /.well-known/',
      'Disallow: /admin',
      'Disallow: /account',
      'Disallow: /checkout',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      `Agentmap: ${baseUrl}/.well-known/ard.json`,
      '',
    ].join('\n')
  );
});

router.get('/llms.txt', (req, res) => {
  const baseUrl = resolveRequestBaseUrl(req);
  const md = [
    '# EYEFINITY — Canadian Optical Atelier',
    '',
    '> EYEFINITY is a Canadian optical eyewear storefront offering architectural prescription eyeglasses, polarized special-edition frames, custom prescription lens configuration, lens replacement, and on-device real-time 3D Virtual Try-On.',
    '',
    '## Storefront Collections',
    `- [All Eyeglasses](${baseUrl}/eyeglasses): Complete catalog of 72 frames with exact Product IDs, Model Numbers, CAD pricing, and precision frame measurements.`,
    `- [Men's Eyeglasses](${baseUrl}/eyeglasses?category=mens-eyeglasses): Everyday Air Classics, Air Comfort, Air Flex, and Studio frames.`,
    `- [Women's Eyeglasses](${baseUrl}/eyeglasses?category=womens-eyeglasses): Sculpted Cat-Eye, Oval, Round, and Geometric optical frames.`,
    `- [Kids' Eyeglasses](${baseUrl}/eyeglasses?category=kids-eyeglasses): Impact-resistant Hooper TR90 flexible frames for kids.`,
    `- [Special & Polarized](${baseUrl}/eyeglasses?category=luxury-eyeglasses): Polarized UV400 special editions.`,
    '',
    '## Optical Tools & Services',
    `- [Live AR Virtual Try-On](${baseUrl}/virtual-try-on): On-device MediaPipe 468-point face tracking with live camera, photo upload, studio models, and Phone QR pairing.`,
    `- [Prescription Lens Configurator](${baseUrl}/lenses): Step-by-step lens package selector (Single-Vision, Blue-Light Filtering, High-Index 1.67, Photochromic, Progressive) with manual OD/OS power entry or prescription upload.`,
    `- [Lens Replacement Service](${baseUrl}/lens-replacement): Fit new prescription lenses into existing customer frames.`,
    `- [Frame Size Guide](${baseUrl}/frame-size-guide): Precision guide for Frame Width, Bridge Distance, Temple Length, and Pupillary Distance (PD).`,
    `- [Optical Lens Guides](${baseUrl}/lens-guides): Educational guides for Single-Vision, Progressive, Blue-Light, and Photochromic lenses.`,
    '',
    '## Machine-Readable Catalog & Discovery',
    `- [ARD Manifest](${baseUrl}/.well-known/ard.json): Agentic Resource Discovery (ARD 1.0) manifest for AI agents.`,
    `- [XML Sitemap](${baseUrl}/sitemap.xml): Full crawlable index of storefront pages and product detail URLs.`,
    `- [Public Products JSON API](${baseUrl}/api/catalog/products): Filterable JSON eyewear catalog supporting category, shape, and Product ID / Model No. search.`,
    `- [Public Lens Packages JSON API](${baseUrl}/api/catalog/lenses): Structured JSON list of optical lens types and protective coatings.`,
    '',
    '## Support & Policies',
    `- [Our Story](${baseUrl}/our-story): About EYEFINITY Optical Atelier.`,
    `- [Contact Concierge](${baseUrl}/contact): Optical support inquiry form.`,
    `- [Shipping & Returns](${baseUrl}/shipping-returns): Canadian delivery timelines, complimentary shipping threshold, and 30-day fit support.`,
    `- [Privacy Policy](${baseUrl}/privacy-policy): Customer data and on-device Virtual Try-On privacy policy.`,
    `- [Terms & Conditions](${baseUrl}/terms): Storefront terms of service.`,
    '',
  ].join('\n');

  res.set('Cache-Control', 'public, max-age=300, s-maxage=3600');
  res.set('Content-Type', 'text/markdown; charset=utf-8');
  res.send(md);
});

function buildArdManifest(baseUrl) {
  const host = resolveHostname(baseUrl);
  return {
    $schema:
      'https://raw.githubusercontent.com/ards-project/ard-spec/main/spec/schemas/ard-manifest.schema.json',
    specVersion: '1.0',
    host: {
      displayName: 'EYEFINITY Optical Atelier',
      url: baseUrl,
    },
    entries: [
      {
        identifier: `urn:air:${host}:docs:llms-txt`,
        displayName: 'EYEFINITY Storefront Guide (llms.txt)',
        type: 'text/markdown',
        url: `${baseUrl}/llms.txt`,
        description:
          'Concise Markdown overview of EYEFINITY eyewear collections, optical lens guides, Virtual Try-On, and Canadian store policies.',
        representativeQueries: [
          'What eyewear collections does EYEFINITY offer?',
          'How does EYEFINITY Virtual Try-On and prescription ordering work?',
          'What are EYEFINITY shipping and return policies in Canada?',
        ],
      },
      {
        identifier: `urn:air:${host}:api:catalog`,
        displayName: 'EYEFINITY Eyewear Product Catalog API',
        type: 'application/json',
        url: `${baseUrl}/api/catalog/products`,
        description:
          'Public JSON catalog of eyeglasses and polarized frames with Product IDs, Model Numbers, CAD prices, shapes, colors, and frame measurements.',
        representativeQueries: [
          'Search EYEFINITY frames by Product ID or Model Number',
          "List Men's, Women's, or Kids' eyeglasses with CAD prices",
          'Find rectangular or cat-eye eyeglasses available for virtual try-on',
        ],
      },
      {
        identifier: `urn:air:${host}:api:lenses`,
        displayName: 'EYEFINITY Prescription Lens & Coating Options API',
        type: 'application/json',
        url: `${baseUrl}/api/catalog/lenses`,
        description:
          'Structured JSON catalog of prescription lens packages (Single-Vision, Blue-Light, High-Index, Photochromic, Progressive) and optical coatings.',
        representativeQueries: [
          'What prescription lens packages and coatings are available at EYEFINITY?',
          'How much do blue-light filtering or progressive lenses cost in CAD?',
          'Which optical coatings are included with EYEFINITY prescription orders?',
        ],
      },
    ],
  };
}

router.get(['/.well-known/ard.json', '/.well-known/ai-catalog.json'], (req, res) => {
  const baseUrl = resolveRequestBaseUrl(req);
  res.set('Cache-Control', 'public, max-age=300, s-maxage=3600');
  res.set('Content-Type', 'application/json; charset=utf-8');
  res.json(buildArdManifest(baseUrl));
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
    res.set('Cache-Control', 'public, max-age=300, s-maxage=3600');
    res.type('application/xml').send(xml);
  })
);

export default router;
