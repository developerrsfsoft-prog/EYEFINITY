const CACHE_PREFIX = 'eyefinity_api_v1:';
const FRESH_TTL_MS = 90 * 1000; // 90s fresh window
const STALE_TTL_MS = 10 * 60 * 1000; // 10min stale-while-revalidate window

const memoryCache = new Map();
const inFlightGets = new Map();

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : '';
}

function isCacheablePublicGet(path, method) {
  if (method !== 'GET') return false;
  return path.startsWith('/api/catalog/') || path === '/api/public/settings';
}

function readCacheEntry(path) {
  const now = Date.now();
  const mem = memoryCache.get(path);
  if (mem && now - mem.ts < STALE_TTL_MS) {
    return mem;
  }
  try {
    const raw = window.sessionStorage.getItem(CACHE_PREFIX + path);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.ts === 'number' && now - parsed.ts < STALE_TTL_MS) {
      memoryCache.set(path, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage access errors (private mode / quota)
  }
  return null;
}

function writeCacheEntry(path, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(path, entry);
  try {
    const serialized = JSON.stringify(entry);
    // Avoid filling sessionStorage with huge payloads (> 500 KB)
    if (serialized.length < 500_000) {
      window.sessionStorage.setItem(CACHE_PREFIX + path, serialized);
    }
  } catch {
    // Ignore quota errors cleanly
  }
}

export function clearApiCache() {
  memoryCache.clear();
  try {
    const keys = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) keys.push(k);
    }
    keys.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

/**
 * Synchronously returns cached public catalog/settings JSON if available
 * so pages render instantaneously (0ms) on reload or back-navigation.
 */
export function getCachedApiResponse(path) {
  const entry = readCacheEntry(path);
  return entry ? entry.data : null;
}

async function fetchJson(path, { method, body, isFormData }) {
  const headers = {};
  const csrf = getCookie('eyefinity_csrf');
  if (csrf && method !== 'GET' && method !== 'HEAD') {
    headers['X-CSRF-Token'] = csrf;
  }

  let payload = body;
  if (body && !isFormData && typeof body === 'object') {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(path, {
    method,
    headers,
    body: payload,
    credentials: 'include',
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const err = new Error(data?.error || data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function apiRequest(
  path,
  { method = 'GET', body, isFormData = false, bypassCache = false } = {}
) {
  const cacheable = isCacheablePublicGet(path, method) && !bypassCache;

  if (cacheable) {
    const cached = readCacheEntry(path);
    if (cached) {
      const age = Date.now() - cached.ts;
      if (age < FRESH_TTL_MS) {
        return cached.data;
      }
      // Stale-while-revalidate: return immediately & refresh silently in background
      if (!inFlightGets.has(path)) {
        const bg = fetchJson(path, { method, body, isFormData })
          .then((fresh) => {
            writeCacheEntry(path, fresh);
            return fresh;
          })
          .catch(() => cached.data)
          .finally(() => inFlightGets.delete(path));
        inFlightGets.set(path, bg);
      }
      return cached.data;
    }

    if (inFlightGets.has(path)) {
      return inFlightGets.get(path);
    }

    const reqPromise = fetchJson(path, { method, body, isFormData })
      .then((fresh) => {
        writeCacheEntry(path, fresh);
        return fresh;
      })
      .finally(() => inFlightGets.delete(path));
    inFlightGets.set(path, reqPromise);
    return reqPromise;
  }

  const data = await fetchJson(path, { method, body, isFormData });

  // Any admin write invalidates public catalog/settings cache immediately
  if (method !== 'GET' && path.startsWith('/api/admin/')) {
    clearApiCache();
  }

  return data;
}

export function formatCAD(amount) {
  const num = Number(amount || 0);
  return `C$ ${num.toFixed(2)}`;
}
