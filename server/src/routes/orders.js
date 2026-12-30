import express from 'express';
import { z } from 'zod';
import { getDb, withTransaction } from '../db/database.js';
import { getOrCreateCart, hydrateCart } from './cart.js';
import { createStripeCheckoutSession, getPaymentCapabilities } from './payments.js';
import { requireAuth } from '../middleware/auth.js';
import { generateOrderNumber, sanitizeText } from '../utils/security.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendOrderConfirmationEmails } from '../utils/mailer.js';

const router = express.Router();

const checkoutSchema = z.object({
  customer_name: z.string().min(2, 'Full name is required').max(120),
  customer_email: z.string().email('Valid email is required').max(180),
  customer_phone: z.string().max(40).optional().default(''),
  payment_method: z.enum(['cod', 'online']).default('cod'),
  shipping_address: z.object({
    line1: z.string().min(3, 'Street address is required').max(180),
    line2: z.string().max(180).optional().default(''),
    city: z.string().min(2, 'City is required').max(100),
    province: z.string().min(2, 'Province/Territory is required').max(60),
    postal_code: z.string().min(3, 'Postal code is required').max(20),
    country: z.string().max(60).optional().default('Canada'),
  }),
  customer_notes: z.string().max(800).optional().default(''),
  save_address: z.boolean().optional().default(false),
});

export async function hydrateOrderById(db, orderId) {
  const order = await db.get('SELECT * FROM orders WHERE id = ?', orderId);
  if (!order) return null;
  const rows = await db.all(
    `SELECT oi.*, rx.submission_method AS rx_method, rx.status AS rx_status,
            rx.patient_name AS rx_patient_name, rx.original_filename AS rx_filename,
            rx.od_sph, rx.od_cyl, rx.od_axis, rx.od_add,
            rx.os_sph, rx.os_cyl, rx.os_axis, rx.os_add,
            rx.pd_single, rx.pd_right, rx.pd_left, rx.prescription_date
     FROM order_items oi
     LEFT JOIN prescriptions rx ON rx.id = oi.prescription_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`,
    orderId
  );

  const items = rows.map((item) => ({
    ...item,
    lens_coatings: JSON.parse(item.lens_coatings_json || '[]'),
    configuration: JSON.parse(item.configuration_json || '{}'),
  }));

  return {
    ...order,
    shipping_address: JSON.parse(order.shipping_address_json || '{}'),
    items,
  };
}

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please complete all required checkout fields.',
      });
    }
    const d = parsed.data;
    const db = getDb();
    const cart = await getOrCreateCart(db, req);
    const hydrated = await hydrateCart(db, cart.id);

    if (!hydrated.items.length) {
      return res.status(400).json({ error: 'Your shopping bag is empty.' });
    }

    const caps = await getPaymentCapabilities(db);
    if (d.payment_method === 'cod' && !caps.cod_enabled) {
      return res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
    }
    if (d.payment_method === 'online' && !caps.online_payment_enabled) {
      return res.status(400).json({ error: 'Online Payment is currently disabled.' });
    }

    const codFee = d.payment_method === 'cod' ? Number(caps.cod_fee_cad || 0) : 0;
    const finalTotal = Number((hydrated.total_cad + codFee).toFixed(2));

    const rxItems = hydrated.items.filter((i) => i.prescription_id);
    let rxStatus = 'not_required';
    if (rxItems.length > 0) {
      const anyPendingUpload = rxItems.some((i) => i.rx_status === 'pending_upload');
      rxStatus = anyPendingUpload ? 'awaiting_upload' : 'submitted_for_verification';
    }

    const isCod = d.payment_method === 'cod';
    const orderStatus =
      rxStatus === 'awaiting_upload'
        ? 'awaiting_prescription'
        : isCod
        ? 'in_optical_lab'
        : 'received_pending_payment';

    const paymentStatus = isCod
      ? 'unpaid'
      : caps.live_gateway_ready
      ? 'unpaid'
      : 'pending_gateway_configuration';
    const paymentProvider = isCod ? 'cash_on_delivery' : caps.payment_gateway_provider;
    const orderNumber = generateOrderNumber();

    const createdOrder = await withTransaction(async (tx) => {
      const orderInfo = await tx.run(
        `INSERT INTO orders (
          order_number, user_id, customer_email, customer_name, customer_phone,
          shipping_address_json, subtotal_cad, discount_cad, discount_label, shipping_cad, tax_cad, cod_fee_cad, total_cad,
          currency, order_status, payment_method, payment_status, payment_provider, prescription_status,
          customer_notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAD', ?, ?, ?, ?, ?, ?)`,
        orderNumber,
        req.user?.id || null,
        d.customer_email.toLowerCase(),
        sanitizeText(d.customer_name, 120),
        sanitizeText(d.customer_phone, 40),
        JSON.stringify(d.shipping_address),
        hydrated.subtotal_cad,
        Number(hydrated.discount_cad || 0),
        hydrated.discount_label || '',
        hydrated.shipping_cad,
        hydrated.tax_cad,
        codFee,
        finalTotal,
        orderStatus,
        d.payment_method,
        paymentStatus,
        paymentProvider,
        rxStatus,
        sanitizeText(d.customer_notes, 800)
      );

      const orderId = Number(orderInfo.lastInsertRowid);

      for (const item of hydrated.items) {
        const title =
          item.product_name ||
          (item.item_type === 'lens_replacement'
            ? `Lens Replacement (${item.configuration?.existing_frame_brand || 'Existing Frame'})`
            : 'Custom Optical Order');
        await tx.run(
          `INSERT INTO order_items (
            order_id, product_id, variant_id, item_type, title, variant_name,
            measurement_code, quantity, unit_frame_price_cad, unit_lens_price_cad,
            unit_coatings_price_cad, line_total_cad, lens_type_name,
            lens_coatings_json, prescription_id, configuration_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          orderId,
          item.product_id ?? null,
          item.variant_id ?? null,
          item.item_type,
          title,
          item.variant_name || '',
          item.measurement_code || '',
          item.quantity,
          item.unit_frame_price_cad,
          item.unit_lens_price_cad,
          item.unit_coatings_price_cad,
          item.line_total_cad,
          item.lens_type_name || '',
          JSON.stringify(item.lens_coatings || []),
          item.prescription_id ?? null,
          JSON.stringify(item.configuration || {})
        );
        if (item.product_id) {
          try {
            await tx.run(
              `UPDATE products
               SET stock_quantity = CASE WHEN (stock_quantity - ?) < 0 THEN 0 ELSE (stock_quantity - ?) END,
                   sold_count = sold_count + ?,
                   stock_status = CASE
                     WHEN (stock_quantity - ?) <= 0 THEN 'out_of_stock'
                     WHEN (stock_quantity - ?) <= low_stock_threshold THEN 'low_stock'
                     ELSE 'in_stock'
                   END,
                   updated_at = datetime('now')
               WHERE id = ?`,
              item.quantity,
              item.quantity,
              item.quantity,
              item.quantity,
              item.quantity,
              item.product_id
            );
          } catch {
            // Safely tolerate if older schema hasn't run migration 005 yet
          }
        }
        if (req.user && item.prescription_id) {
          await tx.run(
            'UPDATE prescriptions SET user_id = COALESCE(user_id, ?) WHERE id = ?',
            req.user.id,
            item.prescription_id
          );
        }
      }

      if (req.user && d.save_address) {
        await tx.run(
          `INSERT INTO addresses (user_id, label, recipient_name, line1, line2, city, province, postal_code, country, phone)
           VALUES (?, 'Shipping', ?, ?, ?, ?, ?, ?, ?, ?)`,
          req.user.id,
          sanitizeText(d.customer_name, 120),
          sanitizeText(d.shipping_address.line1, 180),
          sanitizeText(d.shipping_address.line2, 180),
          sanitizeText(d.shipping_address.city, 100),
          sanitizeText(d.shipping_address.province, 60),
          sanitizeText(d.shipping_address.postal_code, 20),
          sanitizeText(d.shipping_address.country, 60),
          sanitizeText(d.customer_phone, 40)
        );
      }

      await tx.run('DELETE FROM cart_items WHERE cart_id = ?', cart.id);

      return hydrateOrderById(tx, orderId);
    });

    let checkoutRedirectUrl = null;
    if (!isCod && caps.live_gateway_ready) {
      try {
        const session = await createStripeCheckoutSession(createdOrder);
        if (session) {
          checkoutRedirectUrl = session.checkoutUrl;
          await db.run(
            "UPDATE orders SET payment_reference = ?, updated_at = datetime('now') WHERE id = ?",
            session.sessionId,
            createdOrder.id
          );
        }
      } catch (err) {
        return res.status(502).json({
          error: `Order ${createdOrder.order_number} was saved, but online payment session could not start: ${err.message}`,
          order: createdOrder,
        });
      }
    }

    // Fire automated order confirmation & admin alert emails when SMTP is enabled (non-blocking)
    sendOrderConfirmationEmails(db, createdOrder).catch(() => {});

    res.status(201).json({
      order: createdOrder,
      checkout_redirect_url: checkoutRedirectUrl,
      payment_notice: isCod
        ? 'Cash on Delivery (COD) confirmed! Pay the courier upon delivery of your EYEFINITY order.'
        : checkoutRedirectUrl
        ? 'Redirecting to secure Stripe Checkout to complete your online payment.'
        : 'Online Payment order recorded. Live card capture awaits client merchant credentials (STRIPE_SECRET_KEY) in environment settings — no payment was charged or simulated.',
    });
  })
);

router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = await db.all(
      'SELECT id FROM orders WHERE user_id = ? ORDER BY created_at DESC',
      req.user.id
    );
    const orders = await Promise.all(rows.map((r) => hydrateOrderById(db, r.id)));
    res.json({ orders });
  })
);

router.get(
  '/:orderNumber',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const row = await db.get(
      'SELECT id, user_id, customer_email FROM orders WHERE order_number = ?',
      req.params.orderNumber
    );
    if (!row) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'super_admin');
    const isOwner = req.user && row.user_id && row.user_id === req.user.id;
    const emailQuery = String(req.query.email || '').toLowerCase();
    if (!isAdmin && !isOwner && emailQuery !== row.customer_email.toLowerCase()) {
      return res
        .status(403)
        .json({ error: 'Please sign in or verify your order email to view order details.' });
    }
    res.json({ order: await hydrateOrderById(db, row.id) });
  })
);

export default router;
