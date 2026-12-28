import express from 'express';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import {
  generateSecureToken,
  hashPassword,
  sanitizeText,
  signToken,
  verifyPassword,
} from '../utils/security.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
} from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';

const router = express.Router();

const registerSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  first_name: z.string().min(1).max(80),
  last_name: z.string().min(1).max(80),
  phone: z.string().max(40).optional().default(''),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

async function hydrateUserProfile(db, userId) {
  const user = await db.get(
    'SELECT id, email, role, is_active, created_at FROM users WHERE id = ?',
    userId
  );
  if (!user) return null;

  if (user.role === 'admin' || user.role === 'super_admin') {
    const admin = await db.get(
      'SELECT id, full_name, title, last_login_at FROM admin_users WHERE user_id = ?',
      userId
    );
    return { ...user, admin };
  }
  const customer = await db.get(
    'SELECT id, first_name, last_name, phone, preferred_pd, marketing_opt_in FROM customers WHERE user_id = ?',
    userId
  );
  return { ...user, customer };
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    }
    const { email, password, first_name, last_name, phone } = parsed.data;
    const db = getDb();

    const existing = await db.get('SELECT id FROM users WHERE email = ?', email.toLowerCase());
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const info = await db.run(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      email.toLowerCase(),
      hashPassword(password),
      'customer'
    );
    const userId = Number(info.lastInsertRowid);

    await db.run(
      'INSERT INTO customers (user_id, first_name, last_name, phone) VALUES (?, ?, ?, ?)',
      userId,
      sanitizeText(first_name, 80),
      sanitizeText(last_name, 80),
      sanitizeText(phone, 40)
    );

    if (req.sessionToken) {
      await db.run(
        'UPDATE carts SET user_id = ? WHERE session_token = ? AND user_id IS NULL',
        userId,
        req.sessionToken
      );
    }

    const token = signToken({ userId, role: 'customer' });
    setAuthCookie(res, token);

    res.status(201).json({
      user: await hydrateUserProfile(db, userId),
      token,
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid email and password are required.' });
    }
    const { email, password } = parsed.data;
    const db = getDb();

    const user = await db.get(
      'SELECT id, email, password_hash, role, is_active FROM users WHERE email = ?',
      email.toLowerCase()
    );

    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.role === 'admin' || user.role === 'super_admin') {
      await db.run(
        "UPDATE admin_users SET last_login_at = datetime('now') WHERE user_id = ?",
        user.id
      );
    } else if (req.sessionToken) {
      const guestCart = await db.get(
        'SELECT id FROM carts WHERE session_token = ? AND user_id IS NULL',
        req.sessionToken
      );
      const userCart = await db.get('SELECT id FROM carts WHERE user_id = ?', user.id);
      if (guestCart && !userCart) {
        await db.run('UPDATE carts SET user_id = ? WHERE id = ?', user.id, guestCart.id);
      } else if (guestCart && userCart && guestCart.id !== userCart.id) {
        await db.run('UPDATE cart_items SET cart_id = ? WHERE cart_id = ?', userCart.id, guestCart.id);
        await db.run('DELETE FROM carts WHERE id = ?', guestCart.id);
      }
    }

    const token = signToken({ userId: user.id, role: user.role });
    setAuthCookie(res, token);

    res.json({
      user: await hydrateUserProfile(db, user.id),
      token,
    });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully.' });
});

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    if (!req.user) {
      return res.json({ user: null, csrfToken: req.csrfToken });
    }
    const db = getDb();
    res.json({ user: await hydrateUserProfile(db, req.user.id), csrfToken: req.csrfToken });
  })
);

router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      first_name: z.string().min(1).max(80),
      last_name: z.string().min(1).max(80),
      phone: z.string().max(40).optional().default(''),
      preferred_pd: z.string().max(20).optional().default(''),
      marketing_opt_in: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
    }
    const db = getDb();
    const d = parsed.data;
    await db.run(
      `UPDATE customers
       SET first_name = ?, last_name = ?, phone = ?, preferred_pd = ?,
           marketing_opt_in = COALESCE(?, marketing_opt_in), updated_at = datetime('now')
       WHERE user_id = ?`,
      sanitizeText(d.first_name, 80),
      sanitizeText(d.last_name, 80),
      sanitizeText(d.phone, 40),
      sanitizeText(d.preferred_pd, 20),
      d.marketing_opt_in === undefined ? null : d.marketing_opt_in ? 1 : 0,
      req.user.id
    );
    res.json({ user: await hydrateUserProfile(db, req.user.id) });
  })
);

router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const schema = z.object({ email: z.string().email() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const db = getDb();
    const user = await db.get(
      'SELECT id, email FROM users WHERE email = ?',
      parsed.data.email.toLowerCase()
    );

    let devResetToken = null;
    if (user) {
      const token = generateSecureToken(24);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      await db.run(
        'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
        user.id,
        token,
        expiresAt
      );
      const originUrl = req.get('origin') || `${req.protocol}://${req.get('host')}`;
      await sendPasswordResetEmail(db, user.email, token, originUrl).catch(() => {});
      if (process.env.NODE_ENV !== 'production') {
        devResetToken = token;
      }
    }

    res.json({
      message:
        'If an account exists for that email address, password reset instructions have been prepared.',
      ...(devResetToken
        ? {
            dev_notice:
              'SMTP email delivery is pending client configuration. Use this development reset token to test password reset.',
            dev_reset_token: devResetToken,
          }
        : {}),
    });
  })
);

router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const schema = z.object({
      token: z.string().min(16),
      new_password: z.string().min(8).max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: parsed.error.issues[0]?.message || 'Invalid reset request.' });
    }
    const db = getDb();
    const row = await db.get(
      'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token = ?',
      parsed.data.token
    );

    if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Reset token is invalid or has expired.' });
    }

    await db.run(
      "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
      hashPassword(parsed.data.new_password),
      row.user_id
    );
    await db.run(
      "UPDATE password_reset_tokens SET used_at = datetime('now') WHERE id = ?",
      row.id
    );

    res.json({ message: 'Your password has been updated. You may now sign in.' });
  })
);

// Saved Customer Addresses CRUD
router.get(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const addresses = await db.all(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      req.user.id
    );
    res.json({ addresses });
  })
);

const addressSchema = z.object({
  label: z.string().max(40).optional().default('Home'),
  recipient_name: z.string().min(2).max(120),
  line1: z.string().min(3).max(180),
  line2: z.string().max(180).optional().default(''),
  city: z.string().min(2).max(100),
  province: z.string().min(2).max(60),
  postal_code: z.string().min(3).max(20),
  country: z.string().max(60).optional().default('Canada'),
  phone: z.string().max(40).optional().default(''),
  is_default: z.boolean().optional().default(false),
});

router.post(
  '/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid address.' });
    }
    const db = getDb();
    const d = parsed.data;
    if (d.is_default) {
      await db.run('UPDATE addresses SET is_default = 0 WHERE user_id = ?', req.user.id);
    }
    const info = await db.run(
      `INSERT INTO addresses (user_id, label, recipient_name, line1, line2, city, province, postal_code, country, phone, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      req.user.id,
      sanitizeText(d.label, 40),
      sanitizeText(d.recipient_name, 120),
      sanitizeText(d.line1, 180),
      sanitizeText(d.line2, 180),
      sanitizeText(d.city, 100),
      sanitizeText(d.province, 60),
      sanitizeText(d.postal_code, 20),
      sanitizeText(d.country, 60),
      sanitizeText(d.phone, 40),
      d.is_default ? 1 : 0
    );
    const address = await db.get('SELECT * FROM addresses WHERE id = ?', info.lastInsertRowid);
    res.status(201).json({ address });
  })
);

router.delete(
  '/addresses/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.run('DELETE FROM addresses WHERE id = ? AND user_id = ?', Number(req.params.id), req.user.id);
    res.json({ deleted: true });
  })
);

export default router;
