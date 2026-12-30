import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getDb } from './database.js';
import { runMigrations } from './migrate.js';
import {
  ALL_EYEGLASSES_PRODUCTS,
  EYEGLASSES_CATEGORIES,
  PDF_LENS_OPTIONS,
} from './eyeglassesCatalog.js';

export async function syncEyeglassesCatalog() {
  await runMigrations();
  const db = getDb();

  // 1. Deactivate legacy non-eyeglasses categories (preserves FK references safely)
  await db.run(
    `UPDATE categories
     SET is_active = 0, updated_at = datetime('now')
     WHERE slug NOT IN ('mens-eyeglasses', 'womens-eyeglasses', 'kids-eyeglasses', 'luxury-eyeglasses')`
  );

  // 2. Upsert active Eyeglasses categories
  for (const c of EYEGLASSES_CATEGORIES) {
    await db.run(
      `INSERT INTO categories (name, slug, description, badge_text, starting_price_cad, image_url, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(slug) DO UPDATE SET
         name = excluded.name,
         description = excluded.description,
         badge_text = excluded.badge_text,
         starting_price_cad = excluded.starting_price_cad,
         image_url = excluded.image_url,
         sort_order = excluded.sort_order,
         is_active = 1,
         updated_at = datetime('now')`,
      c.name,
      c.slug,
      c.description,
      c.badge_text,
      c.starting_price_cad,
      c.image_url,
      c.sort_order
    );
  }

  const catMap = Object.fromEntries(
    (await db.all('SELECT id, slug FROM categories')).map((r) => [r.slug, r.id])
  );
  const shapeMap = Object.fromEntries(
    (await db.all('SELECT id, slug FROM frame_shapes')).map((r) => [r.slug, r.id])
  );

  // 3. Remove/hide ALL previous products not in the new 60-product Combined Eyewear Catalog
  const activeCodes = ALL_EYEGLASSES_PRODUCTS.map((p) => p.product_code);
  const codePlaceholders = activeCodes.map(() => '?').join(',');
  await db.run(
    `UPDATE products
     SET is_visible = 0, is_featured = 0, updated_at = datetime('now')
     WHERE product_code IS NULL OR product_code = '' OR product_code NOT IN (${codePlaceholders})`,
    ...activeCodes
  );
  await db.run(
    `DELETE FROM products
     WHERE (product_code IS NULL OR product_code = '' OR product_code NOT IN (${codePlaceholders}))
       AND id NOT IN (SELECT product_id FROM order_items WHERE product_id IS NOT NULL)
       AND id NOT IN (SELECT product_id FROM cart_items WHERE product_id IS NOT NULL)
       AND id NOT IN (SELECT product_id FROM wishlist_items WHERE product_id IS NOT NULL)`,
    ...activeCodes
  );

  // 4. Upsert all 60 products with tiers, gender_group, sizes, and 5 visible standard colors
  const upsertOne = async (p) => {
    const existing =
      (await db.get('SELECT id FROM products WHERE product_code = ?', p.product_code)) ||
      (await db.get('SELECT id FROM products WHERE slug = ?', p.slug));
    let pid;

    const sizesJson = JSON.stringify(p.available_sizes || ['Small', 'Medium', 'Large']);

    if (existing) {
      pid = existing.id;
      await db.run(
        `UPDATE products SET
          sku = ?, product_code = ?, model_no = ?, name = ?, slug = ?, category_id = ?, frame_shape_id = ?,
          product_type = ?, subtitle = ?, description = ?, material = ?, price_cad = ?, badge = ?,
          lens_width_mm = ?, bridge_width_mm = ?, temple_length_mm = ?, frame_width_mm = ?,
          measurement_code = ?, fit_category = ?, price_tier = ?, gender_group = ?, default_size = ?, available_sizes_json = ?,
          is_featured = ?, is_visible = 1, is_placeholder = 0,
          tryon_supported = 1, tryon_style_key = ?, tryon_color_hex = ?, sort_order = ?,
          updated_at = datetime('now')
         WHERE id = ?`,
        p.sku,
        p.product_code,
        p.model_no,
        p.name,
        p.slug,
        catMap[p.category],
        p.shape ? shapeMap[p.shape] : null,
        p.product_type || 'eyeglasses',
        p.subtitle,
        p.description,
        p.material,
        p.price_cad,
        p.badge,
        p.lens_width_mm,
        p.bridge_width_mm,
        p.temple_length_mm,
        p.frame_width_mm,
        p.measurement_code,
        p.default_size,
        p.price_tier,
        p.gender_group,
        p.default_size,
        sizesJson,
        p.is_featured || 0,
        p.tryon_style_key,
        p.tryon_color_hex,
        p.sort_order,
        pid
      );

      await db.run('DELETE FROM product_images WHERE product_id = ?', pid);
      for (let i = 0; i < p.images.length; i++) {
        await db.run(
          'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)',
          pid,
          p.images[i],
          `${p.name} (${p.model_no})`,
          i === 0 ? 1 : 0,
          i
        );
      }

      // Ensure 5 standard colors exist (preserve existing variant IDs if referenced in orders/carts)
      const existingVars = await db.all(
        'SELECT id FROM product_variants WHERE product_id = ? ORDER BY is_default DESC, id ASC',
        pid
      );
      if (existingVars.length < 4) {
        const refRows = await db.all(
          `SELECT DISTINCT variant_id FROM (
             SELECT variant_id FROM order_items WHERE variant_id IS NOT NULL
             UNION SELECT variant_id FROM cart_items WHERE variant_id IS NOT NULL
           )`
        );
        const refSet = new Set(refRows.map((r) => r.variant_id));
        const hasRefs = existingVars.some((v) => refSet.has(v.id));
        if (!hasRefs) {
          await db.run('DELETE FROM product_variants WHERE product_id = ?', pid);
          for (const v of p.variants) {
            await db.run(
              'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
              pid,
              v.color_name,
              v.color_hex,
              v.sku_suffix,
              v.is_default,
              v.is_visible ?? 1
            );
          }
        } else {
          // Update existing & append remaining standard colors
          for (let i = 0; i < p.variants.length; i++) {
            const v = p.variants[i];
            if (existingVars[i]) {
              await db.run(
                'UPDATE product_variants SET color_name = ?, color_hex = ?, sku_suffix = ?, is_default = ?, is_visible = 1 WHERE id = ?',
                v.color_name,
                v.color_hex,
                v.sku_suffix,
                v.is_default,
                existingVars[i].id
              );
            } else {
              await db.run(
                'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default, is_visible) VALUES (?, ?, ?, ?, ?, 1)',
                pid,
                v.color_name,
                v.color_hex,
                v.sku_suffix,
                v.is_default
              );
            }
          }
        }
      }
    } else {
      const info = await db.run(
        `INSERT INTO products (
          sku, product_code, model_no, name, slug, category_id, frame_shape_id, product_type, subtitle, description,
          material, price_cad, badge, lens_width_mm, bridge_width_mm, temple_length_mm,
          frame_width_mm, measurement_code, fit_category, price_tier, gender_group, default_size, available_sizes_json,
          is_featured, is_visible, is_placeholder,
          tryon_supported, tryon_style_key, tryon_color_hex, sort_order, stock_quantity, sold_count, low_stock_threshold
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 1, ?, ?, ?, 25, 0, 5)`,
        p.sku,
        p.product_code,
        p.model_no,
        p.name,
        p.slug,
        catMap[p.category],
        p.shape ? shapeMap[p.shape] : null,
        p.product_type || 'eyeglasses',
        p.subtitle,
        p.description,
        p.material,
        p.price_cad,
        p.badge,
        p.lens_width_mm,
        p.bridge_width_mm,
        p.temple_length_mm,
        p.frame_width_mm,
        p.measurement_code,
        p.default_size,
        p.price_tier,
        p.gender_group,
        p.default_size,
        sizesJson,
        p.is_featured || 0,
        p.tryon_style_key,
        p.tryon_color_hex,
        p.sort_order
      );
      pid = info.lastInsertRowid;

      for (let i = 0; i < p.images.length; i++) {
        await db.run(
          'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)',
          pid,
          p.images[i],
          `${p.name} (${p.model_no})`,
          i === 0 ? 1 : 0,
          i
        );
      }
      for (const v of p.variants) {
        await db.run(
          'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default, is_visible) VALUES (?, ?, ?, ?, ?, ?)',
          pid,
          v.color_name,
          v.color_hex,
          v.sku_suffix,
          v.is_default,
          v.is_visible ?? 1
        );
      }
    }
  };

  const BATCH_SIZE = 8;
  for (let i = 0; i < ALL_EYEGLASSES_PRODUCTS.length; i += BATCH_SIZE) {
    await Promise.all(ALL_EYEGLASSES_PRODUCTS.slice(i, i + BATCH_SIZE).map(upsertOne));
  }

  // 5. Sync Official PDF Lens Options & Pricing Schedule (15 options, exact PDF names & CAD add-on rates)
  const pdfLensCodes = PDF_LENS_OPTIONS.map((l) => l.code);
  const lensPlaceholders = pdfLensCodes.map(() => '?').join(',');
  await db.run(
    `UPDATE lens_types SET is_active = 0, updated_at = datetime('now') WHERE code NOT IN (${lensPlaceholders})`,
    ...pdfLensCodes
  );

  for (const lt of PDF_LENS_OPTIONS) {
    await db.run(
      `INSERT INTO lens_types (
        code, name, slug, category_number, category_group, short_description, detailed_description,
        starting_price_cad, requires_prescription, is_placeholder_price, compatible_coatings_json,
        features_json, sort_order, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, '[]', ?, ?, 1)
      ON CONFLICT(code) DO UPDATE SET
        name = excluded.name,
        slug = excluded.slug,
        category_number = excluded.category_number,
        category_group = excluded.category_group,
        short_description = excluded.short_description,
        detailed_description = excluded.detailed_description,
        starting_price_cad = excluded.starting_price_cad,
        requires_prescription = excluded.requires_prescription,
        is_placeholder_price = 0,
        features_json = excluded.features_json,
        sort_order = excluded.sort_order,
        is_active = 1,
        updated_at = datetime('now')`,
      lt.code,
      lt.name,
      lt.slug,
      lt.category_number,
      lt.category_group,
      lt.short_description,
      lt.detailed_description,
      lt.starting_price_cad,
      lt.requires_prescription,
      JSON.stringify(lt.features || []),
      lt.sort_order
    );
  }

  // 6. Update Hero CMS secondary CTA to Luxury Collection
  const heroRow = await db.get(
    "SELECT content_json FROM homepage_sections WHERE section_key = 'hero'"
  );
  if (heroRow?.content_json) {
    try {
      const content = JSON.parse(heroRow.content_json);
      content.secondary_cta_label = 'EXPLORE LUXURY';
      content.secondary_cta_url = '/eyeglasses?category=luxury-eyeglasses';
      await db.run(
        "UPDATE homepage_sections SET content_json = ?, updated_at = datetime('now') WHERE section_key = 'hero'",
        JSON.stringify(content)
      );
    } catch {}
  }

  const summary = await db.all(
    `SELECT price_tier, gender_group, COUNT(*) AS count, MIN(price_cad) AS min_cad, MAX(price_cad) AS max_cad
     FROM products
     WHERE is_visible = 1
     GROUP BY price_tier, gender_group
     ORDER BY price_tier, gender_group`
  );
  const lensCount = await db.get('SELECT COUNT(*) AS count FROM lens_types WHERE is_active = 1');
  console.log('[DB] Combined 60-Product Catalog Synced:', summary);
  console.log('[DB] Active Official PDF Lens Options:', lensCount?.count);
  return summary;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  await syncEyeglassesCatalog();
  process.exit(0);
}
