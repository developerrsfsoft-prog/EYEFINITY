import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

export async function getOrCreateCart(db, req) {
  let cart = null;
  if (req.user) {
    cart = await db.get('SELECT * FROM carts WHERE user_id = ?', req.user.id);
    if (!cart && req.sessionToken) {
      const guestCart = await db.get(
        'SELECT * FROM carts WHERE session_token = ? AND user_id IS NULL',
        req.sessionToken
      );
      if (guestCart) {
        await db.run(
          "UPDATE carts SET user_id = ?, updated_at = datetime('now') WHERE id = ?",
          req.user.id,
          guestCart.id
        );
        cart = await db.get('SELECT * FROM carts WHERE id = ?', guestCart.id);
      }
    }
    if (!cart) {
      const uniqueToken = `user_${req.user.id}_${crypto.randomBytes(12).toString('hex')}`;
      const info = await db.run(
        'INSERT INTO carts (user_id, session_token) VALUES (?, ?)',
        req.user.id,
        uniqueToken
      );
      cart = await db.get('SELECT * FROM carts WHERE id = ?', info.lastInsertRowid);
    }
  } else {
    cart = await db.get('SELECT * FROM carts WHERE session_token = ?', req.sessionToken);
    if (!cart) {
      const info = await db.run('INSERT INTO carts (session_token) VALUES (?)', req.sessionToken);
      cart = await db.get('SELECT * FROM carts WHERE id = ?', info.lastInsertRowid);
    }
  }
  return cart;
}

export async function hydrateCart(db, cartId) {
  const [rawItems, settingsRows] = await Promise.all([
    db.all(
      `SELECT ci.*,
              p.name AS product_name, p.slug AS product_slug, p.sku AS product_sku, p.product_code, p.model_no, p.measurement_code, p.material, p.product_type, p.price_tier, p.default_size,
              (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS product_image,
              pv.color_name AS variant_name, pv.color_hex AS variant_hex,
              lt.name AS lens_type_name, lt.code AS lens_type_code,
              rx.submission_method AS rx_method, rx.status AS rx_status, rx.patient_name AS rx_patient_name, rx.original_filename AS rx_filename
       FROM cart_items ci
       LEFT JOIN products p ON p.id = ci.product_id
       LEFT JOIN product_variants pv ON pv.id = ci.variant_id
       LEFT JOIN lens_types lt ON lt.id = ci.lens_type_id
       LEFT JOIN prescriptions rx ON rx.id = ci.prescription_id
       WHERE ci.cart_id = ?
       ORDER BY ci.id DESC`,
      cartId
    ),
    db.all(
      "SELECT setting_key, setting_value FROM website_settings WHERE setting_key IN ('free_shipping_threshold_cad', 'standard_shipping_cad', 'tax_rate_percent')"
    ),
  ]);

  const items = rawItems.map((item) => {
    const coatings = JSON.parse(item.lens_coatings_json || '[]');
    const config = JSON.parse(item.configuration_json || '{}');
    const unitTotal =
      Number(item.unit_frame_price_cad || 0) +
      Number(item.unit_lens_price_cad || 0) +
      Number(item.unit_coatings_price_cad || 0);
    return {
      ...item,
      lens_coatings: coatings,
      configuration: config,
      unit_total_cad: Number(unitTotal.toFixed(2)),
      line_total_cad: Number((unitTotal * item.quantity).toFixed(2)),
    };
  });

  const subtotal = Number(items.reduce((sum, i) => sum + i.line_total_cad, 0).toFixed(2));

  // Multi-Frame Purchase Discounts (PDF Section 3):
  // - Luxury frame purchased -> 60% off an additional Standard or Premium frame
  // - Premium frame purchased -> 40% off an additional Standard or Premium frame
  // - Standard frame purchased -> 30% off up to two additional Standard frames
  const frameUnits = [];
  for (const it of items) {
    if (!it.product_id || Number(it.unit_frame_price_cad || 0) <= 0) continue;
    const tier = String(it.price_tier || 'Standard');
    for (let q = 0; q < it.quantity; q++) {
      frameUnits.push({ tier, price: Number(it.unit_frame_price_cad || 0) });
    }
  }

  let discountCad = 0;
  let discountLabel = '';
  if (frameUnits.length >= 2) {
    const hasLuxury = frameUnits.some((u) => u.tier === 'Luxury');
    const hasPremium = frameUnits.some((u) => u.tier === 'Premium');
    const standardUnits = frameUnits.filter((u) => u.tier === 'Standard').sort((a, b) => a.price - b.price);
    const stdOrPremUnits = frameUnits
      .filter((u) => u.tier === 'Standard' || u.tier === 'Premium')
      .sort((a, b) => b.price - a.price);

    if (hasLuxury && stdOrPremUnits.length >= 1) {
      discountCad = Number((stdOrPremUnits[0].price * 0.6).toFixed(2));
      discountLabel = 'Multi-Frame Luxury Offer (60% Off Additional Standard/Premium Frame)';
    } else if (hasPremium && stdOrPremUnits.length >= 2) {
      // One Premium qualifies, the next Standard or Premium frame gets 40% off
      const remaining = [...stdOrPremUnits];
      const premIdx = remaining.findIndex((u) => u.tier === 'Premium');
      if (premIdx >= 0) remaining.splice(premIdx, 1);
      if (remaining.length >= 1) {
        discountCad = Number((remaining[0].price * 0.4).toFixed(2));
        discountLabel = 'Multi-Frame Premium Offer (40% Off Additional Standard/Premium Frame)';
      }
    } else if (standardUnits.length >= 2) {
      const extraStd = standardUnits.slice(0, Math.min(2, standardUnits.length - 1));
      discountCad = Number(extraStd.reduce((sum, u) => sum + u.price * 0.3, 0).toFixed(2));
      discountLabel = `Multi-Frame Standard Offer (30% Off ${extraStd.length} Additional Standard Frame${extraStd.length > 1 ? 's' : ''})`;
    }
  }

  const netSubtotal = Math.max(0, Number((subtotal - discountCad).toFixed(2)));
  const s = Object.fromEntries(settingsRows.map((r) => [r.setting_key, Number(r.setting_value)]));
  const freeThreshold = s.free_shipping_threshold_cad ?? 120;
  const standardShipping = s.standard_shipping_cad ?? 12;
  const taxRate = (s.tax_rate_percent ?? 13) / 100;

  const shipping = netSubtotal === 0 ? 0 : netSubtotal >= freeThreshold ? 0 : standardShipping;
  const estimatedTax = Number(((netSubtotal + shipping) * taxRate).toFixed(2));
  const total = Number((netSubtotal + shipping + estimatedTax).toFixed(2));
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return {
    cartId,
    items,
    itemCount,
    subtotal_cad: subtotal,
    discount_cad: discountCad,
    discount_label: discountLabel,
    shipping_cad: shipping,
    free_shipping_threshold_cad: freeThreshold,
    tax_cad: estimatedTax,
    total_cad: total,
  };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    res.json(await hydrateCart(db, cart.id));
  })
);

const addItemSchema = z.object({
  product_id: z.number().int().positive().nullable().optional(),
  variant_id: z.number().int().positive().nullable().optional(),
  item_type: z.enum(['product', 'configured_eyewear', 'lens_replacement']).default('product'),
  quantity: z.number().int().min(1).max(20).default(1),
  lens_type_id: z.number().int().positive().nullable().optional(),
  coating_codes: z.array(z.string()).optional().default([]),
  prescription_id: z.number().int().positive().nullable().optional(),
  configuration: z.record(z.any()).optional().default({}),
});

router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const parsed = addItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid cart item.' });
    }
    const d = parsed.data;
    const db = getDb();
    const cart = await getOrCreateCart(db, req);

    let framePrice = 0;
    let product = null;
    if (d.product_id) {
      product = await db.get(
        'SELECT id, price_cad, name, default_size, fit_category FROM products WHERE id = ? AND is_visible = 1',
        d.product_id
      );
      if (!product) {
        return res.status(404).json({ error: 'Selected product was not found.' });
      }
      framePrice = Number(product.price_cad);
      if (!d.configuration?.frameSize) {
        d.configuration = {
          ...(d.configuration || {}),
          frameSize: product.default_size || product.fit_category || 'Medium',
        };
      }
      if (d.variant_id) {
        const variant = await db.get(
          'SELECT price_delta_cad FROM product_variants WHERE id = ? AND product_id = ?',
          d.variant_id,
          product.id
        );
        if (variant) framePrice += Number(variant.price_delta_cad || 0);
      }
    } else if (d.item_type !== 'lens_replacement') {
      return res.status(400).json({ error: 'A frame or product must be selected.' });
    }

    let lensPrice = 0;
    let lensType = null;
    if (d.lens_type_id) {
      lensType = await db.get(
        'SELECT * FROM lens_types WHERE id = ? AND is_active = 1',
        d.lens_type_id
      );
      if (!lensType) {
        return res.status(404).json({ error: 'Selected lens type was not found.' });
      }
      lensPrice = Number(lensType.starting_price_cad);
    }

    let coatingsPrice = 0;
    const selectedCoatings = [];
    if (d.coating_codes.length) {
      const placeholders = d.coating_codes.map(() => '?').join(',');
      const rows = await db.all(
        `SELECT code, name, price_cad, is_included_free FROM lens_coatings WHERE code IN (${placeholders}) AND is_active = 1`,
        ...d.coating_codes
      );
      for (const c of rows) {
        coatingsPrice += Number(c.price_cad || 0);
        selectedCoatings.push({
          code: c.code,
          name: c.name,
          price_cad: Number(c.price_cad || 0),
          is_included_free: Boolean(c.is_included_free),
        });
      }
    }

    if (d.item_type === 'product' && !d.lens_type_id && !d.prescription_id) {
      const requestedSize = d.configuration?.frameSize || '';
      const candidates = await db.all(
        `SELECT id, quantity, configuration_json FROM cart_items
         WHERE cart_id = ? AND item_type = 'product' AND product_id = ?
           AND (variant_id IS ? OR variant_id = ?) AND lens_type_id IS NULL`,
        cart.id,
        d.product_id,
        d.variant_id ?? null,
        d.variant_id ?? null
      );
      const existing = candidates.find((c) => {
        try {
          return (JSON.parse(c.configuration_json || '{}').frameSize || '') === requestedSize;
        } catch {
          return !requestedSize;
        }
      });
      if (existing) {
        await db.run(
          "UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?",
          Math.min(20, existing.quantity + d.quantity),
          existing.id
        );
        return res.status(200).json(await hydrateCart(db, cart.id));
      }
    }

    await db.run(
      `INSERT INTO cart_items (
        cart_id, product_id, variant_id, item_type, quantity,
        unit_frame_price_cad, unit_lens_price_cad, unit_coatings_price_cad,
        lens_type_id, lens_coatings_json, prescription_id, configuration_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      cart.id,
      d.product_id ?? null,
      d.variant_id ?? null,
      d.item_type,
      d.quantity,
      framePrice,
      lensPrice,
      coatingsPrice,
      d.lens_type_id ?? null,
      JSON.stringify(selectedCoatings),
      d.prescription_id ?? null,
      JSON.stringify(d.configuration || {})
    );

    res.status(201).json(await hydrateCart(db, cart.id));
  })
);

router.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const quantity = Number(req.body?.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return res.status(400).json({ error: 'Quantity must be between 1 and 20.' });
    }
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    await db.run(
      "UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ? AND cart_id = ?",
      quantity,
      Number(req.params.id),
      cart.id
    );
    res.json(await hydrateCart(db, cart.id));
  })
);

router.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    await db.run('DELETE FROM cart_items WHERE id = ? AND cart_id = ?', Number(req.params.id), cart.id);
    res.json(await hydrateCart(db, cart.id));
  })
);

router.delete(
  '/',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    await db.run('DELETE FROM cart_items WHERE cart_id = ?', cart.id);
    res.json(await hydrateCart(db, cart.id));
  })
);

export default router;
