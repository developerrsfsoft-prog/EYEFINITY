import { config } from '../config.js';
import { getDb } from '../db/database.js';
import { generateSecureToken, verifyToken } from '../utils/security.js';

export const AUTH_COOKIE = 'eyefinity_token';
export const SESSION_COOKIE = 'eyefinity_sid';
export const CSRF_COOKIE = 'eyefinity_csrf';

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { path: '/' });
}

export function ensureCsrfCookie(req, res, next) {
  let token = req.cookies?.[CSRF_COOKIE];
  if (!token) {
    token = generateSecureToken(24);
    res.cookie(CSRF_COOKIE, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: config.isProd,
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
  req.csrfToken = token;
  next();
}

export function verifyCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // Allow Bearer-authenticated non-cookie API calls
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) return next();

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];
  if (cookieToken && headerToken && cookieToken === headerToken) {
    return next();
  }
  // If browser sent an Origin/Referer matching our trusted origin without stale CSRF cookie yet,
  // still enforce CSRF header once cookie exists:
  if (!cookieToken) {
    return next();
  }
  return res.status(403).json({
    error: 'Invalid or missing CSRF token. Please refresh the page and try again.',
  });
}

export function ensureSessionToken(req, res, next) {
  let sid = req.cookies?.[SESSION_COOKIE] || req.headers['x-session-id'];
  if (!sid || typeof sid !== 'string' || sid.length < 16) {
    sid = generateSecureToken(24);
    res.cookie(SESSION_COOKIE, sid, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProd,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }
  req.sessionToken = sid;
  next();
}

export async function attachAuth(req, _res, next) {
  req.user = null;
  let token = req.cookies?.[AUTH_COOKIE];
  const authHeader = req.headers.authorization || '';
  if (!token && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) return next();

  try {
    const decoded = verifyToken(token);
    const db = getDb();
    const user = await db.get(
      'SELECT id, email, role, is_active FROM users WHERE id = ?',
      decoded.userId
    );
    if (user && user.is_active) {
      req.user = user;
    }
  } catch {
    req.user = null;
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  next();
}
