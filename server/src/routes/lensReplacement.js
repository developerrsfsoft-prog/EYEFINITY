import express from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { getDb } from '../db/database.js';
import { sanitizeText } from '../utils/security.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

const lensReplacementSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_email: z.string().email().max(180),
  customer_phone: z.string().max(40).optional().default(''),
  frame_brand: z.string().min(1, 'Frame brand is required').max(100),
  frame_model: z.string().max(100).optional().default(''),
  frame_material: z.enum(['acetate', 'metal', 'titanium', 'mixed', 'unsure']),
  frame_type: z.enum(['full_rim', 'semi_rimless', 'rimless']),
  frame_condition: z.enum(['excellent', 'good_minor_wear', 'aged_needs_inspection']),
  frame_notes: z.string().max(800).optional().default(''),
  lens_type_id: z.number().int().positive(),
  coating_codes: z.array(z.string()).optional().default([]),
  prescription_id: z.number().int().positive().nullable().optional(),
  acknowledged_inspection_policy: z.literal(true, {
    errorMap: () => ({
      message:
        'Please acknowledge that frame compatibility is confirmed only after Toronto lab inspection.',
    }),
  }),
});

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = lensReplacementSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid lens replacement request.',
      });
    }
    const d = parsed.data;
    const db = getDb();

    const lensType = await db.get(
      'SELECT id, name, starting_price_cad FROM lens_types WHERE id = ? AND is_active = 1',
      d.lens_type_id
    );
    if (!lensType) {
      return res.status(404).json({ error: 'Selected lens type was not found.' });
    }

    let coatingsTotal = 0;
    const coatings = [];
    if (d.coating_codes.length) {
      const placeholders = d.coating_codes.map(() => '?').join(',');
      const rows = await db.all(
        `SELECT code, name, price_cad FROM lens_coatings WHERE code IN (${placeholders}) AND is_active = 1`,
        ...d.coating_codes
      );
      for (const c of rows) {
        coatingsTotal += Number(c.price_cad || 0);
        coatings.push({ code: c.code, name: c.name, price_cad: Number(c.price_cad || 0) });
      }
    }

    const estimatedTotal = Number((Number(lensType.starting_price_cad) + coatingsTotal).toFixed(2));
    const requestNumber = `EF-LR-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;

    const info = await db.run(
      `INSERT INTO lens_replacement_requests (
        request_number, user_id, customer_name, customer_email, customer_phone,
        frame_brand, frame_model, frame_material, frame_type, frame_condition, frame_notes,
        lens_type_id, lens_type_name, lens_coatings_json, prescription_id,
        estimated_total_cad, compatibility_status, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_lab_inspection', 'submitted')`,
      requestNumber,
      req.user?.id || null,
      sanitizeText(d.customer_name, 120),
      d.customer_email.toLowerCase(),
      sanitizeText(d.customer_phone, 40),
      sanitizeText(d.frame_brand, 100),
      sanitizeText(d.frame_model, 100),
      d.frame_material,
      d.frame_type,
      d.frame_condition,
      sanitizeText(d.frame_notes, 800),
      lensType.id,
      lensType.name,
      JSON.stringify(coatings),
      d.prescription_id ?? null,
      estimatedTotal
    );

    const request = await db.get(
      'SELECT * FROM lens_replacement_requests WHERE id = ?',
      info.lastInsertRowid
    );

    res.status(201).json({
      request: {
        ...request,
        lens_coatings: JSON.parse(request.lens_coatings_json || '[]'),
      },
      compatibility_notice:
        'Your lens replacement request has been logged. Final structural compatibility cannot be guaranteed until our Toronto optical lab physically inspects your frame.',
    });
  })
);

router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rows = (
      await db.all(
        'SELECT * FROM lens_replacement_requests WHERE user_id = ? ORDER BY created_at DESC',
        req.user.id
      )
    ).map((r) => ({
      ...r,
      lens_coatings: JSON.parse(r.lens_coatings_json || '[]'),
    }));
    res.json({ requests: rows });
  })
);

export default router;
