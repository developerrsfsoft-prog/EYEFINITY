import express from 'express';
import { getDb } from '../db/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

export async function hydrateProducts(db, rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');

  const [images, variants] = await Promise.all([
    db.all(
      `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_primary DESC, sort_order ASC`,
      ...ids
    ),
    db.all(
      `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY is_default DESC, id ASC`,
      ...ids
    ),
  ]);

  const imgMap = new Map();
  for (const img of images) {
    if (!imgMap.has(img.product_id)) imgMap.set(img.product_id, []);
    imgMap.get(img.product_id).push(img);
  }
  const varMap = new Map();
  for (const v of variants) {
    if (!varMap.has(v.product_id)) varMap.set(v.product_id, []);
    varMap.get(v.product_id).push(v);
  }

  return rows.map((r) => ({
    ...r,
    images: imgMap.get(r.id) || [],
    primary_image: (imgMap.get(r.id) || [])[0]?.image_url || '/assets/images/frame-rowan.jpg',
    variants: varMap.get(r.id) || [],
  }));
}

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const categories = await db.all(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND p.is_visible = 1
       WHERE c.is_active = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC`
    );
    res.json({ categories });
  })
);

router.get(
  '/shapes',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const shapes = await db.all(
      `SELECT s.*, COUNT(p.id) AS product_count
       FROM frame_shapes s
       LEFT JOIN products p ON p.frame_shape_id = s.id AND p.is_visible = 1
       GROUP BY s.id
       ORDER BY s.sort_order ASC`
    );
    res.json({ shapes });
  })
);

router.get(
  '/lenses',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [ltRows, coRows] = await Promise.all([
      db.all('SELECT * FROM lens_types WHERE is_active = 1 ORDER BY sort_order ASC'),
      db.all('SELECT * FROM lens_coatings WHERE is_active = 1 ORDER BY sort_order ASC'),
    ]);
    const lensTypes = ltRows.map((lt) => ({
      ...lt,
      compatible_coatings: JSON.parse(lt.compatible_coatings_json || '[]'),
      features: JSON.parse(lt.features_json || '[]'),
    }));
    const lensCoatings = coRows.map((co) => ({
      ...co,
      compatible_lens_codes: JSON.parse(co.compatible_lens_codes_json || '[]'),
    }));
    res.json({ lensTypes, lensCoatings });
  })
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const {
      search = '',
      category = '',
      shape = '',
      type = '',
      material = '',
      minPrice,
      maxPrice,
      featured,
      tryon,
      sort = 'featured',
    } = req.query;

    const where = ['p.is_visible = 1'];
    const params = [];

    if (search) {
      where.push(
        '(p.name LIKE ? OR p.subtitle LIKE ? OR p.description LIKE ? OR p.material LIKE ? OR p.measurement_code LIKE ? OR fs.name LIKE ?)'
      );
      const like = `%${String(search).trim()}%`;
      params.push(like, like, like, like, like, like);
    }
    if (category) {
      where.push('c.slug = ?');
      params.push(String(category));
    }
    if (shape) {
      where.push('fs.slug = ?');
      params.push(String(shape));
    }
    if (type) {
      where.push('p.product_type = ?');
      params.push(String(type));
    }
    if (material) {
      where.push('p.material LIKE ?');
      params.push(`%${String(material)}%`);
    }
    if (minPrice !== undefined && minPrice !== '') {
      where.push('p.price_cad >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      where.push('p.price_cad <= ?');
      params.push(Number(maxPrice));
    }
    if (featured === '1' || featured === 'true') {
      where.push('p.is_featured = 1');
    }
    if (tryon === '1' || tryon === 'true') {
      where.push('p.tryon_supported = 1');
    }

    let orderBy = 'p.is_featured DESC, p.sort_order ASC, p.id ASC';
    if (sort === 'price_asc') orderBy = 'p.price_cad ASC';
    else if (sort === 'price_desc') orderBy = 'p.price_cad DESC';
    else if (sort === 'newest') orderBy = 'p.created_at DESC, p.id DESC';
    else if (sort === 'name_asc') orderBy = 'p.name ASC';

    const sql = `
      SELECT p.*, c.name AS category_name, c.slug AS category_slug,
             fs.name AS shape_name, fs.slug AS shape_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    const rows = await db.all(sql, ...params);
    const products = await hydrateProducts(db, rows);

    res.json({ products, total: products.length });
  })
);

router.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const row = await db.get(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       WHERE p.slug = ? AND p.is_visible = 1`,
      req.params.slug
    );

    if (!row) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const [product] = await hydrateProducts(db, [row]);
    const relatedRows = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       WHERE p.is_visible = 1 AND p.id != ? AND p.product_type = ?
       ORDER BY p.is_featured DESC, p.sort_order ASC
       LIMIT 4`,
      product.id,
      product.product_type
    );

    res.json({ product, related: await hydrateProducts(db, relatedRows) });
  })
);

router.get(
  '/homepage',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const [
      sectionsRaw,
      categories,
      shapes,
      opticalRows,
      sunRows,
      accRows,
      ltRows,
      coRows,
    ] = await Promise.all([
      db.all('SELECT * FROM homepage_sections WHERE is_visible = 1 ORDER BY sort_order ASC'),
      db.all(
        `SELECT c.*, COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_visible = 1
         WHERE c.is_active = 1 AND c.slug != 'optical-care'
         GROUP BY c.id
         ORDER BY c.sort_order ASC`
      ),
      db.all(
        `SELECT s.*, COUNT(p.id) AS product_count
         FROM frame_shapes s
         LEFT JOIN products p ON p.frame_shape_id = s.id AND p.is_visible = 1
         GROUP BY s.id
         ORDER BY s.sort_order ASC`
      ),
      db.all(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                fs.name AS shape_name, fs.slug AS shape_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
         WHERE p.is_visible = 1 AND p.product_type = 'eyeglasses'
         ORDER BY p.is_featured DESC, p.sort_order ASC
         LIMIT 4`
      ),
      db.all(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                fs.name AS shape_name, fs.slug AS shape_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
         WHERE p.is_visible = 1 AND p.product_type = 'sunglasses'
         ORDER BY p.is_featured DESC, p.sort_order ASC
         LIMIT 2`
      ),
      db.all(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                fs.name AS shape_name, fs.slug AS shape_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
         WHERE p.is_visible = 1 AND p.product_type = 'accessory'
         ORDER BY p.sort_order ASC
         LIMIT 3`
      ),
      db.all('SELECT * FROM lens_types WHERE is_active = 1 ORDER BY sort_order ASC'),
      db.all('SELECT * FROM lens_coatings WHERE is_active = 1 ORDER BY sort_order ASC'),
    ]);

    const sections = {};
    for (const s of sectionsRaw) {
      sections[s.section_key] = {
        ...s,
        content: JSON.parse(s.content_json || '{}'),
      };
    }

    const [featuredOptical, featuredSunglasses, accessories] = await Promise.all([
      hydrateProducts(db, opticalRows),
      hydrateProducts(db, sunRows),
      hydrateProducts(db, accRows),
    ]);

    const lensTypes = ltRows.map((lt) => ({
      ...lt,
      compatible_coatings: JSON.parse(lt.compatible_coatings_json || '[]'),
      features: JSON.parse(lt.features_json || '[]'),
    }));

    const lensCoatings = coRows.map((co) => ({
      ...co,
      compatible_lens_codes: JSON.parse(co.compatible_lens_codes_json || '[]'),
    }));

    res.json({
      sections,
      categories,
      shapes,
      featuredOptical,
      featuredSunglasses,
      accessories,
      lensTypes,
      lensCoatings,
    });
  })
);

export default router;
