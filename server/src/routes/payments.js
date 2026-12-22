import crypto from 'node:crypto';
import express from 'express';
import { config } from '../config.js';
import { getDb } from '../db/database.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

export async function getPaymentCapabilities(db) {
  const rows = await db.all(
    `SELECT setting_key, setting_value FROM website_settings
     WHERE setting_key IN ('cod_enabled', 'cod_fee_cad', 'online_payment_enabled', 'payment_gateway_enabled', 'payment_gateway_provider')`
  );
  const s = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
  const hasStripeKeys = Boolean(
    process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_')
  );
  const liveGatewayReady =
    hasStripeKeys && (s.payment_gateway_enabled === 'true' || config.paymentGatewayEnabled);

  return {
    cod_enabled: s.cod_enabled !== 'false',
    cod_fee_cad: Number(s.cod_fee_cad || 0),
    online_payment_enabled: s.online_payment_enabled !== 'false',
    payment_gateway_provider: hasStripeKeys
      ? 'stripe'
      : s.payment_gateway_provider || 'pending_client_configuration',
    live_gateway_ready: liveGatewayReady,
  };
}

export async function createStripeCheckoutSession(order) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey || !secretKey.startsWith('sk_')) {
    return null;
  }

  const baseUrl = config.publicSiteUrl.replace(/\/$/, '');
  const params = new URLSearchParams();
  params.append('mode', 'payment');
  params.append('customer_email', order.customer_email);
  params.append('client_reference_id', order.order_number);
  params.append(
    'success_url',
    `${baseUrl}/order-confirmation/${order.order_number}?email=${encodeURIComponent(
      order.customer_email
    )}&payment=submitted`
  );
  params.append('cancel_url', `${baseUrl}/checkout?cancelled=1`);
  params.append('metadata[order_number]', order.order_number);

  order.items.forEach((item, idx) => {
    const unitCents = Math.round(
      (Number(item.line_total_cad) / Math.max(1, item.quantity)) * 100
    );
    params.append(`line_items[${idx}][quantity]`, String(item.quantity));
    params.append(`line_items[${idx}][price_data][currency]`, 'cad');
    params.append(`line_items[${idx}][price_data][unit_amount]`, String(unitCents));
    params.append(
      `line_items[${idx}][price_data][product_data][name]`,
      `${item.title}${item.lens_type_name ? ` (${item.lens_type_name})` : ''}`
    );
  });

  const extraFeesCents = Math.round(
    (Number(order.shipping_cad || 0) + Number(order.tax_cad || 0)) * 100
  );
  if (extraFeesCents > 0) {
    const idx = order.items.length;
    params.append(`line_items[${idx}][quantity]`, '1');
    params.append(`line_items[${idx}][price_data][currency]`, 'cad');
    params.append(`line_items[${idx}][price_data][unit_amount]`, String(extraFeesCents));
    params.append(
      `line_items[${idx}][price_data][product_data][name]`,
      'Canadian Shipping & Estimated HST/GST'
    );
  }

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || 'Stripe Checkout session creation failed.');
  }
  return { sessionId: data.id, checkoutUrl: data.url };
}

router.get(
  '/methods',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    res.json(await getPaymentCapabilities(db));
  })
);

router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({
        error:
          'Stripe webhook secret is not configured. Supply STRIPE_WEBHOOK_SECRET in environment variables to enable live webhooks.',
      });
    }

    const sigHeader = req.headers['stripe-signature'] || '';
    const parts = Object.fromEntries(
      String(sigHeader)
        .split(',')
        .map((kv) => kv.split('='))
        .filter((p) => p.length === 2)
    );
    if (!parts.t || !parts.v1) {
      return res.status(400).json({ error: 'Invalid Stripe signature header.' });
    }

    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(`${parts.t}.${rawBody}`)
      .digest('hex');

    const sigBuf = Buffer.from(parts.v1, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(400).json({ error: 'Webhook signature verification failed.' });
    }

    const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (event?.type === 'checkout.session.completed') {
      const orderNumber = event.data?.object?.client_reference_id;
      const sessionId = event.data?.object?.id || '';
      if (orderNumber) {
        const db = getDb();
        await db.run(
          `UPDATE orders
           SET payment_status = 'paid',
               payment_reference = ?,
               order_status = CASE WHEN order_status = 'received_pending_payment' THEN 'in_optical_lab' ELSE order_status END,
               updated_at = datetime('now')
           WHERE order_number = ?`,
          sessionId,
          orderNumber
        );
      }
    }

    res.json({ received: true });
  })
);

export default router;
