import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config.js';
import { getDb } from '../db/database.js';
import { detectFileMagicType, generateSecureToken } from '../utils/security.js';

const memoryStorage = multer.memoryStorage();

export const prescriptionUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

export const productImageUpload = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

export function savePrivatePrescriptionFile(file) {
  if (!file || !file.buffer) {
    throw new Error('No prescription file uploaded.');
  }
  const detected = detectFileMagicType(file.buffer);
  const allowedMimes = ['application/pdf', 'image/jpeg', 'image/png'];
  if (!detected || !allowedMimes.includes(detected.mime)) {
    throw new Error('Only genuine PDF, JPG, and PNG prescription files are permitted.');
  }
  const storedFilename = `rx_${Date.now()}_${generateSecureToken(12)}${detected.ext}`;
  const fullPath = path.join(config.privatePrescriptionsDir, storedFilename);
  try {
    fs.mkdirSync(config.privatePrescriptionsDir, { recursive: true });
    fs.writeFileSync(fullPath, file.buffer, { mode: 0o600 });
  } catch {
    // On read-only serverless environments, fileDataBase64 stored in Turso is the durable private vault
  }

  return {
    storedFilename,
    originalFilename: String(file.originalname || 'prescription')
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .slice(0, 140),
    mimeType: detected.mime,
    fileSizeBytes: file.buffer.length,
    fileDataBase64: file.buffer.toString('base64'),
  };
}

export async function savePublicProductImage(file) {
  if (!file || !file.buffer) {
    throw new Error('No image file uploaded.');
  }
  const detected = detectFileMagicType(file.buffer);
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!detected || !allowedMimes.includes(detected.mime)) {
    throw new Error('Only genuine JPG, PNG, or WebP product images are permitted.');
  }
  const storedFilename = `prod_${Date.now()}_${generateSecureToken(10)}${detected.ext}`;
  const fullPath = path.join(config.publicUploadsDir, storedFilename);
  try {
    fs.mkdirSync(config.publicUploadsDir, { recursive: true });
    fs.writeFileSync(fullPath, file.buffer);
  } catch {
    // Serverless read-only FS: asset is served directly from Turso uploaded_assets table
  }

  const db = getDb();
  await db.run(
    `INSERT OR REPLACE INTO uploaded_assets (filename, mime_type, data_base64, size_bytes)
     VALUES (?, ?, ?, ?)`,
    storedFilename,
    detected.mime,
    file.buffer.toString('base64'),
    file.buffer.length
  );

  return {
    filename: storedFilename,
    publicUrl: `/api/assets/${storedFilename}`,
    mimeType: detected.mime,
  };
}
