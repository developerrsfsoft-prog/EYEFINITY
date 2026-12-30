import express from 'express';
import { getDb } from '../db/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();
const PUBLIC_CACHE = 'public, max-age=5, s-maxage=15, stale-while-revalidate=30';

function setPublicCache(res) {
  res.set('Cache-Control', PUBLIC_CACHE);
  res.set('CDN-Cache-Control', 'public, s-maxage=15, stale-while-revalidate=30');
  res.set('Vercel-CDN-Cache-Control', 'public, s-maxage=15, stale-while-revalidate=30');
}

const VALID_FRAME_SIZES = ['Small', 'Medium', 'Large', 'XL'];

export function parseAvailableSizes(raw, fallbackDefault = 'Medium') {
  try {
    const parsed = Array.isArray(raw) ? raw : JSON.parse(raw || '[]');
    const clean = parsed.filter((s) => VALID_FRAME_SIZES.includes(s));
    if (clean.length > 0) return clean;
  } catch {
    // fall back below
  }
  return ['Small', 'Medium', 'Large'].includes(fallbackDefault)
    ? ['Small', 'Medium', 'Large']
    : ['Small', 'Medium', 'Large', 'XL'];
}

export async function hydrateProducts(db, rows, { includeHiddenVariants = false } = {}) {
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
    const normalized = {
      ...v,
      is_visible: v.is_visible === undefined || v.is_visible === null ? 1 : Number(v.is_visible),
    };
    if (!includeHiddenVariants && normalized.is_visible === 0) continue;
    if (!varMap.has(v.product_id)) varMap.set(v.product_id, []);
    varMap.get(v.product_id).push(normalized);
  }

  return rows.map((r) => {
    const defaultSize = r.default_size || r.fit_category || 'Medium';
    const availableSizes = parseAvailableSizes(r.available_sizes_json, defaultSize);
    return {
      ...r,
      price_tier: r.price_tier || 'Standard',
      gender_group: r.gender_group || 'men',
      default_size: defaultSize,
      available_sizes: availableSizes,
      images: imgMap.get(r.id) || [],
      primary_image: (imgMap.get(r.id) || [])[0]?.image_url || '/assets/images/frame-rowan.jpg',
      variants: varMap.get(r.id) || [],
    };
  });
}

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const categories = await db.all(
      `SELECT c.*,
              CASE
                WHEN c.slug = 'mens-eyeglasses' THEN (
                  SELECT COUNT(*) FROM products p
                  JOIN categories c2 ON c2.id = p.category_id
                  WHERE p.is_visible = 1 AND (c2.slug = 'mens-eyeglasses' OR p.gender_group = 'unisex')
                )
                WHEN c.slug = 'womens-eyeglasses' THEN (
                  SELECT COUNT(*) FROM products p
                  JOIN categories c2 ON c2.id = p.category_id
                  WHERE p.is_visible = 1 AND (c2.slug = 'womens-eyeglasses' OR p.gender_group = 'unisex')
                )
                WHEN c.slug = 'luxury-eyeglasses' THEN (
                  SELECT COUNT(*) FROM products p
                  WHERE p.is_visible = 1 AND LOWER(p.price_tier) = 'luxury'
                )
                ELSE (
                  SELECT COUNT(*) FROM products p
                  WHERE p.category_id = c.id AND p.is_visible = 1
                )
              END AS product_count
       FROM categories c
       WHERE c.is_active = 1
       ORDER BY c.sort_order ASC`
    );
    setPublicCache(res);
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
    setPublicCache(res);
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
    setPublicCache(res);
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
      tier = '',
      size = '',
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
        '(p.name LIKE ? OR p.subtitle LIKE ? OR p.description LIKE ? OR p.material LIKE ? OR p.measurement_code LIKE ? OR fs.name LIKE ? OR p.sku LIKE ? OR p.product_code LIKE ? OR p.model_no LIKE ? OR p.price_tier LIKE ? OR CAST(p.id AS TEXT) = ?)'
      );
      const raw = String(search).trim();
      const like = `%${raw}%`;
      params.push(like, like, like, like, like, like, like, like, like, like, raw);
    }
    if (category) {
      const catSlug = String(category);
      if (catSlug === 'mens-eyeglasses') {
        where.push("(c.slug = 'mens-eyeglasses' OR p.gender_group = 'unisex')");
      } else if (catSlug === 'womens-eyeglasses') {
        where.push("(c.slug = 'womens-eyeglasses' OR p.gender_group = 'unisex')");
      } else if (catSlug === 'kids-eyeglasses') {
        where.push("(c.slug = 'kids-eyeglasses' OR p.gender_group = 'kids')");
      } else if (catSlug === 'luxury-eyeglasses') {
        where.push("(c.slug = 'luxury-eyeglasses' OR LOWER(p.price_tier) = 'luxury')");
      } else {
        where.push('c.slug = ?');
        params.push(catSlug);
      }
    }
    if (tier) {
      where.push('LOWER(p.price_tier) = LOWER(?)');
      params.push(String(tier).trim());
    }
    if (size) {
      where.push('(LOWER(p.default_size) = LOWER(?) OR p.available_sizes_json LIKE ?)');
      params.push(String(size).trim(), `%"${String(size).trim()}"%`);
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

    setPublicCache(res);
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
       WHERE (p.slug = ? OR p.product_code = ?) AND p.is_visible = 1`,
      req.params.slug,
      req.params.slug
    );

    if (!row) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const relatedRows = await db.all(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
              fs.name AS shape_name, fs.slug AS shape_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
       WHERE p.is_visible = 1 AND p.id != ? AND p.product_type = ?
       ORDER BY p.is_featured DESC, p.sort_order ASC
       LIMIT 4`,
      row.id,
      row.product_type
    );

    const hydratedAll = await hydrateProducts(db, [row, ...relatedRows]);
    const [product, ...related] = hydratedAll;

    setPublicCache(res);
    res.json({ product, related });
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
      luxuryRows,
      ltRows,
      coRows,
    ] = await Promise.all([
      db.all('SELECT * FROM homepage_sections WHERE is_visible = 1 ORDER BY sort_order ASC'),
      db.all(
        `SELECT c.*,
                CASE
                  WHEN c.slug = 'mens-eyeglasses' THEN (
                    SELECT COUNT(*) FROM products p
                    JOIN categories c2 ON c2.id = p.category_id
                    WHERE p.is_visible = 1 AND (c2.slug = 'mens-eyeglasses' OR p.gender_group = 'unisex')
                  )
                  WHEN c.slug = 'womens-eyeglasses' THEN (
                    SELECT COUNT(*) FROM products p
                    JOIN categories c2 ON c2.id = p.category_id
                    WHERE p.is_visible = 1 AND (c2.slug = 'womens-eyeglasses' OR p.gender_group = 'unisex')
                  )
                  WHEN c.slug = 'luxury-eyeglasses' THEN (
                    SELECT COUNT(*) FROM products p
                    WHERE p.is_visible = 1 AND LOWER(p.price_tier) = 'luxury'
                  )
                  ELSE (
                    SELECT COUNT(*) FROM products p
                    WHERE p.category_id = c.id AND p.is_visible = 1
                  )
                END AS product_count
         FROM categories c
         WHERE c.is_active = 1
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
         WHERE p.is_visible = 1 AND p.product_type = 'eyeglasses' AND LOWER(p.price_tier) != 'luxury'
         ORDER BY p.is_featured DESC, p.sort_order ASC
         LIMIT 8`
      ),
      db.all(
        `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                fs.name AS shape_name, fs.slug AS shape_slug
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
         WHERE p.is_visible = 1 AND p.product_type = 'eyeglasses' AND LOWER(p.price_tier) = 'luxury'
         ORDER BY p.is_featured DESC, p.sort_order ASC
         LIMIT 4`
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

    const hydratedAll = await hydrateProducts(db, [...opticalRows, ...luxuryRows]);
    const featuredOptical = hydratedAll.slice(0, opticalRows.length);
    const luxuryOptical = hydratedAll.slice(opticalRows.length);

    const lensTypes = ltRows.map((lt) => ({
      ...lt,
      compatible_coatings: JSON.parse(lt.compatible_coatings_json || '[]'),
      features: JSON.parse(lt.features_json || '[]'),
    }));

    const lensCoatings = coRows.map((co) => ({
      ...co,
      compatible_lens_codes: JSON.parse(co.compatible_lens_codes_json || '[]'),
    }));

    setPublicCache(res);
    res.json({
      sections,
      categories,
      shapes,
      featuredOptical,
      luxuryOptical,
      featuredSunglasses: [],
      accessories: [],
      lensTypes,
      lensCoatings,
    });
  })
);

export default router;
