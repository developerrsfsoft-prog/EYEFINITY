import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { getDb } from '../db/database.js';
import {
  prescriptionUpload,
  savePrivatePrescriptionFile,
} from '../middleware/uploads.js';
import { sanitizeText } from '../utils/security.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

const opticalNumber = (min, max, label) =>
  z
    .string()
    .optional()
    .default('')
    .refine(
      (val) => {
        if (!val || val === 'PL' || val === '0' || val === '0.00') return true;
        const n = Number(val);
        return !Number.isNaN(n) && n >= min && n <= max;
      },
      { message: `${label} must be between ${min} and ${max}.` }
    );

const manualRxSchema = z.object({
  patient_name: z.string().min(2, 'Patient name is required').max(120),
  od_sph: opticalNumber(-20, 12, 'Right Eye (OD) SPH').refine((v) => v !== '', {
    message: 'Right Eye (OD) SPH is required (enter 0.00 if plano).',
  }),
  od_cyl: opticalNumber(-8, 8, 'Right Eye (OD) CYL'),
  od_axis: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || (/^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 180), {
      message: 'Right Eye (OD) AXIS must be between 1 and 180.',
    }),
  od_add: opticalNumber(0.5, 4.0, 'Right Eye (OD) ADD'),
  os_sph: opticalNumber(-20, 12, 'Left Eye (OS) SPH').refine((v) => v !== '', {
    message: 'Left Eye (OS) SPH is required (enter 0.00 if plano).',
  }),
  os_cyl: opticalNumber(-8, 8, 'Left Eye (OS) CYL'),
  os_axis: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || (/^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 180), {
      message: 'Left Eye (OS) AXIS must be between 1 and 180.',
    }),
  os_add: opticalNumber(0.5, 4.0, 'Left Eye (OS) ADD'),
  pd_single: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 48 && Number(v) <= 80), {
      message: 'Pupillary Distance (PD) must be between 48mm and 80mm.',
    }),
  pd_right: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 24 && Number(v) <= 42), {
      message: 'Right PD must be between 24mm and 42mm.',
    }),
  pd_left: z
    .string()
    .optional()
    .default('')
    .refine((v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 24 && Number(v) <= 42), {
      message: 'Left PD must be between 24mm and 42mm.',
    }),
  prescription_date: z.string().min(4, 'Prescription date is required').max(30),
  notes: z.string().max(600).optional().default(''),
});

router.post(
  '/upload',
  prescriptionUpload.single('file'),
  asyncHandler(async (req, res) => {
    try {
      const saved = savePrivatePrescriptionFile(req.file);
      const db = getDb();
      const methodRaw = String(req.body?.submission_method || 'upload');
      const submissionMethod = methodRaw === 'manual' ? 'manual' : 'upload';
      const patientName = sanitizeText(req.body?.patient_name || '', 120);
      const pdSingle = sanitizeText(req.body?.pd_single || '', 20);
      const pdRight = sanitizeText(req.body?.pd_right || '', 20);
      const pdLeft = sanitizeText(req.body?.pd_left || '', 20);
      const rxDate = sanitizeText(req.body?.prescription_date || '', 30);
      const notes = sanitizeText(req.body?.notes || '', 600);
      const odSph = sanitizeText(req.body?.od_sph || '', 20);
      const odCyl = sanitizeText(req.body?.od_cyl || '', 20);
      const odAxis = sanitizeText(req.body?.od_axis || '', 10);
      const odAdd = sanitizeText(req.body?.od_add || '', 20);
      const osSph = sanitizeText(req.body?.os_sph || '', 20);
      const osCyl = sanitizeText(req.body?.os_cyl || '', 20);
      const osAxis = sanitizeText(req.body?.os_axis || '', 10);
      const osAdd = sanitizeText(req.body?.os_add || '', 20);

      if (submissionMethod === 'manual') {
        const parsed = manualRxSchema.safeParse({
          patient_name: patientName,
          od_sph: odSph,
          od_cyl: odCyl,
          od_axis: odAxis,
          od_add: odAdd,
          os_sph: osSph,
          os_cyl: osCyl,
          os_axis: osAxis,
          os_add: osAdd,
          pd_single: pdSingle,
          pd_right: pdRight,
          pd_left: pdLeft,
          prescription_date: rxDate || new Date().toISOString().slice(0, 10),
          notes,
        });
        if (!parsed.success) {
          return res.status(400).json({
            error: parsed.error.issues[0]?.message || 'Invalid prescription measurements.',
          });
        }
        if (odCyl && Number(odCyl) !== 0 && !odAxis) {
          return res.status(400).json({ error: 'Right Eye (OD) AXIS is required when CYL is provided.' });
        }
        if (osCyl && Number(osCyl) !== 0 && !osAxis) {
          return res.status(400).json({ error: 'Left Eye (OS) AXIS is required when CYL is provided.' });
        }
      }

      const info = await db.run(
        `INSERT INTO prescriptions (
          user_id, session_token, submission_method, status, patient_name,
          od_sph, od_cyl, od_axis, od_add,
          os_sph, os_cyl, os_axis, os_add,
          pd_single, pd_right, pd_left, prescription_date, notes,
          stored_filename, original_filename, mime_type, file_size_bytes, file_data_base64
        ) VALUES (?, ?, ?, 'pending_review', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        req.user?.id || null,
        req.sessionToken || '',
        submissionMethod,
        patientName,
        odSph,
        odCyl,
        odAxis,
        odAdd,
        osSph,
        osCyl,
        osAxis,
        osAdd,
        pdSingle,
        pdRight,
        pdLeft,
        rxDate,
        notes,
        saved.storedFilename,
        saved.originalFilename,
        saved.mimeType,
        saved.fileSizeBytes,
        saved.fileDataBase64
      );

      const prescription = await db.get(
        `SELECT id, submission_method, status, patient_name,
                od_sph, od_cyl, od_axis, od_add,
                os_sph, os_cyl, os_axis, os_add,
                pd_single, pd_right, pd_left, prescription_date,
                original_filename, mime_type, file_size_bytes, created_at
         FROM prescriptions WHERE id = ?`,
        info.lastInsertRowid
      );

      res.status(201).json({ prescription });
    } catch (err) {
      res.status(400).json({ error: err.message || 'Prescription upload failed.' });
    }
  })
);

router.post(
  '/manual',
  asyncHandler(async (req, res) => {
    const parsed = manualRxSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid prescription measurements.',
      });
    }
    const d = parsed.data;
    if (!d.pd_single && (!d.pd_right || !d.pd_left)) {
      return res.status(400).json({
        error:
          'Please enter either a single Pupillary Distance (PD) or both Right & Left PD values.',
      });
    }
    if (d.od_cyl && Number(d.od_cyl) !== 0 && !d.od_axis) {
      return res.status(400).json({ error: 'Right Eye (OD) AXIS is required when CYL is provided.' });
    }
    if (d.os_cyl && Number(d.os_cyl) !== 0 && !d.os_axis) {
      return res.status(400).json({ error: 'Left Eye (OS) AXIS is required when CYL is provided.' });
    }

    const db = getDb();
    const info = await db.run(
      `INSERT INTO prescriptions (
        user_id, session_token, submission_method, status, patient_name,
        od_sph, od_cyl, od_axis, od_add,
        os_sph, os_cyl, os_axis, os_add,
        pd_single, pd_right, pd_left, prescription_date, notes
      ) VALUES (?, ?, 'manual', 'pending_review', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      req.user?.id || null,
      req.sessionToken || '',
      sanitizeText(d.patient_name, 120),
      d.od_sph,
      d.od_cyl,
      d.od_axis,
      d.od_add,
      d.os_sph,
      d.os_cyl,
      d.os_axis,
      d.os_add,
      d.pd_single,
      d.pd_right,
      d.pd_left,
      sanitizeText(d.prescription_date, 30),
      sanitizeText(d.notes, 600)
    );

    const prescription = await db.get('SELECT * FROM prescriptions WHERE id = ?', info.lastInsertRowid);
    delete prescription.stored_filename;
    delete prescription.file_data_base64;
    res.status(201).json({ prescription });
  })
);

router.post(
  '/submit-later',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const policy = await db.get(
      "SELECT setting_value FROM website_settings WHERE setting_key = 'submit_prescription_later_enabled'"
    );
    if (policy && policy.setting_value === 'false') {
      return res.status(403).json({
        error: 'Submitting a prescription after checkout is currently disabled by store policy.',
      });
    }

    const notes = sanitizeText(
      req.body?.notes || 'Customer opted to submit prescription after order confirmation.',
      600
    );
    const info = await db.run(
      `INSERT INTO prescriptions (user_id, session_token, submission_method, status, notes)
       VALUES (?, ?, 'submit_later', 'pending_upload', ?)`,
      req.user?.id || null,
      req.sessionToken || '',
      notes
    );

    const prescription = await db.get(
      'SELECT id, submission_method, status, notes, created_at FROM prescriptions WHERE id = ?',
      info.lastInsertRowid
    );

    res.status(201).json({ prescription });
  })
);

router.get(
  '/mine',
  asyncHandler(async (req, res) => {
    const db = getDb();
    let rows = [];
    if (req.user) {
      rows = await db.all(
        `SELECT id, submission_method, status, patient_name, od_sph, od_cyl, od_axis, od_add,
                os_sph, os_cyl, os_axis, os_add, pd_single, pd_right, pd_left, prescription_date,
                original_filename, mime_type, file_size_bytes, review_notes, created_at
         FROM prescriptions
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        req.user.id
      );
    } else if (req.sessionToken) {
      rows = await db.all(
        `SELECT id, submission_method, status, patient_name, od_sph, od_cyl, od_axis, od_add,
                os_sph, os_cyl, os_axis, os_add, pd_single, pd_right, pd_left, prescription_date,
                original_filename, mime_type, file_size_bytes, created_at
         FROM prescriptions
         WHERE session_token = ?
         ORDER BY created_at DESC`,
        req.sessionToken
      );
    }
    res.json({ prescriptions: rows });
  })
);

// Secure authorized prescription file download (NEVER publicly accessible)
router.get(
  '/:id/file',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const rx = await db.get('SELECT * FROM prescriptions WHERE id = ?', Number(req.params.id));
    if (!rx || (!rx.stored_filename && !rx.file_data_base64)) {
      return res.status(404).json({ error: 'Prescription document not found.' });
    }

    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'super_admin');
    const isOwner =
      (req.user && rx.user_id && rx.user_id === req.user.id) ||
      (!rx.user_id && rx.session_token && rx.session_token === req.sessionToken);

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ error: 'Unauthorized access to private prescription document.' });
    }

    const safeName = path.basename(rx.stored_filename || `prescription_${rx.id}`);
    res.setHeader('Content-Type', rx.mime_type || 'application/octet-stream');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${rx.original_filename || safeName}"`
    );
    res.setHeader('Cache-Control', 'no-store, private');

    if (rx.file_data_base64) {
      return res.send(Buffer.from(rx.file_data_base64, 'base64'));
    }

    const fullPath = path.join(config.privatePrescriptionsDir, safeName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Prescription file missing from private vault.' });
    }
    fs.createReadStream(fullPath).pipe(res);
  })
);

export default router;
