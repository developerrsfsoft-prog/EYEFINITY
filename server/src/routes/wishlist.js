import express from 'express';
import { getDb } from '../db/database.js';
import { hydrateProducts } from './catalog.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

async function getOrCreateWishlist(db, req) {
  if (req.user) {
    let wl = await db.get('SELECT * FROM wishlists WHERE user_id = ?', req.user.id);
    if (!wl) {
      const info = await db.run('INSERT INTO wishlists (user_id) VALUES (?)', req.user.id);
      wl = await db.get('SELECT * FROM wishlists WHERE id = ?', info.lastInsertRowid);
    }
    return wl;
  }
  let wl = await db.get('SELECT * FROM wishlists WHERE session_token = ?', req.sessionToken);
  if (!wl) {
    const info = await db.run('INSERT INTO wishlists (session_token) VALUES (?)', req.sessionToken);
    wl = await db.get('SELECT * FROM wishlists WHERE id = ?', info.lastInsertRowid);
  }
  return wl;
}

async function getWishlistPayload(db, wishlistId) {
  const rows = await db.all(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            fs.name AS shape_name, fs.slug AS shape_slug
     FROM wishlist_items wi
     JOIN products p ON p.id = wi.product_id AND p.is_visible = 1
     JOIN categories c ON c.id = p.category_id
     LEFT JOIN frame_shapes fs ON fs.id = p.frame_shape_id
     WHERE wi.wishlist_id = ?
     ORDER BY wi.created_at DESC`,
    wishlistId
  );

  const items = await hydrateProducts(db, rows);
  return { items, productIds: items.map((i) => i.id) };
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const wl = await getOrCreateWishlist(db, req);
    res.json(await getWishlistPayload(db, wl.id));
  })
);

router.post(
  '/toggle',
  asyncHandler(async (req, res) => {
    const productId = Number(req.body?.product_id);
    if (!productId) {
      return res.status(400).json({ error: 'Valid product_id is required.' });
    }
    const db = getDb();
    const product = await db.get('SELECT id FROM products WHERE id = ?', productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    const wl = await getOrCreateWishlist(db, req);
    const existing = await db.get(
      'SELECT id FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?',
      wl.id,
      productId
    );

    let action = 'added';
    if (existing) {
      await db.run('DELETE FROM wishlist_items WHERE id = ?', existing.id);
      action = 'removed';
    } else {
      await db.run(
        'INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (?, ?)',
        wl.id,
        productId
      );
    }

    res.json({ action, ...(await getWishlistPayload(db, wl.id)) });
  })
);

router.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const wl = await getOrCreateWishlist(db, req);
    await db.run(
      'DELETE FROM wishlist_items WHERE wishlist_id = ? AND product_id = ?',
      wl.id,
      Number(req.params.productId)
    );
    res.json(await getWishlistPayload(db, wl.id));
  })
);

export default router;
