import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getDb } from './database.js';
import { runMigrations } from './migrate.js';
import { syncEyeglassesCatalog } from './syncEyeglassesCatalog.js';
import { config } from '../config.js';
import { hashPassword } from '../utils/security.js';

export async function seedDatabase() {
  const db = getDb();

  // Serverless cold-start ultra-fast path: 1 single query when Turso is already seeded
  if (config.isVercel) {
    try {
      const fastCheck = await db.get(
        "SELECT COUNT(*) AS c FROM products WHERE is_visible = 1 AND product_type = 'eyeglasses'"
      );
      if (fastCheck?.c >= 70) {
        return;
      }
    } catch {
      // Schema not ready yet — fall through to migrations & seeding
    }
  }

  await runMigrations();

  // Fast-path check for already-seeded Eyeglasses-only Turso database
  const [adminRow, mensCat, visibleProds, secRow, setRow] = await Promise.all([
    db.get('SELECT id FROM users WHERE email = ?', config.adminSeedEmail),
    db.get("SELECT id FROM categories WHERE slug = 'mens-eyeglasses' AND is_active = 1"),
    db.get("SELECT COUNT(*) AS c FROM products WHERE is_visible = 1 AND product_type = 'eyeglasses'"),
    db.get('SELECT COUNT(*) AS c FROM homepage_sections'),
    db.get('SELECT COUNT(*) AS c FROM website_settings'),
  ]);
  if (adminRow && mensCat && visibleProds?.c >= 70 && secRow?.c >= 11 && setRow?.c >= 20) {
    return;
  }

  // 1. Admin & Demo Customer Accounts
  const existingAdmin = adminRow;

  if (!existingAdmin) {
    const info = await db.run(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      config.adminSeedEmail,
      hashPassword(config.adminSeedPassword),
      'super_admin'
    );
    await db.run(
      'INSERT INTO admin_users (user_id, full_name, title, permissions_json) VALUES (?, ?, ?, ?)',
      info.lastInsertRowid,
      'EYEFINITY Atelier Admin',
      'Lead Optical Director',
      '["all"]'
    );
  }

  const demoCustomerEmail = 'claire.demo@eyefinity.ca';
  const existingCustomer = await db.get(
    'SELECT id FROM users WHERE email = ?',
    demoCustomerEmail
  );
  if (!existingCustomer) {
    const info = await db.run(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      demoCustomerEmail,
      hashPassword('CustomerDemo!2026'),
      'customer'
    );
    await db.run(
      'INSERT INTO customers (user_id, first_name, last_name, phone, preferred_pd) VALUES (?, ?, ?, ?, ?)',
      info.lastInsertRowid,
      'Claire',
      'Mercier (Demo)',
      '416-555-0142',
      '63.0'
    );
    await db.run(
      `INSERT INTO addresses (user_id, label, recipient_name, line1, city, province, postal_code, country, phone, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      info.lastInsertRowid,
      'Home',
      'Claire Mercier',
      '148 Ossington Ave, Suite 402',
      'Toronto',
      'ON',
      'M6J 2Z7',
      'Canada',
      '416-555-0142'
    );
  }

  // 2. Categories (Curated Collections from PDF + Optical Care)
  const categories = [
    {
      name: 'Optical Frames',
      slug: 'optical-frames',
      description: 'Architectural silhouettes tailored for all-day prescription clarity.',
      badge_text: '120+ STYLES',
      starting_price_cad: 119,
      image_url: '/assets/images/collection-optical.jpg',
      sort_order: 1,
    },
    {
      name: 'Sunglasses',
      slug: 'sunglasses',
      description: 'Polarized UV400 lenses set in hand-finished Canadian designs.',
      badge_text: 'POLARIZED',
      starting_price_cad: 139,
      image_url: '/assets/images/collection-sunglasses.jpg',
      sort_order: 2,
    },
    {
      name: 'Prescription Lenses',
      slug: 'prescription-lenses',
      description: 'Single-vision, progressive, and high-index lenses precision-cut to order.',
      badge_text: 'CUSTOM CUT',
      starting_price_cad: 85,
      image_url: '/assets/images/collection-lenses.jpg',
      sort_order: 3,
    },
    {
      name: 'Lens Upgrades',
      slug: 'lens-upgrades',
      description: 'Anti-reflective, blue-light filtering, and light-adaptive treatments.',
      badge_text: 'BLUE SHIELD',
      starting_price_cad: 45,
      image_url: '/assets/images/collection-upgrades.jpg',
      sort_order: 4,
    },
    {
      name: 'Optical Care',
      slug: 'optical-care',
      description: 'Essential care kits, structured leather cases, and optical microfibre.',
      badge_text: 'ACCESSORIES',
      starting_price_cad: 9,
      image_url: '/assets/images/care-case.jpg',
      sort_order: 5,
    },
  ];

  const insertCat = db.prepare(`
    INSERT OR IGNORE INTO categories (name, slug, description, badge_text, starting_price_cad, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const c of categories) {
    await insertCat.run(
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

  // 3. Frame Shapes (5 Interactive Shapes from PDF)
  const shapes = [
    {
      name: 'Rectangle',
      slug: 'rectangle',
      description: 'Structured angles that add definition to softer contours.',
      icon_key: 'rectangle',
      sort_order: 1,
    },
    {
      name: 'Round',
      slug: 'round',
      description: 'Timeless curves offering intellectual warmth and balance.',
      icon_key: 'round',
      sort_order: 2,
    },
    {
      name: 'Square',
      slug: 'square',
      description: 'Architectural confidence with balanced geometric lines.',
      icon_key: 'square',
      sort_order: 3,
    },
    {
      name: 'Oval',
      slug: 'oval',
      description: 'Harmonious proportions crafted for effortless versatility.',
      icon_key: 'oval',
      sort_order: 4,
    },
    {
      name: 'Cat-Eye',
      slug: 'cat-eye',
      description: 'Refined upswept geometry that subtly lifts the brow.',
      icon_key: 'cat-eye',
      sort_order: 5,
    },
  ];

  const insertShape = db.prepare(`
    INSERT OR IGNORE INTO frame_shapes (name, slug, description, icon_key, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const s of shapes) {
    await insertShape.run(s.name, s.slug, s.description, s.icon_key, s.sort_order);
  }

  const shapeMap = Object.fromEntries(
    (await db.all('SELECT id, slug FROM frame_shapes')).map((r) => [r.slug, r.id])
  );

  // 4. Products (Clearly flagged is_placeholder=1; matches PDF Iconic Silhouettes, Sunglasses, & Care)
  const products = [
    {
      sku: 'EF-OPT-ROWAN',
      name: 'The Rowan Optical',
      slug: 'the-rowan-optical',
      category: 'optical-frames',
      shape: 'rectangle',
      product_type: 'eyeglasses',
      subtitle: 'Modern rectangular • Acetate',
      description:
        'Precision-milled rectangular optical silhouette crafted from plant-derived Italian bio-acetate with reinforced five-barrel stainless hinges. Placeholder catalog item — configurable in Admin.',
      material: 'Italian Bio-Acetate',
      price_cad: 129.0,
      badge: 'BESTSELLER',
      lens_width_mm: 52,
      bridge_width_mm: 18,
      temple_length_mm: 142,
      frame_width_mm: 138,
      measurement_code: '52 □ 18 - 142',
      fit_category: 'Medium',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'rectangle',
      tryon_color_hex: '#191C1F',
      sort_order: 1,
      images: ['/assets/images/frame-rowan.jpg', '/assets/images/collection-optical.jpg'],
      variants: [
        { color_name: 'Matte Onyx', color_hex: '#191C1F', sku_suffix: 'BLK', is_default: 1 },
        { color_name: 'Espresso Tortoise', color_hex: '#5C3A21', sku_suffix: 'TOR', is_default: 0 },
        { color_name: 'Slate Crystal', color_hex: '#7C858D', sku_suffix: 'SLT', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-ELLIS',
      name: 'The Ellis Optical',
      slug: 'the-ellis-optical',
      category: 'optical-frames',
      shape: 'square',
      product_type: 'eyeglasses',
      subtitle: 'Soft-square frame • Acetate',
      description:
        'A softly bevelled architectural square frame engineered for all-day weightless balance and effortless progressive or single-vision compatibility. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 149.0,
      badge: 'NEW ARRIVAL',
      lens_width_mm: 50,
      bridge_width_mm: 20,
      temple_length_mm: 145,
      frame_width_mm: 136,
      measurement_code: '50 □ 20 - 145',
      fit_category: 'Medium',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'square',
      tryon_color_hex: '#7D8287',
      sort_order: 2,
      images: ['/assets/images/frame-ellis.jpg', '/assets/images/tryon-split.jpg'],
      variants: [
        { color_name: 'Mist Smoke', color_hex: '#7D8287', sku_suffix: 'SMK', is_default: 1 },
        { color_name: 'Warm Havana', color_hex: '#6B4423', sku_suffix: 'HAV', is_default: 0 },
        { color_name: 'Deep Pine', color_hex: '#183C38', sku_suffix: 'PIN', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-AVERY',
      name: 'The Avery Optical',
      slug: 'the-avery-optical',
      category: 'optical-frames',
      shape: 'round',
      product_type: 'eyeglasses',
      subtitle: 'Rounded wire • Stainless Steel',
      description:
        'Featherlight brushed gold-tone titanium and surgical stainless steel wire frame with custom silicone nose pads for micro-adjusted comfort. Placeholder catalog item.',
      material: 'Brushed Titanium & Stainless Steel',
      price_cad: 139.0,
      badge: 'TITANIUM',
      lens_width_mm: 49,
      bridge_width_mm: 21,
      temple_length_mm: 140,
      frame_width_mm: 132,
      measurement_code: '49 □ 21 - 140',
      fit_category: 'Narrow / Medium',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'round',
      tryon_color_hex: '#B89B6A',
      sort_order: 3,
      images: ['/assets/images/frame-avery.jpg', '/assets/images/care-case.jpg'],
      variants: [
        { color_name: 'Brushed Champagne Gold', color_hex: '#B89B6A', sku_suffix: 'GLD', is_default: 1 },
        { color_name: 'Gunmetal Slate', color_hex: '#4A5056', sku_suffix: 'GUN', is_default: 0 },
        { color_name: 'Matte Obsidian', color_hex: '#1C1E21', sku_suffix: 'OBS', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-MORGAN',
      name: 'The Morgan Optical',
      slug: 'the-morgan-optical',
      category: 'optical-frames',
      shape: 'square',
      product_type: 'eyeglasses',
      subtitle: 'Geometric silhouette • Bio-Acetate',
      description:
        'Sculpted crown-panto geometric profile cut from layered tortoiseshell bio-acetate with hand-polished temple bevels and signature metal pins. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 159.0,
      badge: 'SIGNATURE',
      lens_width_mm: 51,
      bridge_width_mm: 19,
      temple_length_mm: 145,
      frame_width_mm: 137,
      measurement_code: '51 □ 19 - 145',
      fit_category: 'Medium',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'geometric',
      tryon_color_hex: '#5A371E',
      sort_order: 4,
      images: ['/assets/images/frame-morgan.jpg', '/assets/images/lab-bench.jpg'],
      variants: [
        { color_name: 'Atelier Tortoise', color_hex: '#5A371E', sku_suffix: 'TOR', is_default: 1 },
        { color_name: 'Jet Black', color_hex: '#15171A', sku_suffix: 'BLK', is_default: 0 },
        { color_name: 'Forest Moss', color_hex: '#22473F', sku_suffix: 'MOS', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-LAURENT',
      name: 'The Laurent Optical',
      slug: 'the-laurent-optical',
      category: 'optical-frames',
      shape: 'oval',
      product_type: 'eyeglasses',
      subtitle: 'Balanced oval • Bio-Acetate',
      description:
        'Softly curved oval silhouette designed in Toronto for understated everyday refinement and balanced optical centration. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 139.0,
      badge: 'ATELIER',
      lens_width_mm: 50,
      bridge_width_mm: 19,
      temple_length_mm: 142,
      frame_width_mm: 135,
      measurement_code: '50 □ 19 - 142',
      fit_category: 'Medium',
      is_featured: 0,
      tryon_supported: 1,
      tryon_style_key: 'oval',
      tryon_color_hex: '#634128',
      sort_order: 5,
      images: ['/assets/images/frame-laurent.jpg', '/assets/images/collection-optical.jpg'],
      variants: [
        { color_name: 'Stone Smoke', color_hex: '#8C847C', sku_suffix: 'STN', is_default: 1 },
        { color_name: 'Warm Chestnut', color_hex: '#634128', sku_suffix: 'CHS', is_default: 0 },
        { color_name: 'Deep Pine', color_hex: '#183C38', sku_suffix: 'PIN', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-CELINE',
      name: 'The Celine Cat-Eye',
      slug: 'the-celine-cat-eye',
      category: 'optical-frames',
      shape: 'cat-eye',
      product_type: 'eyeglasses',
      subtitle: 'Sculpted upswept brow • Acetate',
      description:
        'Modern architectural cat-eye featuring an understated brow lift and crisp inner beveling that complements round, oval, and square faces. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 154.0,
      badge: 'SCULPTED',
      lens_width_mm: 52,
      bridge_width_mm: 17,
      temple_length_mm: 142,
      frame_width_mm: 136,
      measurement_code: '52 □ 17 - 142',
      fit_category: 'Medium',
      is_featured: 0,
      tryon_supported: 1,
      tryon_style_key: 'cat-eye',
      tryon_color_hex: '#2D1E19',
      sort_order: 6,
      images: ['/assets/images/frame-celine.jpg', '/assets/images/hero-portrait.jpg'],
      variants: [
        { color_name: 'Dark Espresso', color_hex: '#2D1E19', sku_suffix: 'ESP', is_default: 1 },
        { color_name: 'Bordeaux Smoke', color_hex: '#6E2532', sku_suffix: 'BRD', is_default: 0 },
        { color_name: 'Emerald Pine', color_hex: '#16453E', sku_suffix: 'EMR', is_default: 0 },
      ],
    },
    {
      sku: 'EF-OPT-MERCER',
      name: 'The Mercer Wide',
      slug: 'the-mercer-wide',
      category: 'optical-frames',
      shape: 'rectangle',
      product_type: 'eyeglasses',
      subtitle: 'Architectural wide rectangle • Acetate',
      description:
        'Extended 144mm span engineered specifically for wider face profiles without temple pinch, finished with spring-assisted titanium hinges. Placeholder catalog item.',
      material: 'Bio-Acetate & Titanium',
      price_cad: 164.0,
      badge: 'WIDE FIT',
      lens_width_mm: 55,
      bridge_width_mm: 18,
      temple_length_mm: 148,
      frame_width_mm: 144,
      measurement_code: '55 □ 18 - 148',
      fit_category: 'Wide',
      is_featured: 0,
      tryon_supported: 1,
      tryon_style_key: 'rectangle',
      tryon_color_hex: '#20262B',
      sort_order: 7,
      images: ['/assets/images/frame-mercer.jpg'],
      variants: [
        { color_name: 'Charcoal Slate', color_hex: '#2E3A46', sku_suffix: 'CHR', is_default: 1 },
        { color_name: 'Warm Havana', color_hex: '#6B4423', sku_suffix: 'HAV', is_default: 0 },
        { color_name: 'Matte Onyx', color_hex: '#141619', sku_suffix: 'ONX', is_default: 0 },
      ],
    },
    {
      sku: 'EF-SUN-SOL',
      name: 'The Sol Sunglasses',
      slug: 'the-sol-sunglasses',
      category: 'sunglasses',
      shape: 'square',
      product_type: 'sunglasses',
      subtitle: 'Gloss Onyx • Polarized UV400',
      description:
        'Bold architectural square sunglasses crafted in glossy obsidian bio-acetate with glare-eliminating CR-39 polarized lenses and 100% UV400 defence. Prescription-ready placeholder item.',
      material: 'Italian Bio-Acetate',
      price_cad: 119.0,
      badge: 'POLARIZED',
      lens_width_mm: 53,
      bridge_width_mm: 19,
      temple_length_mm: 145,
      frame_width_mm: 141,
      measurement_code: '53 □ 19 - 145',
      fit_category: 'Medium / Wide',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'sun-square',
      tryon_color_hex: '#121315',
      sort_order: 8,
      images: ['/assets/images/frame-sol-sun.jpg', '/assets/images/sun-sol.jpg'],
      variants: [
        { color_name: 'Gloss Onyx', color_hex: '#121315', sku_suffix: 'ONX', is_default: 1 },
        { color_name: 'Amber Tortoise', color_hex: '#7A461E', sku_suffix: 'TOR', is_default: 0 },
        { color_name: 'Forest Slate', color_hex: '#1D4742', sku_suffix: 'FOR', is_default: 0 },
      ],
    },
    {
      sku: 'EF-SUN-COVE',
      name: 'The Cove Sunglasses',
      slug: 'the-cove-sunglasses',
      category: 'sunglasses',
      shape: 'round',
      product_type: 'sunglasses',
      subtitle: 'Amber Horn • Polarized UV400',
      description:
        'Warm translucent amber-horn round sunglasses pairing vintage keyhole bridge proportions with modern anti-reflective back-surface polarized sun lenses. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 139.0,
      badge: 'POLARIZED',
      lens_width_mm: 51,
      bridge_width_mm: 20,
      temple_length_mm: 145,
      frame_width_mm: 138,
      measurement_code: '51 □ 20 - 145',
      fit_category: 'Medium',
      is_featured: 1,
      tryon_supported: 1,
      tryon_style_key: 'sun-round',
      tryon_color_hex: '#9A6B3B',
      sort_order: 9,
      images: ['/assets/images/frame-cove-sun.jpg', '/assets/images/sun-cove.jpg'],
      variants: [
        { color_name: 'Amber Horn', color_hex: '#9A6B3B', sku_suffix: 'AMB', is_default: 1 },
        { color_name: 'Obsidian Black', color_hex: '#191C20', sku_suffix: 'OBS', is_default: 0 },
        { color_name: 'Deep Pine', color_hex: '#1B4B44', sku_suffix: 'PIN', is_default: 0 },
      ],
    },
    {
      sku: 'EF-SUN-SOLSTICE',
      name: 'The Solstice Sun',
      slug: 'the-solstice-sun',
      category: 'sunglasses',
      shape: 'cat-eye',
      product_type: 'sunglasses',
      subtitle: 'Havana Gold • Polarized UV400',
      description:
        'Refined cat-eye sun silhouette combining rich tortoise acetate rims with brushed gold titanium temples and warm bronze polarized optics. Placeholder catalog item.',
      material: 'Bio-Acetate & Gold Titanium',
      price_cad: 149.0,
      badge: 'LIMITED',
      lens_width_mm: 52,
      bridge_width_mm: 18,
      temple_length_mm: 142,
      frame_width_mm: 139,
      measurement_code: '52 □ 18 - 142',
      fit_category: 'Medium',
      is_featured: 0,
      tryon_supported: 1,
      tryon_style_key: 'sun-cateye',
      tryon_color_hex: '#5E381D',
      sort_order: 10,
      images: ['/assets/images/frame-solstice-sun.jpg', '/assets/images/collection-sunglasses.jpg'],
      variants: [
        { color_name: 'Havana & Gold', color_hex: '#5E381D', sku_suffix: 'HVG', is_default: 1 },
        { color_name: 'Obsidian & Gold', color_hex: '#16181A', sku_suffix: 'OBG', is_default: 0 },
        { color_name: 'Bordeaux & Gold', color_hex: '#6B2430', sku_suffix: 'BRD', is_default: 0 },
      ],
    },
    {
      sku: 'EF-SUN-CREST',
      name: 'The Crest Oval Sun',
      slug: 'the-crest-oval-sun',
      category: 'sunglasses',
      shape: 'oval',
      product_type: 'sunglasses',
      subtitle: 'Warm Tortoise • Polarized UV400',
      description:
        'Compact editorial oval sunglasses delivering full UVA/UVB shielding with hydrophobic smudge-resistant lens finishing. Placeholder catalog item.',
      material: 'Italian Bio-Acetate',
      price_cad: 134.0,
      badge: 'POLARIZED',
      lens_width_mm: 50,
      bridge_width_mm: 20,
      temple_length_mm: 145,
      frame_width_mm: 136,
      measurement_code: '50 □ 20 - 145',
      fit_category: 'Narrow / Medium',
      is_featured: 0,
      tryon_supported: 1,
      tryon_style_key: 'sun-round',
      tryon_color_hex: '#7C4D27',
      sort_order: 11,
      images: ['/assets/images/frame-crest-sun.jpg', '/assets/images/sun-cove.jpg'],
      variants: [
        { color_name: 'Warm Espresso', color_hex: '#4E301C', sku_suffix: 'ESP', is_default: 1 },
        { color_name: 'Slate Blue', color_hex: '#2D4863', sku_suffix: 'SLT', is_default: 0 },
        { color_name: 'Moss Olive', color_hex: '#2F4D3F', sku_suffix: 'MOS', is_default: 0 },
      ],
    },
    {
      sku: 'EF-CARE-CASE',
      name: 'Structured Eyeglass Case',
      slug: 'structured-eyeglass-case',
      category: 'optical-care',
      shape: null,
      product_type: 'accessory',
      subtitle: 'Pebbled Vegan Leather • Suede Lining',
      description:
        'Crush-resistant structured silhouette lined in ultra-soft brushed suede to safeguard frames and anti-reflective coatings in transit. Placeholder catalog item.',
      material: 'Pebbled Vegan Leather',
      price_cad: 24.0,
      badge: 'OPTICAL CARE',
      measurement_code: '165 × 64 × 38 mm',
      fit_category: 'Universal',
      is_featured: 0,
      tryon_supported: 0,
      sort_order: 12,
      images: ['/assets/images/care-case.jpg'],
      variants: [
        { color_name: 'Saddle Tan', color_hex: '#9A6340', sku_suffix: 'TAN', is_default: 1 },
        { color_name: 'Obsidian', color_hex: '#1C1E21', sku_suffix: 'BLK', is_default: 0 },
      ],
    },
    {
      sku: 'EF-CARE-KIT',
      name: 'Lens Cleaning Kit',
      slug: 'lens-cleaning-kit',
      category: 'optical-care',
      shape: null,
      product_type: 'accessory',
      subtitle: 'Alcohol-Free Mist • Anti-Static Formula',
      description:
        'Optical-grade, alcohol- and ammonia-free cleaning mist formulated specifically for multi-layer anti-reflective and blue-light coatings, paired with a heavy-weave cloth. Placeholder catalog item.',
      material: 'Optical Mist + Microfibre',
      price_cad: 19.0,
      badge: 'BESTSELLER',
      measurement_code: '60 ml Amber Bottle',
      fit_category: 'Universal',
      is_featured: 0,
      tryon_supported: 0,
      sort_order: 13,
      images: ['/assets/images/care-kit.jpg'],
      variants: [{ color_name: 'Atelier Amber', color_hex: '#8C5220', sku_suffix: 'AMB', is_default: 1 }],
    },
    {
      sku: 'EF-CARE-CLOTH',
      name: 'Microfibre Cloth Set',
      slug: 'microfibre-cloth-set',
      category: 'optical-care',
      shape: null,
      product_type: 'accessory',
      subtitle: '3-Piece Washable Optical Weave',
      description:
        'Set of three ultra-fine, lint-free microfibre lens cloths in Cream, Sage, and Atelier Navy for streak-free maintenance without micro-abrasions. Placeholder catalog item.',
      material: 'High-Density Optical Microfibre',
      price_cad: 9.0,
      badge: 'ESSENTIAL',
      measurement_code: '180 × 180 mm (Set of 3)',
      fit_category: 'Universal',
      is_featured: 0,
      tryon_supported: 0,
      sort_order: 14,
      images: ['/assets/images/care-cloth.jpg'],
      variants: [
        { color_name: 'Cream / Sage / Navy', color_hex: '#7C9386', sku_suffix: 'TRIO', is_default: 1 },
      ],
    },
  ];

  const existingProd = db.prepare('SELECT id FROM products WHERE slug = ?');
  const insertProd = db.prepare(`
    INSERT INTO products (
      sku, name, slug, category_id, frame_shape_id, product_type, subtitle, description,
      material, price_cad, badge, lens_width_mm, bridge_width_mm, temple_length_mm,
      frame_width_mm, measurement_code, fit_category, is_featured, is_visible, is_placeholder,
      tryon_supported, tryon_style_key, tryon_color_hex, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
  `);
  const insertImg = db.prepare(`
    INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);
  const insertVar = db.prepare(`
    INSERT INTO product_variants (product_id, color_name, color_hex, sku_suffix, is_default)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const p of products) {
    if (await existingProd.get(p.slug)) continue;
    const res = await insertProd.run(
      p.sku,
      p.name,
      p.slug,
      catMap[p.category],
      p.shape ? shapeMap[p.shape] : null,
      p.product_type,
      p.subtitle,
      p.description,
      p.material,
      p.price_cad,
      p.badge,
      p.lens_width_mm ?? null,
      p.bridge_width_mm ?? null,
      p.temple_length_mm ?? null,
      p.frame_width_mm ?? null,
      p.measurement_code || '',
      p.fit_category || 'Medium',
      p.is_featured || 0,
      p.tryon_supported || 0,
      p.tryon_style_key || '',
      p.tryon_color_hex || '#1A1A1A',
      p.sort_order || 0
    );
    const pid = res.lastInsertRowid;
    for (let i = 0; i < p.images.length; i++) {
      await insertImg.run(pid, p.images[i], `${p.name} view ${i + 1}`, i === 0 ? 1 : 0, i);
    }
    for (const v of p.variants) {
      await insertVar.run(pid, v.color_name, v.color_hex, v.sku_suffix, v.is_default);
    }
  }

  // 5. Lens Types (Matches PDF Shop Lenses by Type & Direct Pricing)
  const lensTypes = [
    {
      code: 'single-vision',
      name: 'Single-Vision Lenses',
      slug: 'single-vision',
      category_number: '01',
      short_description: 'Crisp correction for distance, driving, or reading with wide edge-to-edge clarity.',
      detailed_description:
        'Digital freeform single-vision lenses surfaced in Canada to within 0.01 diopter tolerance. Includes anti-reflective, scratch-resistant, and UV400 protection.',
      starting_price_cad: 59.0,
      requires_prescription: 1,
      compatible_coatings_json: JSON.stringify([
        'anti-reflective',
        'scratch-resistant',
        'uv400',
        'blue-light-filter',
        'high-index-167',
        'photochromic-upgrade',
      ]),
      features_json: JSON.stringify([
        '1.59 Polycarbonate or 1.67 High-Index',
        'Includes Anti-Reflective & UV400',
        'Ideal for ±0.25 to ±6.00 SPH',
      ]),
      sort_order: 1,
    },
    {
      code: 'progressive',
      name: 'Progressive Lenses',
      slug: 'progressive',
      category_number: '02',
      short_description: 'Seamless multifocal transitions for distance, intermediate, and near vision.',
      detailed_description:
        'Wide-corridor digital progressive lenses eliminating harsh bifocal lines, custom-mapped to your pupillary distance and frame pantoscopic tilt.',
      starting_price_cad: 149.0,
      requires_prescription: 1,
      compatible_coatings_json: JSON.stringify([
        'anti-reflective',
        'scratch-resistant',
        'uv400',
        'blue-light-filter',
        'high-index-167',
        'photochromic-upgrade',
      ]),
      features_json: JSON.stringify([
        'Wide Distortion-Free Reading Corridor',
        'Smooth Far / Mid / Near Transitions',
        'Requires ADD Value on Prescription',
      ]),
      sort_order: 2,
    },
    {
      code: 'blue-light',
      name: 'Blue-Light Filtering',
      slug: 'blue-light',
      category_number: '03',
      short_description: 'Targeted HEV wavelength filtering for extended studio, monitor, and screen comfort.',
      detailed_description:
        'Available with or without prescription, filtering high-energy visible blue light (400–455nm) with minimal yellow tint shift for colour-sensitive creative work.',
      starting_price_cad: 89.0,
      requires_prescription: 0,
      compatible_coatings_json: JSON.stringify([
        'anti-reflective',
        'scratch-resistant',
        'uv400',
        'high-index-167',
      ]),
      features_json: JSON.stringify([
        'Filters 400–455nm HEV Blue Spectrum',
        'Available Non-Rx or Prescription',
        'Low-Tint Neutral Optical Finish',
      ]),
      sort_order: 3,
    },
    {
      code: 'photochromic',
      name: 'Photochromic Lenses',
      slug: 'photochromic',
      category_number: '04',
      short_description: 'Light-adaptive lenses that shift seamlessly from clear indoors to sun-ready outdoors.',
      detailed_description:
        'Rapid UV-activated photochromic molecules transition smoothly in Canadian daylight and clear rapidly indoors, blocking 100% UVA/UVB rays.',
      starting_price_cad: 129.0,
      requires_prescription: 1,
      compatible_coatings_json: JSON.stringify([
        'anti-reflective',
        'scratch-resistant',
        'uv400',
        'blue-light-filter',
        'high-index-167',
      ]),
      features_json: JSON.stringify([
        'Adapts Automatically to Outdoor UV',
        'Crystal Clear Indoors, Charcoal Tint Outdoors',
        'Includes Premium Anti-Reflective Finish',
      ]),
      sort_order: 4,
    },
  ];

  const insertLensType = db.prepare(`
    INSERT OR IGNORE INTO lens_types (
      code, name, slug, category_number, short_description, detailed_description,
      starting_price_cad, requires_prescription, is_placeholder_price,
      compatible_coatings_json, features_json, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);
  for (const lt of lensTypes) {
    await insertLensType.run(
      lt.code,
      lt.name,
      lt.slug,
      lt.category_number,
      lt.short_description,
      lt.detailed_description,
      lt.starting_price_cad,
      lt.requires_prescription,
      lt.compatible_coatings_json,
      lt.features_json,
      lt.sort_order
    );
  }

  // 6. Lens Coatings & Enhancements (Matches PDF Section 10 + Wizard Step 3)
  const coatings = [
    {
      code: 'anti-reflective',
      name: 'Anti-Reflective Coating',
      eyebrow: 'GLARE REDUCTION',
      description: 'Multi-layer hydrophobic AR coating eliminates distracting reflections for night driving and video calls.',
      price_cad: 0,
      price_label: 'INCLUDED FREE',
      is_included_free: 1,
      compatible: ['single-vision', 'progressive', 'blue-light', 'photochromic'],
      sort_order: 1,
    },
    {
      code: 'scratch-resistant',
      name: 'Scratch-Resistant Hard Coat',
      eyebrow: 'SURFACE PROTECTION',
      description: 'Quartz-grade hard coating applied to both front and back lens surfaces to resist daily wear.',
      price_cad: 0,
      price_label: 'INCLUDED FREE',
      is_included_free: 1,
      compatible: ['single-vision', 'progressive', 'blue-light', 'photochromic'],
      sort_order: 2,
    },
    {
      code: 'uv400',
      name: '100% UV400 Protection',
      eyebrow: 'SOLAR DEFENCE',
      description: 'Full-spectrum UVA and UVB radiation blocking embedded directly into every lens substrate.',
      price_cad: 0,
      price_label: 'INCLUDED FREE',
      is_included_free: 1,
      compatible: ['single-vision', 'progressive', 'blue-light', 'photochromic'],
      sort_order: 3,
    },
    {
      code: 'high-index-167',
      name: 'High-Index 1.67 Thin Lenses',
      eyebrow: 'SLIM PROFILE',
      description: 'Up to 35% thinner and lighter than standard lenses — recommended for prescriptions stronger than ±3.50.',
      price_cad: 55.0,
      price_label: '+C$ 55.00 (est.)',
      is_included_free: 0,
      compatible: ['single-vision', 'progressive', 'blue-light', 'photochromic'],
      sort_order: 4,
    },
    {
      code: 'blue-light-filter',
      name: 'Blue-Light Filter Shield',
      eyebrow: 'DIGITAL COMFORT',
      description: 'Adds selective 400–455nm high-energy blue-light filtration to your prescription lenses.',
      price_cad: 35.0,
      price_label: '+C$ 35.00 (est.)',
      is_included_free: 0,
      compatible: ['single-vision', 'progressive', 'photochromic'],
      sort_order: 5,
    },
    {
      code: 'photochromic-upgrade',
      name: 'Photochromic Light-Adaptive',
      eyebrow: 'INDOOR TO OUTDOOR',
      description: 'Automatically darkens in sunlight and returns to crystal clarity indoors.',
      price_cad: 85.0,
      price_label: '+C$ 85.00 (est.)',
      is_included_free: 0,
      compatible: ['single-vision', 'progressive'],
      sort_order: 6,
    },
  ];

  const insertCoating = db.prepare(`
    INSERT OR IGNORE INTO lens_coatings (
      code, name, eyebrow, description, price_cad, price_label,
      is_included_free, compatible_lens_codes_json, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const co of coatings) {
    await insertCoating.run(
      co.code,
      co.name,
      co.eyebrow,
      co.description,
      co.price_cad,
      co.price_label,
      co.is_included_free,
      JSON.stringify(co.compatible),
      co.sort_order
    );
  }

  // 7. Homepage CMS Sections (All editable via Admin > Homepage CMS)
  const sections = [
    {
      section_key: 'announcement_bar',
      eyebrow: 'A CLEARER WAY TO SHOP EYEWEAR MADE FOR CANADA',
      title: 'Complimentary shipping & Canadian prescription guarantee',
      subtitle: 'CAD C$ | Shipping & Delivery',
      content_json: JSON.stringify({
        left_text: 'A CLEARER WAY TO SHOP EYEWEAR MADE FOR CANADA',
        right_text: 'Complimentary shipping & Canadian prescription guarantee • CAD C$',
      }),
      sort_order: 1,
    },
    {
      section_key: 'hero',
      eyebrow: 'CANADIAN DESIGNED • TAILORED OPTICAL CRAFT',
      title: 'SEE YOURSELF DIFFERENTLY.',
      subtitle:
        'Architectural frames and precision-cut Canadian prescription lenses crafted for clarity, balance, and effortless daily wear.',
      content_json: JSON.stringify({
        primary_cta_label: 'SHOP EYEGLASSES',
        primary_cta_url: '/eyeglasses',
        secondary_cta_label: 'EXPLORE SUNGLASSES',
        secondary_cta_url: '/sunglasses',
        tryon_prompt: 'Not sure which frames suit you? Try them virtually',
        hero_image: '/assets/images/hero-portrait.jpg',
        badge_top: 'AUTUMN/WINTER OPTICAL • ATELIER ARCHIVE N° 04',
        spec_metrics: '51 □ 19 — 145mm',
        spec_material: 'Italian Bio-Acetate',
      }),
      sort_order: 2,
    },
    {
      section_key: 'curated_collections',
      eyebrow: 'CURATED COLLECTIONS',
      title: 'FIND YOUR FRAME.',
      subtitle: 'Architectural silhouettes, polarized sun protection, and custom optical lens engineering.',
      content_json: JSON.stringify({}),
      sort_order: 3,
    },
    {
      section_key: 'iconic_silhouettes',
      eyebrow: 'ICONIC SILHOUETTES',
      title: "THE FRAMES EVERYONE'S NOTICING",
      subtitle: 'Our signature Canadian-designed optical silhouettes, available with prescription or non-prescription lenses.',
      content_json: JSON.stringify({
        cta_label: 'EXPLORE ALL OPTICAL FRAMES',
        cta_url: '/eyeglasses',
      }),
      sort_order: 4,
    },
    {
      section_key: 'virtual_tryon_promo',
      eyebrow: 'LIVE VIRTUAL TRY-ON',
      title: 'YOUR NEXT FRAMES. BEFORE THEY ARRIVE.',
      subtitle:
        'Experience live on-device facial landmark tracking, automated scale calibration, and side-by-side frame comparison directly from your browser camera.',
      content_json: JSON.stringify({
        cta_label: 'TRY FRAMES ON',
        cta_url: '/virtual-try-on',
        footnote: 'Zero-lag on-device tracking works on mobile & laptop cameras without uploading video.',
        preview_image: '/assets/images/tryon-split.jpg',
      }),
      sort_order: 5,
    },
    {
      section_key: 'lens_studio',
      eyebrow: 'EYEFINITY OPTICAL LENS STUDIO',
      title: 'THE RIGHT LENSES. A CLEARER EVERYDAY.',
      subtitle:
        'Every prescription lens is digitally surfaced to within 0.01 diopter tolerance and inspected by certified optical specialists before dispatch.',
      content_json: JSON.stringify({
        image_url: '/assets/images/lens-studio.jpg',
        callout_title: 'PERSONALIZED SELECTION',
        callout_text: 'Surfaced to within 0.01 diopter optometrist tolerances',
      }),
      sort_order: 6,
    },
    {
      section_key: 'lens_replacement_banner',
      eyebrow: 'SUSTAINABLE OPTICAL PROGRAM',
      title: 'LOVE YOUR FRAMES? GIVE THEM NEW LENSES.',
      subtitle:
        'Send us your favourite existing eyeglasses or sunglasses. Our Toronto optical lab inspects frame compatibility and fits fresh precision-cut lenses.',
      content_json: JSON.stringify({
        cta_label: 'EXPLORE LENS REPLACEMENT',
        cta_url: '/lens-replacement',
        shipping_note: 'Insured two-way Canadian courier guidance provided after lab compatibility review.',
        image_url: '/assets/images/lab-bench.jpg',
      }),
      sort_order: 7,
    },
    {
      section_key: 'solar_editorial',
      eyebrow: 'SOLAR EDITORIAL',
      title: 'MAKE EVERY LOOK A LITTLE BOLDER.',
      subtitle:
        'Polarized UV400 sun lenses paired with sculpted Italian bio-acetate — available with or without your prescription.',
      content_json: JSON.stringify({
        cta_label: 'SHOP SUNGLASSES',
        cta_url: '/sunglasses',
      }),
      sort_order: 8,
    },
    {
      section_key: 'sizing_guide',
      eyebrow: 'PRECISION SIZING',
      title: 'YOUR FIT, FIGURED OUT.',
      subtitle: 'Understanding the three engraved numbers inside your temple ensures effortless all-day balance.',
      content_json: JSON.stringify({
        metrics: [
          {
            code: '01 / TOTAL SPAN',
            title: 'Frame Width',
            range: '128mm – 145mm',
            description: 'Total horizontal span from hinge to hinge. Should align closely with the widest part of your temples.',
          },
          {
            code: '02 / NOSE BRIDGE',
            title: 'Bridge Distance',
            range: '16mm – 22mm',
            description: 'The distance between lenses across your nose bridge, determining stability without pinching or slipping.',
          },
          {
            code: '03 / ARM CONTOUR',
            title: 'Temple Length',
            range: '138mm – 148mm',
            description: 'The length of the side arms extending behind the ear for balanced weight distribution.',
          },
        ],
      }),
      sort_order: 9,
    },
    {
      section_key: 'testimonials',
      eyebrow: 'DEMO TESTIMONIAL LAYOUT',
      title: 'A CLEARER KIND OF CONFIDENCE.',
      subtitle: 'Placeholder customer feedback layout — replace with verified client reviews upon launch.',
      content_json: JSON.stringify({
        is_placeholder_notice: true,
        items: [
          {
            author: 'Claire M.',
            location: 'Vancouver, BC',
            frame: 'The Ellis Optical',
            quote: 'The live try-on matched the actual frame proportions remarkably well, and the anti-reflective finish stays clear through long studio days.',
            label: 'Placeholder Demo Review',
          },
          {
            author: 'David L.',
            location: 'Toronto, ON',
            frame: 'Lens Replacement Service',
            quote: 'Updating the prescription lenses inside my favourite vintage tortoiseshell frames was seamless from inspection to delivery.',
            label: 'Placeholder Demo Review',
          },
          {
            author: 'Elena K.',
            location: 'Montreal, QC',
            frame: 'The Avery Optical',
            quote: 'Featherlight titanium balance with zero pressure on the bridge. Uploading my optometrist prescription took less than a minute.',
            label: 'Placeholder Demo Review',
          },
        ],
      }),
      sort_order: 10,
    },
    {
      section_key: 'newsletter',
      eyebrow: 'ATELIER DISPATCHES',
      title: 'GOOD THINGS ARE IN SIGHT.',
      subtitle: 'Join for seasonal Canadian frame releases, optical care guides, and private atelier previews.',
      content_json: JSON.stringify({
        placeholder: 'Enter your email address',
        button_label: 'JOIN THE LIST',
      }),
      sort_order: 11,
    },
  ];

  const insertSection = db.prepare(`
    INSERT OR IGNORE INTO homepage_sections (section_key, title, eyebrow, subtitle, content_json, sort_order, is_visible)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);
  for (const sec of sections) {
    await insertSection.run(
      sec.section_key,
      sec.title,
      sec.eyebrow,
      sec.subtitle,
      sec.content_json,
      sec.sort_order
    );
  }

  // 8. Website Settings (Store Info, WhatsApp, Currency, Shipping, Payment Config)
  const settings = [
    ['brand_name', 'EYEFINITY', 'string', 'brand', 'Storefront brand name', 1],
    ['brand_tagline', 'Canadian Optical Atelier — See Yourself Differently.', 'string', 'brand', 'Brand tagline', 1],
    ['store_city', 'Toronto, ON, Canada', 'string', 'brand', 'Atelier headquarters location', 1],
    ['support_email', 'concierge@eyefinity.ca', 'string', 'contact', 'Placeholder customer support email (update with confirmed business email)', 1],
    ['support_phone', 'Pending client confirmation', 'string', 'contact', 'Confirmed store telephone number', 1],
    ['whatsapp_number', config.whatsappNumber, 'string', 'whatsapp', 'Confirmed WhatsApp number (international digits only, e.g. 14165550199). Leave blank until client confirms.', 1],
    ['whatsapp_default_message', config.whatsappDefaultMessage, 'string', 'whatsapp', 'Pre-filled WhatsApp support message', 1],
    ['currency_code', 'CAD', 'string', 'commerce', 'Primary storefront currency code', 1],
    ['currency_symbol', 'C$', 'string', 'commerce', 'Currency display symbol', 1],
    ['tax_rate_percent', '13', 'number', 'commerce', 'Estimated Canadian HST/GST rate (%) for checkout preview', 1],
    ['free_shipping_threshold_cad', '120', 'number', 'shipping', 'Minimum CAD order for complimentary Canadian shipping', 1],
    ['standard_shipping_cad', '12', 'number', 'shipping', 'Standard Canadian courier shipping rate (CAD)', 1],
    ['submit_prescription_later_enabled', 'true', 'boolean', 'optical', 'Allow customers to submit prescriptions after placing an order', 1],
    ['placeholder_pricing_notice', 'Estimated placeholder pricing shown for configuration preview until commercial pricing is finalized by EYEFINITY.', 'string', 'commerce', 'Disclosure shown on lens estimator & checkout', 1],
    ['payment_gateway_provider', config.paymentGatewayProvider, 'string', 'payment', 'Active online payment processor (e.g. stripe) once client supplies credentials', 1],
    ['payment_gateway_enabled', String(config.paymentGatewayEnabled), 'boolean', 'payment', 'Whether live online card capture is enabled (set true once STRIPE_SECRET_KEY is configured)', 1],
    ['cod_enabled', 'true', 'boolean', 'payment', 'Allow Cash on Delivery (COD) orders across Canada', 1],
    ['cod_fee_cad', '0', 'number', 'payment', 'Optional Cash on Delivery handling fee (CAD)', 1],
    ['online_payment_enabled', 'true', 'boolean', 'payment', 'Show Online Payment (Card / Apple Pay / Interac) option at checkout', 1],
    ['announcement_bar_text', 'A CLEARER WAY TO SHOP EYEWEAR MADE FOR CANADA', 'string', 'brand', 'Top announcement bar left text', 1],
  ];

  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO website_settings (setting_key, setting_value, value_type, category, description, is_public)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const s of settings) {
    await insertSetting.run(...s);
  }

  // Ensure the 4 active Eyeglasses categories & 72 curated eyeglasses are always synced
  await syncEyeglassesCatalog();
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  await seedDatabase();
  console.log('[DB] Seed complete.');
  process.exit(0);
}
