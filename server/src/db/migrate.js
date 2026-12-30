import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { getDb, splitSqlStatements, withTransaction } from './database.js';

const migrations = [
  {
    id: '001_initial_eyefinity_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'super_admin')),
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS admin_users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT 'Store Administrator',
        permissions_json TEXT NOT NULL DEFAULT '["all"]',
        last_login_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        preferred_pd TEXT DEFAULT '',
        marketing_opt_in INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        token TEXT NOT NULL UNIQUE,
        expires_at TEXT NOT NULL,
        used_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        description TEXT DEFAULT '',
        badge_text TEXT DEFAULT '',
        starting_price_cad REAL DEFAULT 0,
        image_url TEXT DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS frame_shapes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        description TEXT DEFAULT '',
        icon_key TEXT DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sku TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        category_id INTEGER NOT NULL,
        frame_shape_id INTEGER,
        product_type TEXT NOT NULL DEFAULT 'eyeglasses' CHECK (product_type IN ('eyeglasses', 'sunglasses', 'accessory', 'lens_package')),
        subtitle TEXT DEFAULT '',
        description TEXT DEFAULT '',
        material TEXT DEFAULT '',
        price_cad REAL NOT NULL DEFAULT 0,
        compare_at_price_cad REAL,
        badge TEXT DEFAULT '',
        lens_width_mm INTEGER,
        bridge_width_mm INTEGER,
        temple_length_mm INTEGER,
        frame_width_mm INTEGER,
        measurement_code TEXT DEFAULT '',
        fit_category TEXT DEFAULT 'Medium',
        is_featured INTEGER NOT NULL DEFAULT 0,
        is_visible INTEGER NOT NULL DEFAULT 1,
        is_placeholder INTEGER NOT NULL DEFAULT 1,
        tryon_supported INTEGER NOT NULL DEFAULT 0,
        tryon_style_key TEXT DEFAULT '',
        tryon_color_hex TEXT DEFAULT '#1A1A1A',
        stock_status TEXT NOT NULL DEFAULT 'placeholder_demo',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
        FOREIGN KEY (frame_shape_id) REFERENCES frame_shapes(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS product_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        alt_text TEXT DEFAULT '',
        is_primary INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS product_variants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        color_name TEXT NOT NULL,
        color_hex TEXT NOT NULL DEFAULT '#1A1A1A',
        sku_suffix TEXT DEFAULT '',
        price_delta_cad REAL NOT NULL DEFAULT 0,
        image_url TEXT DEFAULT '',
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS lens_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        category_number TEXT DEFAULT '01',
        short_description TEXT DEFAULT '',
        detailed_description TEXT DEFAULT '',
        starting_price_cad REAL NOT NULL DEFAULT 0,
        requires_prescription INTEGER NOT NULL DEFAULT 1,
        is_placeholder_price INTEGER NOT NULL DEFAULT 1,
        compatible_coatings_json TEXT NOT NULL DEFAULT '[]',
        features_json TEXT NOT NULL DEFAULT '[]',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS lens_coatings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        eyebrow TEXT DEFAULT '',
        description TEXT DEFAULT '',
        price_cad REAL NOT NULL DEFAULT 0,
        price_label TEXT DEFAULT 'INCLUDED FREE',
        is_included_free INTEGER NOT NULL DEFAULT 0,
        compatible_lens_codes_json TEXT NOT NULL DEFAULT '["single-vision","progressive","blue-light","photochromic"]',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS prescriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        session_token TEXT DEFAULT '',
        submission_method TEXT NOT NULL CHECK (submission_method IN ('upload', 'manual', 'submit_later')),
        status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_upload', 'pending_review', 'verified', 'clarification_needed', 'rejected')),
        patient_name TEXT DEFAULT '',
        od_sph TEXT DEFAULT '',
        od_cyl TEXT DEFAULT '',
        od_axis TEXT DEFAULT '',
        od_add TEXT DEFAULT '',
        os_sph TEXT DEFAULT '',
        os_cyl TEXT DEFAULT '',
        os_axis TEXT DEFAULT '',
        os_add TEXT DEFAULT '',
        pd_single TEXT DEFAULT '',
        pd_right TEXT DEFAULT '',
        pd_left TEXT DEFAULT '',
        prescription_date TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        stored_filename TEXT DEFAULT '',
        original_filename TEXT DEFAULT '',
        mime_type TEXT DEFAULT '',
        file_size_bytes INTEGER DEFAULT 0,
        reviewed_by_admin_id INTEGER,
        review_notes TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (reviewed_by_admin_id) REFERENCES admin_users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS carts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        session_token TEXT NOT NULL UNIQUE,
        currency TEXT NOT NULL DEFAULT 'CAD',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS cart_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cart_id INTEGER NOT NULL,
        product_id INTEGER,
        variant_id INTEGER,
        item_type TEXT NOT NULL DEFAULT 'product' CHECK (item_type IN ('product', 'configured_eyewear', 'lens_replacement')),
        quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
        unit_frame_price_cad REAL NOT NULL DEFAULT 0,
        unit_lens_price_cad REAL NOT NULL DEFAULT 0,
        unit_coatings_price_cad REAL NOT NULL DEFAULT 0,
        lens_type_id INTEGER,
        lens_coatings_json TEXT NOT NULL DEFAULT '[]',
        prescription_id INTEGER,
        configuration_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
        FOREIGN KEY (lens_type_id) REFERENCES lens_types(id) ON DELETE SET NULL,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS addresses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        label TEXT DEFAULT 'Home',
        recipient_name TEXT NOT NULL,
        line1 TEXT NOT NULL,
        line2 TEXT DEFAULT '',
        city TEXT NOT NULL,
        province TEXT NOT NULL,
        postal_code TEXT NOT NULL,
        country TEXT NOT NULL DEFAULT 'Canada',
        phone TEXT DEFAULT '',
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT NOT NULL UNIQUE,
        user_id INTEGER,
        customer_email TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        customer_phone TEXT DEFAULT '',
        shipping_address_json TEXT NOT NULL,
        billing_address_json TEXT DEFAULT '{}',
        subtotal_cad REAL NOT NULL DEFAULT 0,
        shipping_cad REAL NOT NULL DEFAULT 0,
        tax_cad REAL NOT NULL DEFAULT 0,
        total_cad REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'CAD',
        order_status TEXT NOT NULL DEFAULT 'received_pending_payment' CHECK (
          order_status IN (
            'received_pending_payment',
            'awaiting_prescription',
            'in_optical_lab',
            'quality_inspection',
            'shipped',
            'delivered',
            'cancelled'
          )
        ),
        payment_status TEXT NOT NULL DEFAULT 'pending_gateway_configuration' CHECK (
          payment_status IN ('pending_gateway_configuration', 'unpaid', 'authorized', 'paid', 'refunded')
        ),
        payment_provider TEXT NOT NULL DEFAULT 'pending_client_configuration',
        prescription_status TEXT NOT NULL DEFAULT 'not_required',
        customer_notes TEXT DEFAULT '',
        admin_notes TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_id INTEGER,
        variant_id INTEGER,
        item_type TEXT NOT NULL DEFAULT 'product',
        title TEXT NOT NULL,
        variant_name TEXT DEFAULT '',
        measurement_code TEXT DEFAULT '',
        quantity INTEGER NOT NULL DEFAULT 1,
        unit_frame_price_cad REAL NOT NULL DEFAULT 0,
        unit_lens_price_cad REAL NOT NULL DEFAULT 0,
        unit_coatings_price_cad REAL NOT NULL DEFAULT 0,
        line_total_cad REAL NOT NULL DEFAULT 0,
        lens_type_name TEXT DEFAULT '',
        lens_coatings_json TEXT NOT NULL DEFAULT '[]',
        prescription_id INTEGER,
        configuration_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS wishlists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE,
        session_token TEXT UNIQUE,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS wishlist_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        wishlist_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE(wishlist_id, product_id),
        FOREIGN KEY (wishlist_id) REFERENCES wishlists(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS homepage_sections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        section_key TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        eyebrow TEXT DEFAULT '',
        subtitle TEXT DEFAULT '',
        content_json TEXT NOT NULL DEFAULT '{}',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_visible INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS website_settings (
        setting_key TEXT PRIMARY KEY,
        setting_value TEXT NOT NULL DEFAULT '',
        value_type TEXT NOT NULL DEFAULT 'string',
        category TEXT NOT NULL DEFAULT 'general',
        description TEXT DEFAULT '',
        is_public INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS contact_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        source TEXT DEFAULT 'homepage',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS lens_replacement_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_number TEXT NOT NULL UNIQUE,
        user_id INTEGER,
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT DEFAULT '',
        frame_brand TEXT NOT NULL,
        frame_model TEXT DEFAULT '',
        frame_material TEXT NOT NULL,
        frame_type TEXT NOT NULL DEFAULT 'full_rim',
        frame_condition TEXT NOT NULL,
        frame_notes TEXT DEFAULT '',
        lens_type_id INTEGER,
        lens_type_name TEXT DEFAULT '',
        lens_coatings_json TEXT NOT NULL DEFAULT '[]',
        prescription_id INTEGER,
        estimated_total_cad REAL NOT NULL DEFAULT 0,
        compatibility_status TEXT NOT NULL DEFAULT 'pending_lab_inspection' CHECK (
          compatibility_status IN ('pending_lab_inspection', 'compatible', 'requires_optician_call', 'incompatible')
        ),
        status TEXT NOT NULL DEFAULT 'submitted' CHECK (
          status IN ('submitted', 'awaiting_frame', 'lab_inspection', 'in_production', 'completed', 'cancelled')
        ),
        admin_notes TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        FOREIGN KEY (lens_type_id) REFERENCES lens_types(id) ON DELETE SET NULL,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE SET NULL
      );

      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_shape ON products(frame_shape_id);
      CREATE INDEX IF NOT EXISTS idx_products_type ON products(product_type);
      CREATE INDEX IF NOT EXISTS idx_products_visible ON products(is_visible);
      CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
      CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);
      CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
      CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
      CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
      CREATE INDEX IF NOT EXISTS idx_prescriptions_user ON prescriptions(user_id);
      CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status);
      CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
      CREATE INDEX IF NOT EXISTS idx_lens_replacement_status ON lens_replacement_requests(status);
    `,
  },
  {
    id: '002_payment_methods_cod_and_online',
    sql: `
      ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'cod';
      ALTER TABLE orders ADD COLUMN cod_fee_cad REAL NOT NULL DEFAULT 0;
      ALTER TABLE orders ADD COLUMN payment_reference TEXT DEFAULT '';
    `,
  },
  {
    id: '003_turso_cloud_assets_and_tryon',
    sql: `
      CREATE TABLE IF NOT EXISTS uploaded_assets (
        filename TEXT PRIMARY KEY,
        mime_type TEXT NOT NULL,
        data_base64 TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      ALTER TABLE prescriptions ADD COLUMN file_data_base64 TEXT DEFAULT '';

      CREATE TABLE IF NOT EXISTS tryon_sessions (
        token TEXT PRIMARY KEY,
        status TEXT NOT NULL DEFAULT 'waiting',
        phone_connected INTEGER NOT NULL DEFAULT 0,
        photo_data_url TEXT DEFAULT '',
        photo_updated_at INTEGER,
        frame_slug TEXT DEFAULT '',
        variant_id INTEGER,
        selection_source TEXT DEFAULT '',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_tryon_sessions_expires ON tryon_sessions(expires_at);
    `,
  },
  {
    id: '004_contact_message_replies',
    sql: `
      ALTER TABLE contact_messages ADD COLUMN admin_reply TEXT DEFAULT '';
      ALTER TABLE contact_messages ADD COLUMN replied_at TEXT;
    `,
  },
  {
    id: '005_product_inventory_management',
    sql: `
      ALTER TABLE products ADD COLUMN stock_quantity INTEGER NOT NULL DEFAULT 25;
      ALTER TABLE products ADD COLUMN sold_count INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE products ADD COLUMN low_stock_threshold INTEGER NOT NULL DEFAULT 5;
      UPDATE products
      SET sold_count = COALESCE((
        SELECT SUM(oi.quantity)
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE oi.product_id = products.id AND o.order_status != 'cancelled'
      ), 0);
      UPDATE products
      SET stock_status = CASE
        WHEN stock_quantity <= 0 THEN 'out_of_stock'
        WHEN stock_quantity <= low_stock_threshold THEN 'low_stock'
        ELSE 'in_stock'
      END;
    `,
  },
  {
    id: '006_product_id_and_model_no',
    sql: `
      ALTER TABLE products ADD COLUMN product_code TEXT DEFAULT '';
      ALTER TABLE products ADD COLUMN model_no TEXT DEFAULT '';
      UPDATE products SET model_no = sku WHERE COALESCE(model_no, '') = '';
    `,
  },
  {
    id: '007_sizes_tiers_and_variant_visibility',
    sql: `
      ALTER TABLE products ADD COLUMN price_tier TEXT NOT NULL DEFAULT 'Standard';
      ALTER TABLE products ADD COLUMN gender_group TEXT NOT NULL DEFAULT 'men';
      ALTER TABLE products ADD COLUMN default_size TEXT NOT NULL DEFAULT 'Medium';
      ALTER TABLE products ADD COLUMN available_sizes_json TEXT NOT NULL DEFAULT '["Small","Medium","Large"]';
      ALTER TABLE product_variants ADD COLUMN is_visible INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE lens_types ADD COLUMN category_group TEXT NOT NULL DEFAULT 'single_vision';
      ALTER TABLE orders ADD COLUMN discount_cad REAL NOT NULL DEFAULT 0;
      ALTER TABLE orders ADD COLUMN discount_label TEXT DEFAULT '';
      CREATE INDEX IF NOT EXISTS idx_products_tier ON products(price_tier);
      CREATE INDEX IF NOT EXISTS idx_products_gender ON products(gender_group);
    `,
  },
];

export async function runMigrations() {
  const db = getDb();
  await db.run(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  for (const m of migrations) {
    const existing = await db.get('SELECT id FROM schema_migrations WHERE id = ?', m.id);
    if (!existing) {
      const statements = splitSqlStatements(m.sql);
      await withTransaction(async (tx) => {
        for (const stmt of statements) {
          try {
            await tx.run(stmt);
          } catch (err) {
            // Safely tolerate idempotent duplicate-column errors if column already existed
            if (/duplicate column name/i.test(err.message || '')) continue;
            throw err;
          }
        }
        await tx.run('INSERT INTO schema_migrations (id) VALUES (?)', m.id);
      });
      console.log(`[DB] Applied migration: ${m.id}`);
    }
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  await runMigrations();
  console.log('[DB] Migrations complete.');
  process.exit(0);
}
