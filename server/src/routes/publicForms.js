import express from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { sanitizeText } from '../utils/security.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendContactAdminAlert } from '../utils/mailer.js';

const router = express.Router();

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const db = getDb();
    const rows = await db.all(
      "SELECT setting_key, setting_value, value_type FROM website_settings WHERE is_public = 1 AND setting_key NOT LIKE 'smtp_%'"
    );
    const settings = {};
    for (const r of rows) {
      if (r.value_type === 'boolean') settings[r.setting_key] = r.setting_value === 'true';
      else if (r.value_type === 'number') settings[r.setting_key] = Number(r.setting_value);
      else settings[r.setting_key] = r.setting_value;
    }
    res.set('Cache-Control', 'public, max-age=5, s-maxage=10, stale-while-revalidate=20');
    res.set('CDN-Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
    res.set('Vercel-CDN-Cache-Control', 'public, s-maxage=10, stale-while-revalidate=20');
    res.json({ settings });
  })
);

router.post(
  '/newsletter',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      email: z.string().email('Please enter a valid email address.').max(180),
      source: z.string().max(40).optional().default('homepage'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid email.' });
    }
    const db = getDb();
    const email = parsed.data.email.toLowerCase();
    const existing = await db.get(
      'SELECT id FROM newsletter_subscribers WHERE email = ?',
      email
    );
    if (existing) {
      return res.json({
        subscribed: true,
        message: 'You are already subscribed to EYEFINITY Atelier Dispatches.',
      });
    }
    await db.run(
      'INSERT INTO newsletter_subscribers (email, source) VALUES (?, ?)',
      email,
      sanitizeText(parsed.data.source, 40)
    );
    res.status(201).json({
      subscribed: true,
      message: 'Welcome to EYEFINITY Atelier Dispatches.',
    });
  })
);

router.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      full_name: z.string().min(2, 'Your name is required').max(120),
      email: z.string().email('Valid email is required').max(180),
      phone: z.string().max(40).optional().default(''),
      subject: z.string().min(3, 'Please enter a subject').max(160),
      message: z
        .string()
        .min(10, 'Please include at least 10 characters in your message')
        .max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid contact inquiry.' });
    }
    const d = parsed.data;
    const db = getDb();
    const info = await db.run(
      'INSERT INTO contact_messages (full_name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)',
      sanitizeText(d.full_name, 120),
      d.email.toLowerCase(),
      sanitizeText(d.phone, 40),
      sanitizeText(d.subject, 160),
      sanitizeText(d.message, 2000)
    );
    sendContactAdminAlert(db, {
      full_name: sanitizeText(d.full_name, 120),
      email: d.email.toLowerCase(),
      phone: sanitizeText(d.phone, 40),
      subject: sanitizeText(d.subject, 160),
      message: sanitizeText(d.message, 2000),
    }).catch(() => {});

    res.status(201).json({
      id: Number(info.lastInsertRowid),
      message: 'Thank you for contacting EYEFINITY. Our Canadian optical team will respond shortly.',
    });
  })
);

export default router;
