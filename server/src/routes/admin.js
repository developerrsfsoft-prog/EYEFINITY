import express from 'express';
import { z } from 'zod';
import { getDb, withTransaction } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
import {
  productImageUpload,
  savePublicProductImage,
} from '../middleware/uploads.js';
import { hydrateProducts } from './catalog.js';
import { hydrateOrderById } from './orders.js';
import { sanitizeText, slugify } from '../utils/security.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getSafeSmtpConfig,
  saveSmtpConfig,
  sendContactReplyEmail,
  sendTestSmtpEmail,
} from '../utils/mailer.js';

const router = express.Router();
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  next();
});
router.use(requireAdmin);

let inventoryColsEnsured = false;
async function ensureInventoryColumns(db) {
  if (inventoryColsEnsured) return;
  for (const sql of [
    'ALTER TABLE products ADD COLUMN stock_quantity INTEGER NOT NULL DEFAULT 25',
    'ALTER TABLE products ADD COLUMN sold_count INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 5',
    "ALTER TABLE products ADD COLUMN product_code TEXT DEFAULT ''",
    "ALTER TABLE products ADD COLUMN model_no TEXT DEFAULT ''",
    "ALTER TABLE products ADD COLUMN price_tier TEXT NOT NULL DEFAULT 'Standard'",
    "ALTER TABLE products ADD COLUMN gender_group TEXT NOT NULL DEFAULT 'men'",
    "ALTER TABLE products ADD COLUMN default_size TEXT NOT NULL DEFAULT 'Medium'",
    `ALTER TABLE products ADD COLUMN available_sizes_json TEXT NOT NULL DEFAULT '["Small","Medium","Large"]'`,
    'ALTER TABLE product_variants ADD COLUMN is_visible INTEGER NOT NULL DEFAULT 1',
    "ALTER TABLE lens_types ADD COLUMN category_group TEXT NOT NULL DEFAULT 'single_vision'",
    'ALTER TABLE orders ADD COLUMN discount_cad REAL NOT NULL DEFAULT 0',
    "ALTER TABLE orders ADD COLUMN discount_label TEXT DEFAULT ''",
  ]) {
    try {
      await db.run(sql);
    } catch {
      // Ignore duplicate column error if already migrated
    }
  }
  inventoryColsEnsured = true;
}

function attachInventoryMeta(p) {
  const remaining = Math.max(0, Number(p.stock_quantity ?? 25));
  const sold = Math.max(0, Number(p.sold_count ?? 0));
  const threshold = Math.max(0, Number(p.low_stock_threshold ?? 5));
  const state =
    remaining <= 0 ? 'out_of_stock' : remaining <= threshold ? 'low_stock' : 'in_stock';
  return {
    ...p,
    stock_quantity: remaining,
    remaining_stock: remaining,
    sold_count: sold,
    total_stock: remaining + sold,
    low_stock_threshold: threshold,
    stock_state: state,
  };
}

// 1. Dashboard Overview KPIs & Analytics
router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await ensureInventoryColumns(db);
    const [
      orderStats,
      customerStats,
      productStats,
      rxStats,
      lrStats,
      newsletterRow,
      recentOrders,
      recentMessages,
      catalogByCategory,
      catalogByShape,
      orderStatusBreakdown,
      paymentBreakdown,
      dailyRows,
    ] = await Promise.all([
      db.get(
        `SELECT COUNT(*) AS total_orders,
                COALESCE(SUM(total_cad), 0) AS estimated_revenue_cad,
                SUM(CASE WHEN order_status IN ('received_pending_payment', 'awaiting_prescription') THEN 1 ELSE 0 END) AS pending_orders
         FROM orders`
      ),
      db.get("SELECT COUNT(*) AS total_customers FROM users WHERE role = 'customer'"),
      db.get(
        `SELECT COUNT(*) AS total_products,
                SUM(CASE WHEN is_visible = 1 THEN 1 ELSE 0 END) AS visible_products,
                SUM(CASE WHEN product_type = 'eyeglasses' THEN 1 ELSE 0 END) AS eyeglasses_count,
                SUM(CASE WHEN product_type = 'sunglasses' THEN 1 ELSE 0 END) AS sunglasses_count,
                SUM(CASE WHEN stock_quantity > low_stock_threshold THEN 1 ELSE 0 END) AS in_stock_products,
                SUM(CASE WHEN stock_quantity > 0 AND stock_quantity <= low_stock_threshold THEN 1 ELSE 0 END) AS low_stock_products,
                SUM(CASE WHEN stock_quantity <= 0 THEN 1 ELSE 0 END) AS out_of_stock_products,
                COALESCE(SUM(stock_quantity), 0) AS total_remaining_units,
                COALESCE(SUM(sold_count), 0) AS total_sold_units,
                COALESCE(SUM(stock_quantity + sold_count), 0) AS total_stock_units
         FROM products`
      ),
      db.get(
        `SELECT COUNT(*) AS total_prescriptions,
                SUM(CASE WHEN status IN ('pending_review', 'pending_upload') THEN 1 ELSE 0 END) AS pending_prescriptions
         FROM prescriptions`
      ),
      db.get(
        `SELECT COUNT(*) AS total_requests,
                SUM(CASE WHEN status IN ('submitted', 'awaiting_frame', 'lab_inspection') THEN 1 ELSE 0 END) AS active_requests
         FROM lens_replacement_requests`
      ),
      db.get('SELECT COUNT(*) AS count FROM newsletter_subscribers WHERE is_active = 1'),
      db.all(
        `SELECT id, order_number, customer_name, customer_email, total_cad, order_status, payment_status, prescription_status, created_at
         FROM orders ORDER BY created_at DESC LIMIT 10`
      ),
      db.all('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 6'),
      db.all(
        `SELECT c.name, COUNT(p.id) AS count, ROUND(COALESCE(AVG(p.price_cad), 0), 2) AS avg_price_cad
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         GROUP BY c.id
         ORDER BY count DESC, c.sort_order ASC`
      ),
      db.all(
        `SELECT fs.name, COUNT(p.id) AS count
         FROM frame_shapes fs
         LEFT JOIN products p ON p.frame_shape_id = fs.id
         GROUP BY fs.id
         ORDER BY count DESC, fs.sort_order ASC`
      ),
      db.all(
        `SELECT order_status AS status, COUNT(*) AS count, COALESCE(SUM(total_cad), 0) AS total_cad
         FROM orders
         GROUP BY order_status`
      ),
      db.all(
        `SELECT payment_method AS method, COUNT(*) AS count, COALESCE(SUM(total_cad), 0) AS total_cad
         FROM orders
         GROUP BY payment_method`
      ),
      db.all(
        `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS orders, COALESCE(SUM(total_cad), 0) AS revenue_cad
         FROM orders
         WHERE created_at >= datetime('now', '-6 days')
         GROUP BY substr(created_at, 1, 10)
         ORDER BY day ASC`
      ),
    ]);

    const dailyMap = new Map(dailyRows.map((r) => [r.day, r]));
    const revenueSeries = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
      const match = dailyMap.get(iso);
      revenueSeries.push({
        day: iso,
        label,
        orders: Number(match?.orders || 0),
        revenue_cad: Number(Number(match?.revenue_cad || 0).toFixed(2)),
      });
    }

    res.json({
      stats: {
        ...orderStats,
        ...customerStats,
        ...productStats,
        ...rxStats,
        lens_replacements_total: lrStats.total_requests,
        lens_replacements_active: lrStats.active_requests,
        newsletter_subscribers: newsletterRow?.count || 0,
      },
      analytics: {
        catalogByCategory,
        catalogByShape,
        orderStatusBreakdown,
        paymentBreakdown,
        revenueSeries,
      },
      recentOrders,
      recentMessages,
    });
  })
);

// 2. Product Management CRUD + Image Upload + Stock Inventory
router.get(
  '/products',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await ensureInventoryColumns(db);
    const rows = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       ORDER BY p.sort_order ASC, p.id DESC`
    );
    const hydrated = (await hydrateProducts(db, rows, { includeHiddenVariants: true })).map(
      attachInventoryMeta
    );
    res.json({ products: hydrated });
  })
);

const productSchema = z.object({
  sku: z.string().min(2).max(60),
  product_code: z.string().max(60).optional().default(''),
  model_no: z.string().max(80).optional().default(''),
  name: z.string().min(2).max(160),
  slug: z.string().max(180).optional(),
  category_id: z.number().int().positive(),
  frame_shape_id: z.number().int().positive().nullable().optional(),
  product_type: z
    .enum(['eyeglasses', 'sunglasses', 'accessory', 'lens_package'])
    .default('eyeglasses'),
  subtitle: z.string().max(200).optional().default(''),
  description: z.string().max(2000).optional().default(''),
  material: z.string().max(120).optional().default(''),
  price_cad: z.number().min(0),
  badge: z.string().max(40).optional().default(''),
  lens_width_mm: z.number().int().nullable().optional(),
  bridge_width_mm: z.number().int().nullable().optional(),
  temple_length_mm: z.number().int().nullable().optional(),
  frame_width_mm: z.number().int().nullable().optional(),
  measurement_code: z.string().max(40).optional().default(''),
  fit_category: z.string().max(40).optional().default('Medium'),
  price_tier: z.enum(['Standard', 'Premium', 'Luxury', 'Kids']).optional().default('Standard'),
  gender_group: z.enum(['men', 'women', 'unisex', 'kids']).optional().default('men'),
  default_size: z.enum(['Small', 'Medium', 'Large', 'XL']).optional().default('Medium'),
  available_sizes: z
    .array(z.enum(['Small', 'Medium', 'Large', 'XL']))
    .min(1)
    .optional(),
  is_featured: z.boolean().optional().default(false),
  is_visible: z.boolean().optional().default(true),
  is_placeholder: z.boolean().optional().default(true),
  tryon_supported: z.boolean().optional().default(false),
  tryon_style_key: z.string().max(40).optional().default('rectangle'),
  tryon_color_hex: z.string().max(20).optional().default('#1A1A1A'),
  stock_quantity: z.number().int().min(0).optional().default(25),
  sold_count: z.number().int().min(0).optional().default(0),
  low_stock_threshold: z.number().int().min(0).optional().default(5),
  primary_image_url: z.string().max(400).optional(),
  variants: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        color_name: z.string().min(1).max(60),
        color_hex: z.string().min(4).max(20),
        sku_suffix: z.string().max(20).optional().default(''),
        is_default: z.boolean().optional().default(false),
        is_visible: z.boolean().optional().default(true),
      })
    )
    .optional(),
});

router.post(
  '/products',
  asyncHandler(async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid product payload.' });
    }
    const d = parsed.data;
    const slug = d.slug ? slugify(d.slug) : slugify(d.name);
    const measurementCode =
      d.measurement_code ||
      (d.lens_width_mm && d.bridge_width_mm && d.temple_length_mm
        ? `${d.lens_width_mm} □ ${d.bridge_width_mm} - ${d.temple_length_mm}`
        : '');

    try {
      await ensureInventoryColumns(getDb());
      const stockStatus =
        d.stock_quantity <= 0
          ? 'out_of_stock'
          : d.stock_quantity <= d.low_stock_threshold
          ? 'low_stock'
          : 'in_stock';
      const product = await withTransaction(async (tx) => {
        const availableSizes = d.available_sizes?.length
          ? d.available_sizes
          : ['Small', 'Medium', 'Large'];
        const defaultSize = d.default_size || d.fit_category || 'Medium';
        const info = await tx.run(
          `INSERT INTO products (
            sku, product_code, model_no, name, slug, category_id, frame_shape_id, product_type, subtitle, description,
            material, price_cad, badge, lens_width_mm, bridge_width_mm, temple_length_mm,
            frame_width_mm, measurement_code, fit_category, price_tier, gender_group, default_size, available_sizes_json,
            is_featured, is_visible, is_placeholder, tryon_supported, tryon_style_key, tryon_color_hex,
            stock_quantity, sold_count, low_stock_threshold, stock_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          sanitizeText(d.sku, 60),
          sanitizeText(d.product_code || '', 60),
          sanitizeText(d.model_no || d.sku, 80),
          sanitizeText(d.name, 160),
          slug,
          d.category_id,
          d.frame_shape_id ?? null,
          d.product_type,
          sanitizeText(d.subtitle, 200),
          sanitizeText(d.description, 2000),
          sanitizeText(d.material, 120),
          d.price_cad,
          sanitizeText(d.badge, 40),
          d.lens_width_mm ?? null,
          d.bridge_width_mm ?? null,
          d.temple_length_mm ?? null,
          d.frame_width_mm ?? null,
          measurementCode,
          sanitizeText(defaultSize, 40),
          d.price_tier || 'Standard',
          d.gender_group || 'men',
          defaultSize,
          JSON.stringify(availableSizes),
          d.is_featured ? 1 : 0,
          d.is_visible ? 1 : 0,
          d.is_placeholder ? 1 : 0,
          d.tryon_supported ? 1 : 0,
          sanitizeText(d.tryon_style_key, 40),
          sanitizeText(d.tryon_color_hex, 20),
          d.stock_quantity,
          d.sold_count,
          d.low_stock_threshold,
          stockStatus
        );
        const pid = Number(info.lastInsertRowid);

        if (d.primary_image_url) {
          await tx.run(
            'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 0)',
            pid,
            d.primary_image_url,
            d.name
          );
        }

        const vars = d.variants?.length
          ? d.variants
          : [
              { color_name: 'Matte Black', color_hex: d.tryon_color_hex || '#1A1A1A', sku_suffix: 'BLK', is_default: true, is_visible: true },
              { color_name: 'Midnight Navy', color_hex: '#1E2E4A', sku_suffix: 'NVY', is_default: false, is_visible: true },
              { color_name: 'Havana Tortoise', color_hex: '#6E4224', sku_suffix: 'TOR', is_default: false, is_visible: true },
              { color_name: 'Slate Grey', color_hex: '#5B636E', sku_suffix: 'GRY', is_default: false, is_visible: true },
              { color_name: 'Crystal Silver', color_hex: '#94A3B8', sku_suffix: 'SLV', is_default: false, is_visible: true },
            ];
        for (const v of vars) {
          await tx.run(
            'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
            pid,
            sanitizeText(v.color_name, 60),
            v.color_hex,
            sanitizeText(v.sku_suffix, 20),
            v.is_default ? 1 : 0,
            v.is_visible === false ? 0 : 1
          );
        }

        const row = await tx.get(
          `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                  fs.name AS shape_name, fs.slug AS shape_slug
           FROM products p
           JOIN categories c ON c.id = p.category_id
           LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
           WHERE p.id = ?`,
          pid
        );
        return attachInventoryMeta((await hydrateProducts(tx, [row], { includeHiddenVariants: true }))[0]);
      });
      res.status(201).json({ product });
    } catch (err) {
      res
        .status(400)
        .json({ error: err.message || 'Could not create product (check unique SKU/slug).' });
    }
  })
);

router.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    }
    const db = getDb();
    await ensureInventoryColumns(db);
    const existing = await db.get('SELECT * FROM products WHERE id = ?', pid);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const d = parsed.data;
    const measurementCode =
      d.measurement_code !== undefined
        ? d.measurement_code
        : d.lens_width_mm && d.bridge_width_mm && d.temple_length_mm
        ? `${d.lens_width_mm} □ ${d.bridge_width_mm} - ${d.temple_length_mm}`
        : existing.measurement_code;

    const nextStockQty =
      d.stock_quantity !== undefined ? Math.max(0, d.stock_quantity) : Number(existing.stock_quantity ?? 25);
    const nextSoldCount =
      d.sold_count !== undefined ? Math.max(0, d.sold_count) : Number(existing.sold_count ?? 0);
    const nextLowThresh =
      d.low_stock_threshold !== undefined
        ? Math.max(0, d.low_stock_threshold)
        : Number(existing.low_stock_threshold ?? 5);
    const nextStockStatus =
      nextStockQty <= 0 ? 'out_of_stock' : nextStockQty <= nextLowThresh ? 'low_stock' : 'in_stock';

    const nextDefaultSize = d.default_size ?? d.fit_category ?? existing.default_size ?? existing.fit_category ?? 'Medium';
    const nextAvailableSizesJson = d.available_sizes
      ? JSON.stringify(d.available_sizes)
      : existing.available_sizes_json || '["Small","Medium","Large"]';

    await db.run(
      `UPDATE products SET
        sku = ?, product_code = ?, model_no = ?, name = ?, slug = ?, category_id = ?, frame_shape_id = ?, product_type = ?,
        subtitle = ?, description = ?, material = ?, price_cad = ?, badge = ?,
        lens_width_mm = ?, bridge_width_mm = ?, temple_length_mm = ?, frame_width_mm = ?,
        measurement_code = ?, fit_category = ?, price_tier = ?, gender_group = ?, default_size = ?, available_sizes_json = ?,
        is_featured = ?, is_visible = ?,
        is_placeholder = ?, tryon_supported = ?, tryon_style_key = ?, tryon_color_hex = ?,
        stock_quantity = ?, sold_count = ?, low_stock_threshold = ?, stock_status = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      d.sku ?? existing.sku,
      d.product_code !== undefined ? sanitizeText(d.product_code, 60) : (existing.product_code || ''),
      d.model_no !== undefined ? sanitizeText(d.model_no, 80) : (existing.model_no || existing.sku),
      d.name ?? existing.name,
      d.slug ? slugify(d.slug) : existing.slug,
      d.category_id ?? existing.category_id,
      d.frame_shape_id !== undefined ? d.frame_shape_id : existing.frame_shape_id,
      d.product_type ?? existing.product_type,
      d.subtitle ?? existing.subtitle,
      d.description ?? existing.description,
      d.material ?? existing.material,
      d.price_cad ?? existing.price_cad,
      d.badge ?? existing.badge,
      d.lens_width_mm !== undefined ? d.lens_width_mm : existing.lens_width_mm,
      d.bridge_width_mm !== undefined ? d.bridge_width_mm : existing.bridge_width_mm,
      d.temple_length_mm !== undefined ? d.temple_length_mm : existing.temple_length_mm,
      d.frame_width_mm !== undefined ? d.frame_width_mm : existing.frame_width_mm,
      measurementCode,
      nextDefaultSize,
      d.price_tier ?? existing.price_tier ?? 'Standard',
      d.gender_group ?? existing.gender_group ?? 'men',
      nextDefaultSize,
      nextAvailableSizesJson,
      d.is_featured !== undefined ? (d.is_featured ? 1 : 0) : existing.is_featured,
      d.is_visible !== undefined ? (d.is_visible ? 1 : 0) : existing.is_visible,
      d.is_placeholder !== undefined ? (d.is_placeholder ? 1 : 0) : existing.is_placeholder,
      d.tryon_supported !== undefined ? (d.tryon_supported ? 1 : 0) : existing.tryon_supported,
      d.tryon_style_key ?? existing.tryon_style_key,
      d.tryon_color_hex ?? existing.tryon_color_hex,
      nextStockQty,
      nextSoldCount,
      nextLowThresh,
      nextStockStatus,
      pid
    );

    if (d.primary_image_url) {
      await db.run('UPDATE product_images SET is_primary = 0 WHERE product_id = ?', pid);
      const existingImg = await db.get(
        'SELECT id FROM product_images WHERE product_id = ? AND image_url = ?',
        pid,
        d.primary_image_url
      );
      if (existingImg) {
        await db.run('UPDATE product_images SET is_primary = 1 WHERE id = ?', existingImg.id);
      } else {
        await db.run(
          'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 0)',
          pid,
          d.primary_image_url,
          d.name || existing.name
        );
      }
    }

    if (Array.isArray(d.variants) && d.variants.length > 0) {
      await db.run('DELETE FROM product_variants WHERE product_id = ?', pid);
      for (let idx = 0; idx < d.variants.length; idx++) {
        const v = d.variants[idx];
        await db.run(
          'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
          pid,
          sanitizeText(v.color_name, 60),
          v.color_hex,
          sanitizeText(v.sku_suffix || `V${idx + 1}`, 20),
          v.is_default || idx === 0 ? 1 : 0,
          v.is_visible === false ? 0 : 1
        );
      }
    }

    const row = await db.get(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       WHERE p.id = ?`,
      pid
    );
    res.json({
      product: attachInventoryMeta((await hydrateProducts(db, [row], { includeHiddenVariants: true }))[0]),
    });
  })
);

router.patch(
  '/products/:id/options',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const db = getDb();
    await ensureInventoryColumns(db);
    const existing = await db.get('SELECT * FROM products WHERE id = ?', pid);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    const validSizes = ['Small', 'Medium', 'Large', 'XL'];
    const nextDefaultSize = validSizes.includes(req.body?.default_size)
      ? req.body.default_size
      : existing.default_size || existing.fit_category || 'Medium';

    let nextAvailableSizes;
    if (Array.isArray(req.body?.available_sizes)) {
      nextAvailableSizes = req.body.available_sizes.filter((s) => validSizes.includes(s));
      if (nextAvailableSizes.length === 0) {
        return res.status(400).json({ error: 'At least one frame size must remain visible.' });
      }
    } else {
      try {
        nextAvailableSizes = JSON.parse(existing.available_sizes_json || '["Small","Medium","Large"]');
      } catch {
        nextAvailableSizes = ['Small', 'Medium', 'Large'];
      }
    }

    const validTiers = ['Standard', 'Premium', 'Luxury', 'Kids'];
    const nextTier = validTiers.includes(req.body?.price_tier)
      ? req.body.price_tier
      : existing.price_tier || 'Standard';

    const validGenders = ['men', 'women', 'unisex', 'kids'];
    const nextGender = validGenders.includes(req.body?.gender_group)
      ? req.body.gender_group
      : existing.gender_group || 'men';

    await db.run(
      `UPDATE products
       SET default_size = ?, fit_category = ?, available_sizes_json = ?, price_tier = ?, gender_group = ?, updated_at = datetime('now')
       WHERE id = ?`,
      nextDefaultSize,
      nextDefaultSize,
      JSON.stringify(nextAvailableSizes),
      nextTier,
      nextGender,
      pid
    );

    if (Array.isArray(req.body?.variant_visibility)) {
      for (const item of req.body.variant_visibility) {
        const vid = Number(item.id);
        if (!vid) continue;
        await db.run(
          "UPDATE product_variants SET is_visible = ?, updated_at = datetime('now') WHERE id = ? AND product_id = ?",
          item.is_visible ? 1 : 0,
          vid,
          pid
        );
      }
    }

    const row = await db.get(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       WHERE p.id = ?`,
      pid
    );
    res.json({
      product: attachInventoryMeta((await hydrateProducts(db, [row], { includeHiddenVariants: true }))[0]),
    });
  })
);

router.patch(
  '/products/:id/stock',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const db = getDb();
    await ensureInventoryColumns(db);
    const existing = await db.get('SELECT * FROM products WHERE id = ?', pid);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });

    let nextStock = Number(existing.stock_quantity ?? 25);
    if (req.body?.stock_quantity !== undefined) {
      nextStock = Math.max(0, parseInt(req.body.stock_quantity, 10) || 0);
    } else if (req.body?.add_stock !== undefined) {
      nextStock = Math.max(0, nextStock + (parseInt(req.body.add_stock, 10) || 0));
    }

    const nextSold =
      req.body?.sold_count !== undefined
        ? Math.max(0, parseInt(req.body.sold_count, 10) || 0)
        : Number(existing.sold_count ?? 0);

    const nextThreshold =
      req.body?.low_stock_threshold !== undefined
        ? Math.max(0, parseInt(req.body.low_stock_threshold, 10) || 0)
        : Number(existing.low_stock_threshold ?? 5);

    const nextStatus =
      nextStock <= 0 ? 'out_of_stock' : nextStock <= nextThreshold ? 'low_stock' : 'in_stock';

    await db.run(
      `UPDATE products
       SET stock_quantity = ?, sold_count = ?, low_stock_threshold = ?, stock_status = ?, updated_at = datetime('now')
       WHERE id = ?`,
      nextStock,
      nextSold,
      nextThreshold,
      nextStatus,
      pid
    );

    const updated = await db.get('SELECT * FROM products WHERE id = ?', pid);
    res.json({ product: attachInventoryMeta(updated) });
  })
);

router.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const resDel = await db.run('DELETE FROM products WHERE id = ?', Number(req.params.id));
    if (!resDel.changes) return res.status(404).json({ error: 'Product not found.' });
    res.json({ deleted: true });
  })
);

router.patch(
  '/products/:id/toggle-visibility',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const db = getDb();
    const existing = await db.get('SELECT id, is_visible FROM products WHERE id = ?', pid);
    if (!existing) return res.status(404).json({ error: 'Product not found.' });
    const nextVis = existing.is_visible ? 0 : 1;
    await db.run(
      "UPDATE products SET is_visible = ?, updated_at = datetime('now') WHERE id = ?",
      nextVis,
      pid
    );
    res.json({ id: pid, is_visible: Boolean(nextVis) });
  })
);

router.delete(
  '/products/:id/images/:imageId',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const imgId = Number(req.params.imageId);
    const db = getDb();
    const resDel = await db.run(
      'DELETE FROM product_images WHERE id = ? AND product_id = ?',
      imgId,
      pid
    );
    if (!resDel.changes) return res.status(404).json({ error: 'Product image not found.' });
    // Ensure another image becomes primary if primary was deleted
    const remaining = await db.all(
      'SELECT id, is_primary FROM product_images WHERE product_id = ? ORDER BY is_primary DESC, sort_order ASC',
      pid
    );
    if (remaining.length && !remaining.some((r) => r.is_primary)) {
      await db.run('UPDATE product_images SET is_primary = 1 WHERE id = ?', remaining[0].id);
    }
    res.json({ deleted: true });
  })
);

router.patch(
  '/products/:id/images/:imageId/primary',
  asyncHandler(async (req, res) => {
    const pid = Number(req.params.id);
    const imgId = Number(req.params.imageId);
    const db = getDb();
    const exists = await db.get(
      'SELECT id FROM product_images WHERE id = ? AND product_id = ?',
      imgId,
      pid
    );
    if (!exists) return res.status(404).json({ error: 'Product image not found.' });
    await db.run('UPDATE product_images SET is_primary = 0 WHERE product_id = ?', pid);
    await db.run('UPDATE product_images SET is_primary = 1 WHERE id = ?', imgId);
    res.json({ updated: true });
  })
);

router.post(
  '/products/:id/images',
  productImageUpload.single('image'),
  asyncHandler(async (req, res) => {
    try {
      const pid = Number(req.params.id);
      const db = getDb();
      const product = await db.get('SELECT id, name FROM products WHERE id = ?', pid);
      if (!product) return res.status(404).json({ error: 'Product not found.' });

      const saved = await savePublicProductImage(req.file);
      const isPrimary = req.body?.is_primary !== 'false';
      if (isPrimary) {
        await db.run('UPDATE product_images SET is_primary = 0 WHERE product_id = ?', pid);
      }
      const info = await db.run(
        'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, 0)',
        pid,
        saved.publicUrl,
        sanitizeText(req.body?.alt_text || product.name, 160),
        isPrimary ? 1 : 0
      );

      res.status(201).json({
        image: await db.get('SELECT * FROM product_images WHERE id = ?', info.lastInsertRowid),
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Image upload failed.' });
    }
  })
);

router.post(
  '/upload-image',
  productImageUpload.single('image'),
  asyncHandler(async (req, res) => {
    try {
      const saved = await savePublicProductImage(req.file);
      res.status(201).json({
        image_url: saved.publicUrl,
        filename: saved.filename,
        mime_type: saved.mimeType,
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Image upload failed.' });
    }
  })
);

// 3. Categories, Shapes & Lens Pricing Full CRUD
router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const categories = await db.all(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.id ASC`
    );
    res.json({ categories });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name || '', 100);
    if (name.length < 2) return res.status(400).json({ error: 'Category name is required.' });
    const slug = slugify(req.body?.slug || name);
    const db = getDb();
    try {
      const info = await db.run(
        `INSERT INTO categories (name, slug, description, badge_text, starting_price_cad, image_url, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        name,
        slug,
        sanitizeText(req.body?.description || '', 400),
        sanitizeText(req.body?.badge_text || 'NEW', 40),
        Number(req.body?.starting_price_cad || 39),
        sanitizeText(req.body?.image_url || '/assets/images/collection-optical.jpg', 400),
        Number(req.body?.sort_order || 99),
        req.body?.is_active === false ? 0 : 1
      );
      res.status(201).json({
        category: await db.get('SELECT * FROM categories WHERE id = ?', info.lastInsertRowid),
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Could not create category (duplicate slug).' });
    }
  })
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM categories WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Category not found.' });
    await db.run(
      `UPDATE categories SET name = ?, slug = ?, description = ?, badge_text = ?, starting_price_cad = ?, image_url = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
      sanitizeText(req.body?.name ?? existing.name, 100),
      req.body?.slug ? slugify(req.body.slug) : existing.slug,
      sanitizeText(req.body?.description ?? existing.description, 400),
      sanitizeText(req.body?.badge_text ?? existing.badge_text, 40),
      req.body?.starting_price_cad !== undefined
        ? Number(req.body.starting_price_cad)
        : existing.starting_price_cad,
      req.body?.image_url !== undefined ? sanitizeText(req.body.image_url, 400) : existing.image_url,
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      id
    );
    res.json({ category: await db.get('SELECT * FROM categories WHERE id = ?', id) });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const countRow = await db.get('SELECT COUNT(*) AS c FROM products WHERE category_id = ?', id);
    if (countRow?.c > 0) {
      return res.status(400).json({
        error: `Cannot delete category while ${countRow.c} product(s) are assigned to it. Move or delete those products first.`,
      });
    }
    const del = await db.run('DELETE FROM categories WHERE id = ?', id);
    if (!del.changes) return res.status(404).json({ error: 'Category not found.' });
    res.json({ deleted: true });
  })
);

// Frame Shapes Full CRUD
router.get(
  '/shapes',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const shapes = await db.all(
      `SELECT fs.*, COUNT(p.id) AS product_count
       FROM frame_shapes fs
       LEFT JOIN products p ON p.frame_shape_id = fs.id
       GROUP BY fs.id
       ORDER BY fs.sort_order ASC, fs.id ASC`
    );
    res.json({ shapes });
  })
);

router.post(
  '/shapes',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name || '', 80);
    if (name.length < 2) return res.status(400).json({ error: 'Shape name is required.' });
    const slug = slugify(req.body?.slug || name);
    const db = getDb();
    try {
      const info = await db.run(
        `INSERT INTO frame_shapes (name, slug, description, icon_key, sort_order) VALUES (?, ?, ?, ?, ?)`,
        name,
        slug,
        sanitizeText(req.body?.description || '', 300),
        sanitizeText(req.body?.icon_key || slug, 40),
        Number(req.body?.sort_order || 99)
      );
      res.status(201).json({
        shape: await db.get('SELECT * FROM frame_shapes WHERE id = ?', info.lastInsertRowid),
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Could not create shape.' });
    }
  })
);

router.put(
  '/shapes/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM frame_shapes WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Shape not found.' });
    await db.run(
      'UPDATE frame_shapes SET name = ?, description = ?, icon_key = ? WHERE id = ?',
      sanitizeText(req.body?.name ?? existing.name, 80),
      sanitizeText(req.body?.description ?? existing.description, 300),
      sanitizeText(req.body?.icon_key ?? existing.icon_key, 40),
      id
    );
    res.json({ shape: await db.get('SELECT * FROM frame_shapes WHERE id = ?', id) });
  })
);

router.delete(
  '/shapes/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    await db.run('UPDATE products SET frame_shape_id = NULL WHERE frame_shape_id = ?', id);
    const del = await db.run('DELETE FROM frame_shapes WHERE id = ?', id);
    if (!del.changes) return res.status(404).json({ error: 'Shape not found.' });
    res.json({ deleted: true });
  })
);

// Lens Types & Coatings Full CRUD
router.get(
  '/lenses',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [ltRows, coRows] = await Promise.all([
      db.all('SELECT * FROM lens_types ORDER BY sort_order ASC, id ASC'),
      db.all('SELECT * FROM lens_coatings ORDER BY sort_order ASC, id ASC'),
    ]);
    res.json({
      lensTypes: ltRows.map((lt) => ({
        ...lt,
        compatible_coatings: JSON.parse(lt.compatible_coatings_json || '[]'),
        features: JSON.parse(lt.features_json || '[]'),
      })),
      lensCoatings: coRows.map((co) => ({
        ...co,
        compatible_lens_codes: JSON.parse(co.compatible_lens_codes_json || '[]'),
      })),
    });
  })
);

router.post(
  '/lens-types',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name || '', 100);
    if (name.length < 2) return res.status(400).json({ error: 'Lens type name is required.' });
    const code = slugify(req.body?.code || name);
    const db = getDb();
    try {
      const info = await db.run(
        `INSERT INTO lens_types (
          code, name, slug, category_number, short_description, detailed_description,
          starting_price_cad, requires_prescription, is_placeholder_price,
          compatible_coatings_json, features_json, is_active, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 1, ?)`,
        code,
        name,
        code,
        sanitizeText(req.body?.category_number || '05', 10),
        sanitizeText(req.body?.short_description || '', 400),
        sanitizeText(req.body?.detailed_description || req.body?.short_description || '', 1200),
        Number(req.body?.starting_price_cad || 79),
        req.body?.requires_prescription === false ? 0 : 1,
        JSON.stringify(['anti-reflective', 'scratch-resistant', 'uv400']),
        JSON.stringify(Array.isArray(req.body?.features) ? req.body.features : []),
        Number(req.body?.sort_order || 99)
      );
      res.status(201).json({
        lensType: await db.get('SELECT * FROM lens_types WHERE id = ?', info.lastInsertRowid),
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Could not create lens type.' });
    }
  })
);

router.put(
  '/lens-types/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM lens_types WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Lens type not found.' });
    await db.run(
      `UPDATE lens_types SET name = ?, short_description = ?, detailed_description = ?, starting_price_cad = ?, requires_prescription = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
      sanitizeText(req.body?.name ?? existing.name, 100),
      sanitizeText(req.body?.short_description ?? existing.short_description, 400),
      sanitizeText(req.body?.detailed_description ?? existing.detailed_description, 1200),
      req.body?.starting_price_cad !== undefined
        ? Number(req.body.starting_price_cad)
        : existing.starting_price_cad,
      req.body?.requires_prescription !== undefined
        ? req.body.requires_prescription
          ? 1
          : 0
        : existing.requires_prescription,
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      id
    );
    res.json({ lensType: await db.get('SELECT * FROM lens_types WHERE id = ?', id) });
  })
);

router.delete(
  '/lens-types/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run('DELETE FROM lens_types WHERE id = ?', Number(req.params.id));
    if (!del.changes) return res.status(404).json({ error: 'Lens type not found.' });
    res.json({ deleted: true });
  })
);

router.post(
  '/lens-coatings',
  asyncHandler(async (req, res) => {
    const name = sanitizeText(req.body?.name || '', 100);
    if (name.length < 2) return res.status(400).json({ error: 'Coating name is required.' });
    const code = slugify(req.body?.code || name);
    const price = Number(req.body?.price_cad || 0);
    const db = getDb();
    try {
      const info = await db.run(
        `INSERT INTO lens_coatings (code, name, eyebrow, description, price_cad, price_label, is_included_free, compatible_lens_codes_json, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        code,
        name,
        sanitizeText(req.body?.eyebrow || 'OPTICAL UPGRADE', 60),
        sanitizeText(req.body?.description || '', 400),
        price,
        price === 0 ? 'INCLUDED FREE' : `+C$ ${price.toFixed(2)}`,
        price === 0 ? 1 : 0,
        JSON.stringify(['single-vision', 'progressive', 'blue-light', 'photochromic']),
        Number(req.body?.sort_order || 99)
      );
      res.status(201).json({
        lensCoating: await db.get('SELECT * FROM lens_coatings WHERE id = ?', info.lastInsertRowid),
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Could not create lens coating.' });
    }
  })
);

router.put(
  '/lens-coatings/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM lens_coatings WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Lens coating not found.' });
    const price = req.body?.price_cad !== undefined ? Number(req.body.price_cad) : existing.price_cad;
    await db.run(
      `UPDATE lens_coatings SET name = ?, eyebrow = ?, description = ?, price_cad = ?, price_label = ?, is_included_free = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
      sanitizeText(req.body?.name ?? existing.name, 100),
      sanitizeText(req.body?.eyebrow ?? existing.eyebrow, 60),
      sanitizeText(req.body?.description ?? existing.description, 400),
      price,
      sanitizeText(
        req.body?.price_label ?? (price === 0 ? 'INCLUDED FREE' : `+C$ ${price.toFixed(2)}`),
        40
      ),
      price === 0 ? 1 : 0,
      req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
      id
    );
    res.json({ lensCoating: await db.get('SELECT * FROM lens_coatings WHERE id = ?', id) });
  })
);

router.delete(
  '/lens-coatings/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run('DELETE FROM lens_coatings WHERE id = ?', Number(req.params.id));
    if (!del.changes) return res.status(404).json({ error: 'Lens coating not found.' });
    res.json({ deleted: true });
  })
);

// 4. Orders Management
router.get(
  '/orders',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const ids = await db.all('SELECT id FROM orders ORDER BY created_at DESC');
    const orders = await Promise.all(ids.map((r) => hydrateOrderById(db, r.id)));
    res.json({ orders });
  })
);

router.patch(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      order_status: z
        .enum([
          'received_pending_payment',
          'awaiting_prescription',
          'in_optical_lab',
          'quality_inspection',
          'shipped',
          'delivered',
          'cancelled',
        ])
        .optional(),
      payment_status: z
        .enum(['pending_gateway_configuration', 'unpaid', 'authorized', 'paid', 'refunded'])
        .optional(),
      prescription_status: z.string().max(60).optional(),
      admin_notes: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid order update values.' });
    }
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM orders WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const d = parsed.data;
    await db.run(
      `UPDATE orders SET
        order_status = ?, payment_status = ?, prescription_status = ?, admin_notes = ?,
        updated_at = datetime('now')
       WHERE id = ?`,
      d.order_status ?? existing.order_status,
      d.payment_status ?? existing.payment_status,
      d.prescription_status ?? existing.prescription_status,
      d.admin_notes !== undefined ? sanitizeText(d.admin_notes, 1000) : existing.admin_notes,
      id
    );

    // Auto-restore product stock if an active order is cancelled (or deduct if re-opened)
    if (d.order_status && d.order_status !== existing.order_status) {
      await ensureInventoryColumns(db);
      const items = await db.all(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL',
        id
      );
      if (d.order_status === 'cancelled' && existing.order_status !== 'cancelled') {
        for (const it of items) {
          await db.run(
            `UPDATE products
             SET stock_quantity = stock_quantity + ?,
                 sold_count = CASE WHEN (sold_count - ?) < 0 THEN 0 ELSE (sold_count - ?) END,
                 stock_status = CASE WHEN (stock_quantity + ?) <= low_stock_threshold THEN 'low_stock' ELSE 'in_stock' END,
                 updated_at = datetime('now')
             WHERE id = ?`,
            it.quantity,
            it.quantity,
            it.quantity,
            it.quantity,
            it.product_id
          );
        }
      } else if (existing.order_status === 'cancelled' && d.order_status !== 'cancelled') {
        for (const it of items) {
          await db.run(
            `UPDATE products
             SET stock_quantity = CASE WHEN (stock_quantity - ?) < 0 THEN 0 ELSE (stock_quantity - ?) END,
                 sold_count = sold_count + ?,
                 stock_status = CASE WHEN (stock_quantity - ?) <= 0 THEN 'out_of_stock' WHEN (stock_quantity - ?) <= low_stock_threshold THEN 'low_stock' ELSE 'in_stock' END,
                 updated_at = datetime('now')
             WHERE id = ?`,
            it.quantity,
            it.quantity,
            it.quantity,
            it.quantity,
            it.quantity,
            it.product_id
          );
        }
      }
    }

    res.json({ order: await hydrateOrderById(db, id) });
  })
);

router.delete(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    await db.run('DELETE FROM order_items WHERE order_id = ?', id);
    const del = await db.run('DELETE FROM orders WHERE id = ?', id);
    if (!del.changes) return res.status(404).json({ error: 'Order not found.' });
    res.json({ deleted: true });
  })
);

// 5. Prescriptions Review Queue
router.get(
  '/prescriptions',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.all(
      `SELECT rx.id, rx.user_id, rx.session_token, rx.submission_method, rx.status, rx.patient_name,
              rx.od_sph, rx.od_cyl, rx.od_axis, rx.od_add, rx.os_sph, rx.os_cyl, rx.os_axis, rx.os_add,
              rx.pd_single, rx.pd_right, rx.pd_left, rx.prescription_date, rx.notes,
              rx.stored_filename, rx.original_filename, rx.mime_type, rx.file_size_bytes,
              rx.reviewed_by_admin_id, rx.review_notes, rx.created_at, rx.updated_at,
              u.email AS customer_email
       FROM prescriptions rx
       LEFT JOIN users u ON u.id = rx.user_id
       ORDER BY rx.created_at DESC`
    );
    const prescriptions = rows.map((r) => {
      const hasFile = Boolean(r.stored_filename);
      const copy = { ...r, has_file: hasFile };
      delete copy.stored_filename;
      return copy;
    });
    res.json({ prescriptions });
  })
);

router.patch(
  '/prescriptions/:id',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      status: z.enum([
        'pending_upload',
        'pending_review',
        'verified',
        'clarification_needed',
        'rejected',
      ]),
      review_notes: z.string().max(800).optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid prescription status update.' });
    }
    const db = getDb();
    const adminRow = await db.get('SELECT id FROM admin_users WHERE user_id = ?', req.user.id);
    await db.run(
      `UPDATE prescriptions
       SET status = ?, review_notes = ?, reviewed_by_admin_id = ?, updated_at = datetime('now')
       WHERE id = ?`,
      parsed.data.status,
      sanitizeText(parsed.data.review_notes, 800),
      adminRow?.id || null,
      Number(req.params.id)
    );
    const updated = await db.get(
      'SELECT * FROM prescriptions WHERE id = ?',
      Number(req.params.id)
    );
    if (!updated) return res.status(404).json({ error: 'Prescription not found.' });
    delete updated.stored_filename;
    delete updated.file_data_base64;
    res.json({ prescription: updated });
  })
);

router.delete(
  '/prescriptions/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const id = Number(req.params.id);
    await db.run('UPDATE cart_items SET prescription_id = NULL WHERE prescription_id = ?', id);
    await db.run('UPDATE order_items SET prescription_id = NULL WHERE prescription_id = ?', id);
    await db.run(
      'UPDATE lens_replacement_requests SET prescription_id = NULL WHERE prescription_id = ?',
      id
    );
    const del = await db.run('DELETE FROM prescriptions WHERE id = ?', id);
    if (!del.changes) return res.status(404).json({ error: 'Prescription not found.' });
    res.json({ deleted: true });
  })
);

// 6. Lens Replacement Requests Queue
router.get(
  '/lens-replacements',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.all(
      `SELECT lr.*, rx.submission_method AS rx_method, rx.status AS rx_status, rx.original_filename AS rx_filename
       FROM lens_replacement_requests lr
       LEFT JOIN prescriptions rx ON rx.id = lr.prescription_id
       ORDER BY lr.created_at DESC`
    );
    const requests = rows.map((r) => ({
      ...r,
      lens_coatings: JSON.parse(r.lens_coatings_json || '[]'),
    }));
    res.json({ requests });
  })
);

router.patch(
  '/lens-replacements/:id',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      compatibility_status: z
        .enum(['pending_lab_inspection', 'compatible', 'requires_optician_call', 'incompatible'])
        .optional(),
      status: z
        .enum(['submitted', 'awaiting_frame', 'lab_inspection', 'in_production', 'completed', 'cancelled'])
        .optional(),
      admin_notes: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid lens replacement update.' });
    }
    const db = getDb();
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM lens_replacement_requests WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Lens replacement request not found.' });

    const d = parsed.data;
    await db.run(
      `UPDATE lens_replacement_requests
       SET compatibility_status = ?, status = ?, admin_notes = ?, updated_at = datetime('now')
       WHERE id = ?`,
      d.compatibility_status ?? existing.compatibility_status,
      d.status ?? existing.status,
      d.admin_notes !== undefined ? sanitizeText(d.admin_notes, 1000) : existing.admin_notes,
      id
    );
    res.json({ request: await db.get('SELECT * FROM lens_replacement_requests WHERE id = ?', id) });
  })
);

router.delete(
  '/lens-replacements/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run(
      'DELETE FROM lens_replacement_requests WHERE id = ?',
      Number(req.params.id)
    );
    if (!del.changes) return res.status(404).json({ error: 'Lens replacement request not found.' });
    res.json({ deleted: true });
  })
);

// 7. Customer Management
router.get(
  '/customers',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const customers = await db.all(
      `SELECT u.id AS user_id, u.email, u.created_at, u.is_active,
              c.first_name, c.last_name, c.phone, c.preferred_pd,
              COUNT(o.id) AS order_count,
              COALESCE(SUM(o.total_cad), 0) AS lifetime_value_cad
       FROM users u
       LEFT JOIN customers c ON c.user_id = u.id
       LEFT JOIN orders o ON o.user_id = u.id
       WHERE u.role = 'customer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ customers });
  })
);

router.get(
  '/customers/:userId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const userId = Number(req.params.userId);
    const customer = await db.get(
      `SELECT u.id AS user_id, u.email, u.created_at, c.first_name, c.last_name, c.phone, c.preferred_pd
       FROM users u LEFT JOIN customers c ON c.user_id = u.id
       WHERE u.id = ? AND u.role = 'customer'`,
      userId
    );
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });
    const [orderIds, addresses] = await Promise.all([
      db.all('SELECT id FROM orders WHERE user_id = ? ORDER BY created_at DESC', userId),
      db.all('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC', userId),
    ]);
    const orders = await Promise.all(orderIds.map((r) => hydrateOrderById(db, r.id)));
    res.json({ customer, orders, addresses });
  })
);

router.put(
  '/customers/:userId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const userId = Number(req.params.userId);
    const user = await db.get("SELECT id FROM users WHERE id = ? AND role = 'customer'", userId);
    if (!user) return res.status(404).json({ error: 'Customer not found.' });

    if (req.body?.is_active !== undefined) {
      await db.run(
        "UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?",
        req.body.is_active ? 1 : 0,
        userId
      );
    }
    const existingProfile = await db.get('SELECT id FROM customers WHERE user_id = ?', userId);
    if (existingProfile) {
      await db.run(
        `UPDATE customers SET first_name = ?, last_name = ?, phone = ?, preferred_pd = ?, updated_at = datetime('now') WHERE user_id = ?`,
        sanitizeText(req.body?.first_name || '', 80),
        sanitizeText(req.body?.last_name || '', 80),
        sanitizeText(req.body?.phone || '', 40),
        sanitizeText(req.body?.preferred_pd || '', 20),
        userId
      );
    } else {
      await db.run(
        `INSERT INTO customers (user_id, first_name, last_name, phone, preferred_pd) VALUES (?, ?, ?, ?, ?)`,
        userId,
        sanitizeText(req.body?.first_name || '', 80),
        sanitizeText(req.body?.last_name || '', 80),
        sanitizeText(req.body?.phone || '', 40),
        sanitizeText(req.body?.preferred_pd || '', 20)
      );
    }
    const customer = await db.get(
      `SELECT u.id AS user_id, u.email, u.is_active, u.created_at, c.first_name, c.last_name, c.phone, c.preferred_pd
       FROM users u LEFT JOIN customers c ON c.user_id = u.id WHERE u.id = ?`,
      userId
    );
    res.json({ customer });
  })
);

router.delete(
  '/customers/:userId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const userId = Number(req.params.userId);
    const del = await db.run("DELETE FROM users WHERE id = ? AND role = 'customer'", userId);
    if (!del.changes) return res.status(404).json({ error: 'Customer not found.' });
    res.json({ deleted: true });
  })
);

// 8. Homepage CMS Management
router.get(
  '/homepage-sections',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const sections = (
      await db.all('SELECT * FROM homepage_sections ORDER BY sort_order ASC')
    ).map((s) => ({ ...s, content: JSON.parse(s.content_json || '{}') }));
    res.json({ sections });
  })
);

router.put(
  '/homepage-sections/:sectionKey',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const key = req.params.sectionKey;
    const existing = await db.get('SELECT * FROM homepage_sections WHERE section_key = ?', key);
    if (!existing) return res.status(404).json({ error: 'Section not found.' });

    const title = req.body?.title !== undefined ? sanitizeText(req.body.title, 200) : existing.title;
    const eyebrow =
      req.body?.eyebrow !== undefined ? sanitizeText(req.body.eyebrow, 160) : existing.eyebrow;
    const subtitle =
      req.body?.subtitle !== undefined ? sanitizeText(req.body.subtitle, 600) : existing.subtitle;
    const isVisible =
      req.body?.is_visible !== undefined ? (req.body.is_visible ? 1 : 0) : existing.is_visible;
    const contentJson =
      req.body?.content !== undefined ? JSON.stringify(req.body.content) : existing.content_json;

    await db.run(
      `UPDATE homepage_sections
       SET title = ?, eyebrow = ?, subtitle = ?, content_json = ?, is_visible = ?, updated_at = datetime('now')
       WHERE section_key = ?`,
      title,
      eyebrow,
      subtitle,
      contentJson,
      isVisible,
      key
    );

    const updated = await db.get('SELECT * FROM homepage_sections WHERE section_key = ?', key);
    res.json({ section: { ...updated, content: JSON.parse(updated.content_json || '{}') } });
  })
);

router.post(
  '/homepage-sections',
  asyncHandler(async (req, res) => {
    const title = sanitizeText(req.body?.title || '', 200);
    if (title.length < 2) return res.status(400).json({ error: 'Section title is required.' });
    const key = slugify(req.body?.section_key || title).replace(/-/g, '_');
    const db = getDb();
    try {
      await db.run(
        `INSERT INTO homepage_sections (section_key, eyebrow, title, subtitle, content_json, sort_order, is_visible)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        key,
        sanitizeText(req.body?.eyebrow || 'FEATURED', 160),
        title,
        sanitizeText(req.body?.subtitle || '', 600),
        JSON.stringify(req.body?.content || {}),
        Number(req.body?.sort_order || 99),
        req.body?.is_visible === false ? 0 : 1
      );
      const created = await db.get('SELECT * FROM homepage_sections WHERE section_key = ?', key);
      res.status(201).json({
        section: { ...created, content: JSON.parse(created.content_json || '{}') },
      });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Section key already exists.' });
    }
  })
);

router.delete(
  '/homepage-sections/:sectionKey',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run(
      'DELETE FROM homepage_sections WHERE section_key = ?',
      req.params.sectionKey
    );
    if (!del.changes) return res.status(404).json({ error: 'Section not found.' });
    res.json({ deleted: true });
  })
);

// 9. Store Settings & Live SMTP Email Configuration
router.get(
  '/smtp',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json({ smtp: await getSafeSmtpConfig(db) });
  })
);

router.put(
  '/smtp',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const smtp = await saveSmtpConfig(db, req.body || {});
    res.json({ saved: true, smtp });
  })
);

router.post(
  '/smtp/test',
  asyncHandler(async (req, res) => {
    const toEmail = String(req.body?.test_email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid recipient email address for the test.' });
    }
    const db = getDb();
    try {
      const result = await sendTestSmtpEmail(db, toEmail, req.body?.smtp || null);
      res.json({
        ok: true,
        message: `Test email sent successfully to ${toEmail}!`,
        messageId: result.messageId,
      });
    } catch (err) {
      res.status(400).json({
        ok: false,
        error: `SMTP Error: ${err.message || 'Could not connect to SMTP server.'}`,
      });
    }
  })
);

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const settings = await db.all(
      "SELECT * FROM website_settings WHERE setting_key NOT LIKE 'smtp_%' ORDER BY category ASC, setting_key ASC"
    );
    res.json({ settings });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const updates = req.body?.settings;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Settings object is required.' });
    }
    const db = getDb();
    await withTransaction(async (tx) => {
      for (const [key, val] of Object.entries(updates)) {
        if (key.startsWith('smtp_')) continue;
        const cleanVal =
          key === 'whatsapp_number'
            ? String(val || '').replace(/\D/g, '').slice(0, 20)
            : String(val ?? '').slice(0, 600);
        await tx.run(
          `INSERT INTO website_settings (setting_key, setting_value, updated_at)
           VALUES (?, ?, datetime('now'))
           ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = datetime('now')`,
          key,
          cleanVal
        );
      }
    });
    const settings = await db.all(
      "SELECT * FROM website_settings WHERE setting_key NOT LIKE 'smtp_%' ORDER BY category ASC, setting_key ASC"
    );
    res.json({ settings });
  })
);

// 10. Contact Messages (View, Respond, Status, Delete) & Newsletter Subscribers
let contactReplyColsEnsured = false;
async function ensureContactReplyColumns(db) {
  if (contactReplyColsEnsured) return;
  for (const sql of [
    "ALTER TABLE contact_messages ADD COLUMN admin_reply TEXT DEFAULT ''",
    'ALTER TABLE contact_messages ADD COLUMN replied_at TEXT',
  ]) {
    try {
      await db.run(sql);
    } catch (err) {
      if (!/duplicate column name/i.test(err.message || '')) {
        // Ignore if already exists
      }
    }
  }
  contactReplyColsEnsured = true;
}

router.get(
  '/contact-messages',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    await ensureContactReplyColumns(db);
    const messages = await db.all('SELECT * FROM contact_messages ORDER BY created_at DESC');
    res.json({ messages });
  })
);

router.patch(
  '/contact-messages/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await ensureContactReplyColumns(db);
    const id = Number(req.params.id);
    const existing = await db.get('SELECT * FROM contact_messages WHERE id = ?', id);
    if (!existing) return res.status(404).json({ error: 'Message not found.' });

    const nextReply =
      req.body?.admin_reply !== undefined
        ? sanitizeText(req.body.admin_reply, 2000)
        : existing.admin_reply || '';
    const hasNewReply =
      req.body?.admin_reply !== undefined && String(req.body.admin_reply || '').trim().length > 0;

    let nextStatus = req.body?.status ?? existing.status;
    if (hasNewReply && !req.body?.status) {
      nextStatus = 'resolved';
    }
    if (!['new', 'in_progress', 'resolved'].includes(nextStatus)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    await db.run(
      `UPDATE contact_messages
       SET status = ?, admin_reply = ?, replied_at = CASE WHEN ? = 1 THEN datetime('now') ELSE replied_at END, updated_at = datetime('now')
       WHERE id = ?`,
      nextStatus,
      nextReply,
      hasNewReply ? 1 : 0,
      id
    );
    const message = await db.get('SELECT * FROM contact_messages WHERE id = ?', id);
    let emailStatus = { sent: false, skipped: true };
    if (hasNewReply) {
      emailStatus = await sendContactReplyEmail(db, message);
    }
    res.json({ updated: true, message, email_sent: Boolean(emailStatus?.sent) });
  })
);

router.delete(
  '/contact-messages/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run('DELETE FROM contact_messages WHERE id = ?', Number(req.params.id));
    if (!del.changes) return res.status(404).json({ error: 'Message not found.' });
    res.json({ deleted: true });
  })
);

router.get(
  '/newsletter-subscribers',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const subscribers = await db.all('SELECT * FROM newsletter_subscribers ORDER BY created_at DESC');
    res.json({ subscribers });
  })
);

router.post(
  '/newsletter-subscribers',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const db = getDb();
    await db.run(
      'INSERT OR IGNORE INTO newsletter_subscribers (email, source, is_active) VALUES (?, ?, 1)',
      email,
      sanitizeText(req.body?.source || 'admin', 40)
    );
    res.status(201).json({
      subscriber: await db.get('SELECT * FROM newsletter_subscribers WHERE email = ?', email),
    });
  })
);

router.delete(
  '/newsletter-subscribers/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const del = await db.run(
      'DELETE FROM newsletter_subscribers WHERE id = ?',
      Number(req.params.id)
    );
    if (!del.changes) return res.status(404).json({ error: 'Subscriber not found.' });
    res.json({ deleted: true });
  })
);

export default router;
