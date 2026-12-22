import crypto from 'node:crypto';
import os from 'node:os';
import { Router } from 'express';
import QRCode from 'qrcode';
import { getDb } from '../db/database.js';
import { config } from '../config.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutes auto-expiring pairing session
const MAX_PHOTO_DATAURL_CHARS = 4_500_000; // ~3.3 MB ceiling
const localListeners = new Map(); // Instant SSE push when on same Node instance; Turso handles cross-lambda sync

function broadcastLocal(token, eventName, payload) {
  const set = localListeners.get(token);
  if (!set?.size) return;
  const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    try {
      res.write(msg);
    } catch {
      set.delete(res);
    }
  }
}

function closeLocalListeners(token, eventName, payload) {
  const set = localListeners.get(token);
  if (!set) return;
  const msg = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of set) {
    try {
      res.write(msg);
      res.end();
    } catch {}
  }
  localListeners.delete(token);
}

function isLikelyVirtualInterface(name = '') {
  return /vethernet|wsl|docker|virtual|vmware|vbox|hyper-v|loopback|tailscale|zerotier/i.test(name);
}

export function detectLanAddresses() {
  if (config.isVercel) return [];
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const [ifaceName, infos] of Object.entries(nets)) {
    for (const info of infos || []) {
      const isIPv4 = info.family === 'IPv4' || info.family === 4;
      if (!isIPv4 || info.internal) continue;
      if (info.address.startsWith('169.254.')) continue;
      let score = 0;
      if (/wi-?fi|wlan|en0|airport/i.test(ifaceName)) score += 30;
      if (/ethernet|eth\d/i.test(ifaceName)) score += 20;
      if (info.address.startsWith('192.168.')) score += 25;
      else if (info.address.startsWith('10.')) score += 15;
      else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(info.address)) score += 5;
      if (isLikelyVirtualInterface(ifaceName)) score -= 40;
      candidates.push({ interfaceName: ifaceName, address: info.address, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const seen = new Set();
  return candidates.filter((c) => {
    if (seen.has(c.address)) return false;
    seen.add(c.address);
    return true;
  });
}

function sanitizeBaseUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

function resolvePairingOrigin(req, customBaseUrl) {
  const custom = sanitizeBaseUrl(customBaseUrl);
  const lanList = detectLanAddresses();
  const hostHeader = req.get('host') || 'localhost:5055';
  const [rawHostname, rawPort] = hostHeader.split(':');
  const portSuffix = rawPort ? `:${rawPort}` : '';
  const proto = req.headers['x-forwarded-proto']?.split(',')[0]?.trim() || req.protocol || 'https';

  const isLoopback =
    rawHostname === 'localhost' || rawHostname === '127.0.0.1' || rawHostname === '[::1]';

  let recommendedBaseUrl = `${proto}://${hostHeader}`;
  if (custom) {
    recommendedBaseUrl = custom;
  } else if (isLoopback && lanList.length > 0) {
    recommendedBaseUrl = `http://${lanList[0].address}${portSuffix}`;
  }

  return {
    recommendedBaseUrl,
    localTestBaseUrl: `${proto}://${hostHeader}`,
    lanCandidates: lanList.map((c) => ({
      interfaceName: c.interfaceName,
      address: c.address,
      baseUrl: `http://${c.address}${portSuffix}`,
    })),
    isLoopback,
  };
}

function buildMobileUrl(baseUrl, token, frameSlug, variantId) {
  const url = new URL('/virtual-try-on', `${baseUrl}/`);
  url.searchParams.set('phoneSession', token);
  if (frameSlug) url.searchParams.set('frame', String(frameSlug));
  if (variantId) url.searchParams.set('variant', String(variantId));
  return url.toString();
}

async function generateQrDataUrl(targetUrl) {
  return QRCode.toDataURL(targetUrl, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#11181C', light: '#FFFFFF' },
  });
}

async function cleanupExpiredSessions(db) {
  try {
    await db.run('DELETE FROM tryon_sessions WHERE expires_at < ?', Date.now());
  } catch {
    // Non-fatal cleanup
  }
}

async function getValidSession(db, token) {
  if (!token || typeof token !== 'string' || !/^[a-f0-9]{16,48}$/i.test(token)) {
    return null;
  }
  const row = await db.get('SELECT * FROM tryon_sessions WHERE token = ?', token);
  if (!row) return null;
  if (Date.now() > Number(row.expires_at)) {
    await db.run('DELETE FROM tryon_sessions WHERE token = ?', token);
    closeLocalListeners(token, 'session_expired', { expired: true });
    return null;
  }
  return row;
}

// POST /api/tryon/sessions
router.post(
  '/sessions',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await cleanupExpiredSessions(db);

    const { frameSlug = null, variantId = null, baseUrl = null } = req.body || {};
    const token = crypto.randomBytes(12).toString('hex');
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;

    const { recommendedBaseUrl, localTestBaseUrl, lanCandidates, isLoopback } =
      resolvePairingOrigin(req, baseUrl);
    const mobileUrl = buildMobileUrl(recommendedBaseUrl, token, frameSlug, variantId);
    const localTestUrl = buildMobileUrl(localTestBaseUrl, token, frameSlug, variantId);
    const qrDataUrl = await generateQrDataUrl(mobileUrl);

    await db.run(
      `INSERT INTO tryon_sessions (
        token, status, phone_connected, photo_data_url, photo_updated_at,
        frame_slug, variant_id, selection_source, created_at, updated_at, expires_at
      ) VALUES (?, 'waiting', 0, '', NULL, ?, ?, '', ?, ?, ?)`,
      token,
      frameSlug ? String(frameSlug).slice(0, 80) : '',
      variantId ? Number(variantId) || null : null,
      now,
      now,
      expiresAt
    );

    res.status(201).json({
      token,
      status: 'waiting',
      mobileUrl,
      localTestUrl,
      recommendedBaseUrl,
      lanCandidates,
      isLoopback,
      qrDataUrl,
      expiresAt,
      ttlSeconds: Math.round(SESSION_TTL_MS / 1000),
    });
  })
);

// GET /api/tryon/qr?url=...
router.get(
  '/qr',
  asyncHandler(async (req, res) => {
    const rawUrl = String(req.query.url || '').trim();
    const sanitized = sanitizeBaseUrl(rawUrl);
    if (!sanitized || rawUrl.length > 512) {
      return res.status(400).json({ error: 'Please provide a valid http:// or https:// URL.' });
    }
    const qrDataUrl = await generateQrDataUrl(rawUrl);
    res.json({ url: rawUrl, qrDataUrl });
  })
);

// GET /api/tryon/sessions/:token
router.get(
  '/sessions/:token',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const session = await getValidSession(db, req.params.token);
    if (!session) {
      return res.status(404).json({
        error:
          'This QR try-on session has expired or was closed. Please generate a new QR code on desktop.',
      });
    }

    let phoneConnected = Boolean(session.phone_connected);
    let status = session.status;
    let updatedAt = Number(session.updated_at);

    if (req.query.client === 'phone' && !phoneConnected) {
      phoneConnected = true;
      if (status === 'waiting') status = 'phone_connected';
      updatedAt = Date.now();
      await db.run(
        'UPDATE tryon_sessions SET phone_connected = 1, status = ?, updated_at = ? WHERE token = ?',
        status,
        updatedAt,
        session.token
      );
      broadcastLocal(session.token, 'phone_connected', {
        phoneConnected: true,
        status,
        updatedAt,
      });
    }

    const includePhoto = req.query.includePhoto !== '0';
    const hasPhoto = Boolean(session.photo_data_url);

    res.json({
      token: session.token,
      status,
      phoneConnected,
      hasPhoto,
      photoDataUrl: includePhoto && hasPhoto ? session.photo_data_url : undefined,
      photoUpdatedAt: session.photo_updated_at ? Number(session.photo_updated_at) : null,
      frameSlug: session.frame_slug || null,
      variantId: session.variant_id ? Number(session.variant_id) : null,
      updatedAt,
      expiresAt: Number(session.expires_at),
    });
  })
);

// GET /api/tryon/sessions/:token/events (SSE stream — instant on local server; desktop also polls cleanly on Vercel)
router.get(
  '/sessions/:token/events',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const session = await getValidSession(db, req.params.token);
    if (!session) {
      return res.status(404).json({ error: 'Try-on session not found or expired.' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const token = session.token;
    if (!localListeners.has(token)) localListeners.set(token, new Set());
    localListeners.get(token).add(res);

    res.write(
      `event: init\ndata: ${JSON.stringify({
        status: session.status,
        phoneConnected: Boolean(session.phone_connected),
        hasPhoto: Boolean(session.photo_data_url),
        photoUpdatedAt: session.photo_updated_at ? Number(session.photo_updated_at) : null,
        frameSlug: session.frame_slug || null,
        variantId: session.variant_id ? Number(session.variant_id) : null,
      })}\n\n`
    );

    const heartbeat = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(heartbeat);
        localListeners.get(token)?.delete(res);
      }
    }, 15000);
    heartbeat.unref?.();

    req.on('close', () => {
      clearInterval(heartbeat);
      localListeners.get(token)?.delete(res);
    });
  })
);

// POST /api/tryon/sessions/:token/photo
router.post(
  '/sessions/:token/photo',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const session = await getValidSession(db, req.params.token);
    if (!session) {
      return res.status(404).json({
        error: 'QR session expired. Please scan a fresh QR code on your desktop.',
      });
    }

    const { photoDataUrl, frameSlug, variantId } = req.body || {};
    if (typeof photoDataUrl !== 'string' || photoDataUrl.length < 100) {
      return res.status(400).json({ error: 'Valid captured image data is required.' });
    }
    if (photoDataUrl.length > MAX_PHOTO_DATAURL_CHARS) {
      return res.status(413).json({
        error: 'Photo payload is too large. Please capture again or choose a smaller selfie.',
      });
    }
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photoDataUrl)) {
      return res.status(400).json({ error: 'Only JPEG, PNG, or WEBP selfie photos are supported.' });
    }

    const now = Date.now();
    const nextFrameSlug = frameSlug ? String(frameSlug).slice(0, 80) : session.frame_slug || '';
    const nextVariantId =
      variantId !== undefined && variantId !== null
        ? Number(variantId) || null
        : session.variant_id ?? null;

    await db.run(
      `UPDATE tryon_sessions
       SET photo_data_url = ?, phone_connected = 1, status = 'photo_ready',
           photo_updated_at = ?, updated_at = ?, frame_slug = ?, variant_id = ?
       WHERE token = ?`,
      photoDataUrl,
      now,
      now,
      nextFrameSlug,
      nextVariantId,
      session.token
    );

    broadcastLocal(session.token, 'photo_received', {
      status: 'photo_ready',
      phoneConnected: true,
      hasPhoto: true,
      photoUpdatedAt: now,
      frameSlug: nextFrameSlug || null,
      variantId: nextVariantId,
    });

    res.json({
      ok: true,
      status: 'photo_ready',
      photoUpdatedAt: now,
      message: 'Selfie synced live to your desktop Virtual Try-On screen.',
    });
  })
);

// PATCH /api/tryon/sessions/:token/selection
router.patch(
  '/sessions/:token/selection',
  asyncHandler(async (req, res) => {
    const db = getDb();
    const session = await getValidSession(db, req.params.token);
    if (!session) {
      return res.status(404).json({ error: 'Try-on session not found or expired.' });
    }

    const { frameSlug, variantId, source = 'phone' } = req.body || {};
    const nextFrameSlug = frameSlug ? String(frameSlug).slice(0, 80) : session.frame_slug || '';
    const nextVariantId =
      variantId !== undefined ? (variantId ? Number(variantId) || null : null) : session.variant_id;
    const nextSource = source === 'desktop' ? 'desktop' : 'phone';
    const now = Date.now();

    await db.run(
      `UPDATE tryon_sessions
       SET frame_slug = ?, variant_id = ?, selection_source = ?, updated_at = ?
       WHERE token = ?`,
      nextFrameSlug,
      nextVariantId,
      nextSource,
      now,
      session.token
    );

    broadcastLocal(session.token, 'selection_updated', {
      frameSlug: nextFrameSlug || null,
      variantId: nextVariantId,
      source: nextSource,
      updatedAt: now,
    });

    res.json({
      ok: true,
      frameSlug: nextFrameSlug || null,
      variantId: nextVariantId,
      updatedAt: now,
    });
  })
);

// DELETE /api/tryon/sessions/:token
router.delete(
  '/sessions/:token',
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.run('DELETE FROM tryon_sessions WHERE token = ?', req.params.token);
    closeLocalListeners(req.params.token, 'session_cleared', { cleared: true });
    res.json({ ok: true, message: 'Temporary phone try-on session erased.' });
  })
);

export default router;
