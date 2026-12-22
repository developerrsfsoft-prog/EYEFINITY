import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getDb } from './database.js';
import { runMigrations } from './migrate.js';
import {
  ALL_EYEGLASSES_PRODUCTS,
  EYEGLASSES_CATEGORIES,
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

  // 2. Upsert the 4 active Eyeglasses categories: Men's, Women's, Kids', Luxury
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

  // 3. Hide sunglasses & accessories from active catalog (Eyeglasses-only storefront)
  await db.run(
    `UPDATE products
     SET is_visible = 0, is_featured = 0, updated_at = datetime('now')
     WHERE product_type != 'eyeglasses'`
  );

  // 4. Upsert all 72 Eyeglasses products with 1-to-1 matched primary images, Try-On style keys & color swatches
  for (const p of ALL_EYEGLASSES_PRODUCTS) {
    const existing = await db.get('SELECT id FROM products WHERE slug = ?', p.slug);
    let pid;

    if (existing) {
      pid = existing.id;
      await db.run(
        `UPDATE products SET
          sku = ?, name = ?, category_id = ?, frame_shape_id = ?, product_type = 'eyeglasses',
          subtitle = ?, description = ?, material = ?, price_cad = ?, badge = ?,
          lens_width_mm = ?, bridge_width_mm = ?, temple_length_mm = ?, frame_width_mm = ?,
          measurement_code = ?, fit_category = ?, is_featured = ?, is_visible = 1,
          tryon_supported = 1, tryon_style_key = ?, tryon_color_hex = ?, sort_order = ?,
          updated_at = datetime('now')
         WHERE id = ?`,
        p.sku,
        p.name,
        catMap[p.category],
        p.shape ? shapeMap[p.shape] : null,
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
        p.fit_category,
        p.is_featured || 0,
        p.tryon_style_key,
        p.tryon_color_hex,
        p.sort_order,
        pid
      );
      // Ensure product image & Try-On silhouette match 1-to-1
      await db.run('DELETE FROM product_images WHERE product_id = ?', pid);
      for (let i = 0; i < p.images.length; i++) {
        await db.run(
          'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, ?, ?)',
          pid,
          p.images[i],
          `${p.name} front studio view`,
          i === 0 ? 1 : 0,
          i
        );
      }
      // Refresh variants if empty
      const varCount = await db.get(
        'SELECT COUNT(*) AS c FROM product_variants WHERE product_id = ?',
        pid
      );
      if (!varCount?.c) {
        for (const v of p.variants) {
          await db.run(
            'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default) VALUES (?, ?, ?, ?, ?)',
            pid,
            v.color_name,
            v.color_hex,
            v.sku_suffix,
            v.is_default
          );
        }
      }
    } else {
      const info = await db.run(
        `INSERT INTO products (
          sku, name, slug, category_id, frame_shape_id, product_type, subtitle, description,
          material, price_cad, badge, lens_width_mm, bridge_width_mm, temple_length_mm,
          frame_width_mm, measurement_code, fit_category, is_featured, is_visible, is_placeholder,
          tryon_supported, tryon_style_key, tryon_color_hex, sort_order
        ) VALUES (?, ?, ?, ?, ?, 'eyeglasses', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 1, ?, ?, ?)`,
        p.sku,
        p.name,
        p.slug,
        catMap[p.category],
        p.shape ? shapeMap[p.shape] : null,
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
        p.fit_category,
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
          `${p.name} front studio view`,
          i === 0 ? 1 : 0,
          i
        );
      }
      for (const v of p.variants) {
        await db.run(
          'INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default) VALUES (?, ?, ?, ?, ?)',
          pid,
          v.color_name,
          v.color_hex,
          v.sku_suffix,
          v.is_default
        );
      }
    }
  }

  // 5. Update Hero CMS secondary CTA to Luxury Eyeglasses (no Sunglasses link)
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
    `SELECT c.name, c.slug, COUNT(p.id) AS count, MIN(p.price_cad) AS min_p, MAX(p.price_cad) AS max_p
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_visible = 1
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.sort_order ASC`
  );
  console.log('[DB] Eyeglasses-Only Catalog Synced:', summary);
  return summary;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  await syncEyeglassesCatalog();
  process.exit(0);
}
