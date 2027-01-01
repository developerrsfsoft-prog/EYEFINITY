/**
 * Photorealistic Real-Time AR Eyewear Engine driven by MediaPipe 468-Point Face Landmarks.
 *
 * Uses EACH SELECTED PRODUCT'S OWN REAL STUDIO PHOTOGRAPH (/assets/products/* or uploaded media):
 *  - High-resolution (840px) enclosed lens-hole segmentation locates the exact left/right lens
 *    cavities, nasal bridge centerline, outer rim thickness, and browline tilt directly from the
 *    real product photo.
 *  - For 3/4 angled studio shots:
 *      1. Cleanly isolates the unobstructed closer front half (zero side temples, zero floating
 *         back-temple arcs, zero corner badges).
 *      2. Trims the protruding 3/4 interior nasal depth-wall / side-bevel overhang down to true
 *         front-facing rim thickness so the mirrored bridge never looks chunky or doubled.
 *      3. Applies accurate per-frame turntable de-tilt and true 3/4 horizontal de-foreshortening
 *         calibrated to authentic optical proportions.
 *  - Un-mattes white-studio border anti-aliasing (zero chalky cutout halo on skin), preserves 3D
 *    acetate/metal specular bevel highlights across ALL finishes (including Matte Black), renders
 *    realistic curved optical glass reflections inside ONLY the enclosed lens openings, and adapts
 *    exposure & warm-skin ambient occlusion shadows to the live face lighting.
 */

import { getLensPreviewStyle } from './lensPackages';

const FRONT_ASSET_MAP = {
  rectangle: '/assets/tryon/front-rectangle.jpg',
  square: '/assets/tryon/front-square.jpg',
  geometric: '/assets/tryon/front-geometric.jpg',
  round: '/assets/tryon/front-round.jpg',
  oval: '/assets/tryon/front-oval.jpg',
  'cat-eye': '/assets/tryon/front-cateye.jpg',
  browline: '/assets/tryon/front-browline.jpg',
  aviator: '/assets/tryon/front-aviator.jpg',
  wayfarer: '/assets/tryon/front-wayfarer.jpg',
  rimless: '/assets/tryon/front-rimless.jpg',
  kids: '/assets/tryon/front-kids.jpg',
  'sun-square': '/assets/tryon/front-sun-square.jpg',
  'sun-round': '/assets/tryon/front-sun-round.jpg',
  'sun-cateye': '/assets/tryon/front-sun-cateye.jpg',
};

const rawImageCache = new Map();
const spriteCache = new Map();
const frontCanvasCache = new Map();

function hexToRgb01(hex) {
  const clean = String(hex || '#191C1F').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

function shadeHex(hex, factor) {
  const { r, g, b } = hexToRgb01(hex);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * 255 * factor)));
  return `rgb(${c(r)}, ${c(g)}, ${c(b)})`;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function loadBaseImage(url) {
  if (rawImageCache.has(url)) return rawImageCache.get(url);
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      rawImageCache.delete(url);
      reject(new Error(`Failed to load AR eyewear asset: ${url}`));
    };
    img.src = url;
  });
  rawImageCache.set(url, promise);
  return promise;
}

/**
 * Resolves the best source image URL for AR Try-On:
 *  1. Product's own real studio photo (/assets/products/* or uploaded /api/assets/*)
 *  2. Fallback to curated 0° studio front silhouette by style key
 */
function resolveTryOnAsset(frame, variant = null) {
  const styleKey = frame?.tryon_style_key || frame?.shape_slug || 'rectangle';
  const fallbackUrl = FRONT_ASSET_MAP[styleKey] || FRONT_ASSET_MAP.rectangle;
  const candidate = variant?.image_url || frame?.primary_image || frame?.images?.[0]?.image_url || '';
  const isRealProductPhoto =
    Boolean(candidate) &&
    (candidate.includes('/assets/products/') ||
      candidate.includes('/api/assets/') ||
      candidate.startsWith('data:image/'));

  return {
    assetUrl: isRealProductPhoto ? candidate : fallbackUrl,
    fallbackUrl,
    isRealProductPhoto,
    styleKey,
  };
}

/**
 * Returns natural front-elevation W/H aspect ratio range for a given frame silhouette
 * so 3/4 horizontal de-foreshortening always lands in sleek, authentic optical proportions.
 */
function getTargetAspectRange(styleKey) {
  const s = String(styleKey || '').toLowerCase();
  if (s.includes('rect') || s.includes('rimless')) {
    return { min: 2.82, ideal: 3.02, max: 3.35 };
  }
  if (s.includes('round') || s.includes('oval') || s.includes('aviator') || s.includes('geo')) {
    return { min: 2.52, ideal: 2.68, max: 2.95 };
  }
  if (s.includes('cat')) {
    return { min: 2.65, ideal: 2.82, max: 3.05 };
  }
  // Square / Wayfarer / Browline / Kids
  return { min: 2.68, ideal: 2.84, max: 3.08 };
}

/**
 * Finds enclosed interior clear-lens openings (components of bright neutral pixels strictly inside fgMask).
 * Returns sorted [leftHole, rightHole] or null if fewer than 2 valid lens openings are enclosed.
 */
function detectEnclosedLensHoles(data, fgMask, w, h, fgMinX, fgMaxX, fgMinY, fgMaxY) {
  const fgW = fgMaxX - fgMinX + 1;
  const fgH = fgMaxY - fgMinY + 1;
  const glassMask = new Uint8Array(w * h);

  for (let y = fgMinY; y <= fgMaxY; y++) {
    for (let x = fgMinX; x <= fgMaxX; x++) {
      const idx = y * w + x;
      if (!fgMask[idx]) continue;
      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const minC = Math.min(r, g, b);
      const maxC = Math.max(r, g, b);
      if (minC >= 232 && maxC - minC <= 18) {
        glassMask[idx] = 1;
      }
    }
  }

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const holes = [];
  const minArea = Math.max(80, Math.round(fgW * fgH * 0.012));

  for (let y = fgMinY; y <= fgMaxY; y++) {
    for (let x = fgMinX; x <= fgMaxX; x++) {
      const start = y * w + x;
      if (!glassMask[start] || visited[start]) continue;

      let qh = 0;
      let qt = 0;
      visited[start] = 1;
      queue[qt++] = start;

      let hMinX = x;
      let hMaxX = x;
      let hMinY = y;
      let hMaxY = y;
      let sumX = 0;
      let sumY = 0;
      const pixels = [];

      while (qh < qt) {
        const cur = queue[qh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        pixels.push(cur);
        sumX += cx;
        sumY += cy;
        if (cx < hMinX) hMinX = cx;
        if (cx > hMaxX) hMaxX = cx;
        if (cy < hMinY) hMinY = cy;
        if (cy > hMaxY) hMaxY = cy;

        if (cx > fgMinX && glassMask[cur - 1] && !visited[cur - 1]) {
          visited[cur - 1] = 1;
          queue[qt++] = cur - 1;
        }
        if (cx < fgMaxX && glassMask[cur + 1] && !visited[cur + 1]) {
          visited[cur + 1] = 1;
          queue[qt++] = cur + 1;
        }
        if (cy > fgMinY && glassMask[cur - w] && !visited[cur - w]) {
          visited[cur - w] = 1;
          queue[qt++] = cur - w;
        }
        if (cy < fgMaxY && glassMask[cur + w] && !visited[cur + w]) {
          visited[cur + w] = 1;
          queue[qt++] = cur + w;
        }
      }

      if (qt >= minArea) {
        const hw = hMaxX - hMinX + 1;
        const hh = hMaxY - hMinY + 1;
        // Reject long thin temple-to-temple gaps (very wide or positioned far right in temple zone)
        if (hw < fgW * 0.45 && hh >= fgH * 0.16 && hMinX < fgMinX + fgW * 0.68) {
          holes.push({
            area: qt,
            minX: hMinX,
            maxX: hMaxX,
            minY: hMinY,
            maxY: hMaxY,
            w: hw,
            h: hh,
            cx: sumX / qt,
            cy: sumY / qt,
            pixels,
          });
        }
      }
    }
  }

  if (holes.length < 2) return null;

  // Pick the best pair of horizontally separated, vertically aligned lens holes
  holes.sort((a, b) => b.area - a.area);
  const top = holes.slice(0, 5);
  let bestPair = null;
  let bestScore = -1;

  for (let i = 0; i < top.length; i++) {
    for (let j = i + 1; j < top.length; j++) {
      const a = top[i].cx < top[j].cx ? top[i] : top[j];
      const b = top[i].cx < top[j].cx ? top[j] : top[i];
      if (b.minX <= a.maxX + 2) continue;
      const gap = b.minX - a.maxX;
      if (gap > fgW * 0.22) continue;
      if (Math.abs(a.cy - b.cy) > fgH * 0.26) continue;
      const heightRatio = Math.min(a.h, b.h) / Math.max(a.h, b.h);
      if (heightRatio < 0.55) continue;
      const score = (a.area + b.area) * heightRatio;
      if (score > bestScore) {
        bestScore = score;
        bestPair = [a, b];
      }
    }
  }

  return bestPair;
}

/**
 * Extracts a clean, 0° straight-on symmetrical white-background front elevation canvas
 * directly from a 3/4 angled studio eyewear photograph:
 *  - Isolates the closer unobstructed front lens half
 *  - Trims protruding 3/4 interior nasal depth-walls so the mirrored bridge stays sleek & real
 *  - Applies per-frame turntable de-tilt & true 3/4 horizontal de-foreshortening
 */
function extractSymmetricFrontCanvas(img, cacheUrl, styleKey = 'square') {
  const isMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent || ''
    );
  const cacheKey = `${cacheUrl}|${styleKey}|${isMobile ? 'm' : 'd'}|v3`;
  if (frontCanvasCache.has(cacheKey)) return frontCanvasCache.get(cacheKey);

  // Use 560px on mobile (2.25x faster single-thread segmentation, still super sharp on phones) and 840px on desktop
  const maxDim = isMobile ? 560 : 840;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || 840) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 840) * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, w, h);
  sctx.drawImage(img, 0, 0, w, h);

  const imgData = sctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Exterior pure-white flood-fill (high threshold so crystal translucent frames stay sealed)
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isPureWhiteBg = (o) => {
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    return minC >= 242 && maxC - minC <= 12;
  };

  const enqueueBg = (x, y) => {
    const idx = y * w + x;
    if (bgMask[idx]) return;
    if (isPureWhiteBg(idx * 4)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueBg(x, 0);
    enqueueBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueBg(0, y);
    enqueueBg(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueueBg(cx - 1, cy);
    if (cx < w - 1) enqueueBg(cx + 1, cy);
    if (cy > 0) enqueueBg(cx, cy - 1);
    if (cy < h - 1) enqueueBg(cx, cy + 1);
  }

  // 2. Keep ONLY the largest non-background connected component (drops corner stickers/badges)
  const compId = new Int32Array(w * h);
  let bestComp = 0;
  let bestSize = 0;
  let nextComp = 1;

  for (let i = 0; i < w * h; i++) {
    if (bgMask[i] || compId[i]) continue;
    let qh = 0;
    let qt = 0;
    compId[i] = nextComp;
    queue[qt++] = i;
    while (qh < qt) {
      const cur = queue[qh++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      if (cx > 0 && !bgMask[cur - 1] && !compId[cur - 1]) {
        compId[cur - 1] = nextComp;
        queue[qt++] = cur - 1;
      }
      if (cx < w - 1 && !bgMask[cur + 1] && !compId[cur + 1]) {
        compId[cur + 1] = nextComp;
        queue[qt++] = cur + 1;
      }
      if (cy > 0 && !bgMask[cur - w] && !compId[cur - w]) {
        compId[cur - w] = nextComp;
        queue[qt++] = cur - w;
      }
      if (cy < h - 1 && !bgMask[cur + w] && !compId[cur + w]) {
        compId[cur + w] = nextComp;
        queue[qt++] = cur + w;
      }
    }
    if (qt > bestSize) {
      bestSize = qt;
      bestComp = nextComp;
    }
    nextComp++;
  }

  if (!bestComp || bestSize < w * h * 0.012) {
    frontCanvasCache.set(cacheKey, null);
    return null;
  }

  const fgMask = new Uint8Array(w * h);
  const colMinY = new Int32Array(w).fill(h);
  const colMaxY = new Int32Array(w).fill(-1);
  let fgMinX = w;
  let fgMaxX = 0;
  let fgMinY = h;
  let fgMaxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      if (compId[idx] === bestComp) {
        fgMask[idx] = 1;
        if (y < colMinY[x]) colMinY[x] = y;
        if (y > colMaxY[x]) colMaxY[x] = y;
        if (x < fgMinX) fgMinX = x;
        if (x > fgMaxX) fgMaxX = x;
        if (y < fgMinY) fgMinY = y;
        if (y > fgMaxY) fgMaxY = y;
      }
    }
  }

  const fgW = fgMaxX - fgMinX + 1;
  const fgH = fgMaxY - fgMinY + 1;

  // Smooth bottom silhouette profile
  const smoothBottom = new Float32Array(w);
  for (let x = fgMinX; x <= fgMaxX; x++) {
    let sum = 0;
    let cnt = 0;
    for (let dx = -3; dx <= 3; dx++) {
      const nx = x + dx;
      if (nx >= fgMinX && nx <= fgMaxX && colMaxY[nx] >= 0) {
        sum += colMaxY[nx];
        cnt++;
      }
    }
    smoothBottom[x] = cnt ? sum / cnt : fgMinY;
  }

  // 3. Detect exact enclosed lens holes (works for full-rim acetate, crystal, gradient & metal wire frames!)
  const holePair = detectEnclosedLensHoles(data, fgMask, w, h, fgMinX, fgMaxX, fgMinY, fgMaxY);

  let xBridge = -1;
  let yBridgeBottom = h;
  let deepRightX = fgMinX + Math.round(fgW * 0.45);
  let deepRightY = -1;
  let xRightRim = -1;
  let xRightCut = -1;
  let rightHole = null;
  let rightHoleMask = null;
  let tRimEstimate = 8;
  let measuredTilt = -0.042;

  if (holePair) {
    const [lHole, rHole] = holePair;
    rightHole = rHole;
    rightHoleMask = new Uint8Array(w * h);
    for (let i = 0; i < rHole.pixels.length; i++) {
      rightHoleMask[rHole.pixels[i]] = 1;
    }

    const holeRelBridge = ((lHole.maxX + rHole.minX) * 0.5 - fgMinX) / Math.max(1, fgW);
    const holeWidthSym = Math.min(lHole.w, rHole.w) / Math.max(1, Math.max(lHole.w, rHole.w));

    // If ALREADY a straight-on 0° symmetric front view, keep intact cleanly
    if (holeRelBridge >= 0.43 && holeRelBridge <= 0.57 && holeWidthSym >= 0.85) {
      for (let i = 0; i < w * h; i++) {
        if (!fgMask[i]) {
          const o = i * 4;
          data[o] = 255;
          data[o + 1] = 255;
          data[o + 2] = 255;
          data[o + 3] = 255;
        }
      }
      sctx.putImageData(imgData, 0, 0);
      frontCanvasCache.set(cacheKey, srcCanvas);
      return srcCanvas;
    }

    // Locate true bridge saddle strictly inside the gap between left & right lens holes
    const gapL = Math.max(fgMinX + 4, lHole.maxX - Math.round(lHole.w * 0.04));
    const gapR = Math.min(fgMaxX - 4, rHole.minX + Math.round(rHole.w * 0.04));
    for (let x = gapL; x <= gapR; x++) {
      if (colMaxY[x] >= 0 && smoothBottom[x] < yBridgeBottom) {
        yBridgeBottom = smoothBottom[x];
        xBridge = x;
      }
    }
    if (xBridge < 0) {
      xBridge = Math.round((lHole.maxX + rHole.minX) * 0.5);
      yBridgeBottom = smoothBottom[xBridge] || rHole.minY + rHole.h * 0.35;
    }

    // Measure exact outer rim thickness & bottom rim thickness directly from rightHole
    const midY = Math.round(rHole.minY + rHole.h * 0.56);
    let holeRightEdgeAtMid = rHole.maxX;
    while (holeRightEdgeAtMid > rHole.minX && !rightHoleMask[midY * w + holeRightEdgeAtMid]) {
      holeRightEdgeAtMid--;
    }
    let outerEdgeX = holeRightEdgeAtMid;
    const maxRimSearch = Math.min(fgMaxX, holeRightEdgeAtMid + Math.round(rHole.w * 0.25));
    while (outerEdgeX < maxRimSearch && fgMask[midY * w + (outerEdgeX + 1)]) {
      outerEdgeX++;
    }
    const tOuter = clamp(outerEdgeX - holeRightEdgeAtMid, 2, Math.round(rHole.w * 0.18));

    const cx = Math.round(rHole.cx);
    let holeBotAtCx = rHole.maxY;
    while (holeBotAtCx > rHole.minY && !rightHoleMask[holeBotAtCx * w + cx]) holeBotAtCx--;
    let outerBotY = holeBotAtCx;
    while (outerBotY < fgMaxY && fgMask[(outerBotY + 1) * w + cx]) outerBotY++;
    const tBottom = clamp(outerBotY - holeBotAtCx, 2, Math.round(rHole.h * 0.18));

    tRimEstimate = Math.max(2, Math.round(tOuter * 0.55 + tBottom * 0.45));

    // Exact outer right rim cut (keeps sleek front hinge endpiece, cleanly cuts off the long side temple!)
    xRightRim = Math.min(fgMaxX, rHole.maxX + tOuter);
    const hingeLug = Math.max(4, Math.min(Math.round(tOuter * 1.45), Math.round(rHole.w * 0.085)));
    xRightCut = Math.min(fgMaxX, xRightRim + hingeLug);

    deepRightX = cx;
    deepRightY = outerBotY;

    // Measure natural turntable slope directly from the right lens hole's bottom & top edges
    const x1 = Math.round(rHole.minX + rHole.w * 0.22);
    const x2 = Math.round(rHole.maxX - rHole.w * 0.18);
    if (x2 > x1 + 10) {
      let y1Top = rHole.maxY;
      let y2Top = rHole.maxY;
      let y1Bot = rHole.minY;
      let y2Bot = rHole.minY;
      for (let y = rHole.minY; y <= rHole.maxY; y++) {
        if (rightHoleMask[y * w + x1]) {
          if (y < y1Top) y1Top = y;
          if (y > y1Bot) y1Bot = y;
        }
        if (rightHoleMask[y * w + x2]) {
          if (y < y2Top) y2Top = y;
          if (y > y2Bot) y2Bot = y;
        }
      }
      const mid1 = (y1Top + y1Bot) * 0.5;
      const mid2 = (y2Top + y2Bot) * 0.5;
      const slope = (mid2 - mid1) / (x2 - x1);
      // Counter-shear to level the turntable angle cleanly
      measuredTilt = clamp(-slope * 0.85, -0.09, 0.025);
    }
  } else {
    // Fallback for ultra-faint rimless frames where interior glass isn't fully sealed
    for (let x = fgMinX + Math.round(fgW * 0.25); x <= fgMinX + Math.round(fgW * 0.72); x++) {
      if (smoothBottom[x] > deepRightY) {
        deepRightY = smoothBottom[x];
        deepRightX = x;
      }
    }
    const bridgeMinX = Math.max(fgMinX + Math.round(fgW * 0.18), 1);
    const bridgeMaxX = Math.min(deepRightX - Math.round(fgW * 0.07), fgMinX + Math.round(fgW * 0.62));
    for (let x = bridgeMinX; x <= bridgeMaxX; x++) {
      if (colMaxY[x] >= 0 && smoothBottom[x] < yBridgeBottom) {
        yBridgeBottom = smoothBottom[x];
        xBridge = x;
      }
    }
    if (xBridge < 0) {
      frontCanvasCache.set(cacheKey, null);
      return null;
    }

    const relBridge = (xBridge - fgMinX) / Math.max(1, fgW);
    if (relBridge >= 0.43 && relBridge <= 0.57) {
      for (let i = 0; i < w * h; i++) {
        if (!fgMask[i]) {
          const o = i * 4;
          data[o] = 255;
          data[o + 1] = 255;
          data[o + 2] = 255;
          data[o + 3] = 255;
        }
      }
      sctx.putImageData(imgData, 0, 0);
      frontCanvasCache.set(cacheKey, srcCanvas);
      return srcCanvas;
    }

    const rimExitThresholdY = yBridgeBottom + (deepRightY - yBridgeBottom) * 0.24;
    xRightRim = deepRightX;
    for (let x = deepRightX; x <= Math.min(fgMaxX, xBridge + Math.round(fgW * 0.48)); x++) {
      if (smoothBottom[x] < rimExitThresholdY) break;
      xRightRim = x;
    }
    const lensSpan = xRightRim - xBridge;
    if (lensSpan < fgW * 0.15 || lensSpan > fgW * 0.54) {
      frontCanvasCache.set(cacheKey, null);
      return null;
    }
    xRightCut = Math.min(fgMaxX, xRightRim + Math.max(4, Math.round(lensSpan * 0.06)));
  }

  const lensSpan = xRightRim - xBridge;
  if (lensSpan < fgW * 0.14 || lensSpan > fgW * 0.56) {
    frontCanvasCache.set(cacheKey, null);
    return null;
  }

  // 4. Isolate ONLY the connected front-rim half inside [xBridge, xRightCut]
  //    scanning UP from inside the right lens to find the exact front brow top (blocking the floating back temple!)
  const keepMask = new Uint8Array(w * h);
  const seedX = Math.min(xRightRim - 2, Math.max(xBridge + 4, deepRightX));
  let seedY = colMaxY[seedX];
  while (seedY > fgMinY && !fgMask[seedY * w + seedX]) seedY--;

  if (seedY <= fgMinY) {
    frontCanvasCache.set(cacheKey, null);
    return null;
  }

  let minBrowTop = seedY;
  const scanStartX = rightHole
    ? Math.max(xBridge + 2, rightHole.minX)
    : Math.max(xBridge + 3, Math.round(xBridge + lensSpan * 0.12));
  const scanEndX = rightHole
    ? Math.min(xRightRim - 1, rightHole.maxX)
    : Math.min(xRightRim - 2, Math.round(xRightRim - lensSpan * 0.04));

  for (let x = scanStartX; x <= scanEndX; x += 2) {
    let colStartY = rightHole ? Math.round(rightHole.cy) : colMaxY[x];
    if (!rightHole && colStartY < yBridgeBottom) continue;
    while (colStartY > fgMinY && !fgMask[colStartY * w + x]) colStartY--;
    if (colStartY <= fgMinY) continue;
    let colTop = colStartY;
    for (let y = colStartY; y >= fgMinY; y--) {
      if (!fgMask[y * w + x]) {
        colTop = y + 1;
        break;
      }
    }
    if (colTop < minBrowTop && colTop > seedY - fgH * 0.72) {
      minBrowTop = colTop;
    }
  }
  const maxAllowedTopY = Math.max(fgMinY, minBrowTop - 4);

  let kh = 0;
  let kt = 0;
  const startIdx = seedY * w + seedX;
  keepMask[startIdx] = 1;
  queue[kt++] = startIdx;

  while (kh < kt) {
    const cur = queue[kh++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const nbs = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];
    for (const [nx, ny] of nbs) {
      if (nx < xBridge || nx > xRightCut || ny < maxAllowedTopY || ny > fgMaxY) continue;
      const ni = ny * w + nx;
      if (!fgMask[ni] || keepMask[ni]) continue;
      keepMask[ni] = 1;
      queue[kt++] = ni;
    }
  }

  // Tight vertical bounds of isolated right half
  let rMinY = h;
  let rMaxY = 0;
  for (let y = maxAllowedTopY; y <= fgMaxY; y++) {
    for (let x = xBridge; x <= xRightCut; x++) {
      if (keepMask[y * w + x]) {
        if (y < rMinY) rMinY = y;
        if (y > rMaxY) rMaxY = y;
      }
    }
  }

  const rawHalfW = xRightCut - xBridge + 1;
  const rawHalfH = rMaxY - rMinY + 1;
  if (rawHalfW < 28 || rawHalfH < 24) {
    frontCanvasCache.set(cacheKey, null);
    return null;
  }

  // 5. Build isolated right-half canvas AND cleanly shave protruding 3/4 interior nasal depth-wall!
  //    In a 3/4 view, the inner side of the right lens shows the thick 3D depth-wall / nose-pad shelf
  //    jutting rightward into the lens cavity. Trimming ONLY that interior overhang back to true front
  //    rim thickness (`tRimEstimate`) makes the mirrored 0° front bridge look razor-sleek & authentic!
  const halfCanvas = document.createElement('canvas');
  halfCanvas.width = rawHalfW;
  halfCanvas.height = rawHalfH;
  const hctx = halfCanvas.getContext('2d');
  const halfImg = hctx.createImageData(rawHalfW, rawHalfH);
  const hd = halfImg.data;

  // Precompute per-row nasal inner-wall shave threshold (only below the bridge bar)
  const shaveLimitX = new Int32Array(rawHalfH).fill(-1);
  const holeStartXPerRow = new Int32Array(rawHalfH).fill(-1);

  if (rightHole && rightHoleMask) {
    // Allow slightly thicker bridge-to-rim fillet near top of nose cutout, tapering to exact front rim thickness
    const bridgeStartRow = Math.max(0, Math.round(yBridgeBottom - rMinY) + 2);
    const maxNasalWall = Math.max(3, Math.round(tRimEstimate * 1.15));

    for (let y = bridgeStartRow; y < rawHalfH; y++) {
      const sy = rMinY + y;
      if (sy > rightHole.maxY - Math.round(tRimEstimate * 0.5)) break;

      // Find leftmost kept frame pixel on this row (outer edge of nasal keyhole cutout)
      let xOuter = -1;
      for (let x = 0; x < rawHalfW; x++) {
        if (keepMask[sy * w + (xBridge + x)]) {
          xOuter = x;
          break;
        }
      }
      if (xOuter < 0) continue;

      // Find where the enclosed right lens glass starts on this row
      let xHoleStart = -1;
      const searchEnd = Math.min(rawHalfW - 1, Math.round(rightHole.cx - xBridge));
      for (let x = xOuter + 1; x <= searchEnd; x++) {
        if (rightHoleMask[sy * w + (xBridge + x)]) {
          xHoleStart = x;
          break;
        }
      }
      if (xHoleStart < 0) continue;

      // Smoothly transition from bridge fillet down to sleek front rim thickness over 10px
      const rowsBelowBridge = y - bridgeStartRow;
      const filletExtra = Math.round(Math.max(0, 1 - rowsBelowBridge / 10) * Math.max(2, tRimEstimate * 0.35));
      const allowedWall = maxNasalWall + filletExtra;
      const actualWall = xHoleStart - xOuter;

      if (actualWall > allowedWall + 2) {
        shaveLimitX[y] = xOuter + allowedWall;
        holeStartXPerRow[y] = xHoleStart;
      }
    }
  }

  for (let y = 0; y < rawHalfH; y++) {
    const sy = rMinY + y;
    const shaveX = shaveLimitX[y];
    const holeX = holeStartXPerRow[y];

    for (let x = 0; x < rawHalfW; x++) {
      const sx = xBridge + x;
      const dstO = (y * rawHalfW + x) * 4;

      if (keepMask[sy * w + sx]) {
        // Trim protruding 3D inner nasal sidewall cleanly back to clear white lens interior
        if (shaveX >= 0 && x > shaveX && x < holeX) {
          // 1.5px anti-aliased feather right along the trimmed inner rim edge
          if (x === shaveX + 1) {
            const srcO = (sy * w + sx) * 4;
            hd[dstO] = Math.round(data[srcO] * 0.45 + 255 * 0.55);
            hd[dstO + 1] = Math.round(data[srcO + 1] * 0.45 + 255 * 0.55);
            hd[dstO + 2] = Math.round(data[srcO + 2] * 0.45 + 255 * 0.55);
            hd[dstO + 3] = 255;
          } else {
            hd[dstO] = 255;
            hd[dstO + 1] = 255;
            hd[dstO + 2] = 255;
            hd[dstO + 3] = 255;
          }
          continue;
        }

        const srcO = (sy * w + sx) * 4;
        hd[dstO] = data[srcO];
        hd[dstO + 1] = data[srcO + 1];
        hd[dstO + 2] = data[srcO + 2];
        hd[dstO + 3] = 255;
      } else {
        hd[dstO] = 255;
        hd[dstO + 1] = 255;
        hd[dstO + 2] = 255;
        hd[dstO + 3] = 255;
      }
    }
  }
  hctx.putImageData(halfImg, 0, 0);

  // 6. Compute true 3/4 horizontal de-foreshortening calibrated to authentic optical front aspect ratio
  const rawSymAspect = (rawHalfW * 2) / Math.max(1, rawHalfH);
  const aspectRange = getTargetAspectRange(styleKey);
  // Natural 3/4 (~26–30°) de-foreshortening is ~1.18–1.28x horizontally
  let stretchX = 1.2;
  const projectedAspect = rawSymAspect * stretchX;
  if (projectedAspect < aspectRange.min) {
    stretchX = clamp(aspectRange.ideal / Math.max(0.5, rawSymAspect), 1.12, 1.38);
  } else if (projectedAspect > aspectRange.max) {
    stretchX = clamp(aspectRange.max / Math.max(0.5, rawSymAspect), 1.04, 1.28);
  }

  const shearY = measuredTilt;
  const outHalfW = Math.round(rawHalfW * stretchX);
  const padX = 20;
  const padY = 26;
  const outW = outHalfW * 2 + padX * 2;
  const outH = rawHalfH + padY * 2;
  const centerX = Math.floor(outW / 2);

  const symCanvas = document.createElement('canvas');
  symCanvas.width = outW;
  symCanvas.height = outH;
  const ctx = symCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const shiftY = padY + Math.round(rawHalfW * Math.abs(shearY) * 0.55);

  // Right half (bridge -> viewer-right hinge)
  ctx.save();
  ctx.translate(centerX, shiftY);
  ctx.transform(stretchX, shearY, 0, 1, 0, 0);
  ctx.drawImage(halfCanvas, 0, 0);
  ctx.restore();

  // Exact horizontal mirror for left half (viewer-left hinge <- bridge)
  ctx.save();
  ctx.translate(centerX, shiftY);
  ctx.scale(-1, 1);
  ctx.transform(stretchX, shearY, 0, 1, 0, 0);
  ctx.drawImage(halfCanvas, 0, 0);
  ctx.restore();

  frontCanvasCache.set(cacheKey, symCanvas);
  return symCanvas;
}

/**
 * Converts a straight-on 0° white-background studio eyewear canvas/image into a tightly cropped,
 * halo-free transparent RGBA Canvas sprite with:
 *  - White-matte de-fringing so frame edges melt cleanly onto human skin
 *  - Preserved 3D studio bevel specular highlights across ALL finishes (even Matte Black!)
 *  - Realistic subtle curved optical glass window reflection inside ONLY enclosed lens holes
 */
function buildTransparentSprite(
  sourceEl,
  { colorHex, isSun, isWire, isDefaultColor, isRealPhoto = false, lensPreview = 'none' }
) {
  const w = sourceEl.naturalWidth || sourceEl.width;
  const h = sourceEl.naturalHeight || sourceEl.height;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(sourceEl, 0, 0);

  const imageData = sctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // 1. Border flood-fill to cleanly identify exterior white studio background (never enters sealed lens holes)
  const bgMask = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const bgLumThreshold = isRealPhoto ? 0.955 : 0.89;
  const bgSatThreshold = isRealPhoto ? 0.05 : 0.14;

  const enqueueIfWhite = (x, y) => {
    const idx = y * w + x;
    if (bgMask[idx]) return;
    const o = idx * 4;
    const r = data[o] / 255;
    const g = data[o + 1] / 255;
    const b = data[o + 2] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    if (lum > bgLumThreshold && sat <= bgSatThreshold) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueueIfWhite(x, 0);
    enqueueIfWhite(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueueIfWhite(0, y);
    enqueueIfWhite(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cx > 0) enqueueIfWhite(cx - 1, cy);
    if (cx < w - 1) enqueueIfWhite(cx + 1, cy);
    if (cy > 0) enqueueIfWhite(cx, cy - 1);
    if (cy < h - 1) enqueueIfWhite(cx, cy + 1);
  }

  // 2. Measure frame dynamic luminance range + tight bounding box of the glasses
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let minLum = 0.85;
  let maxFrameLum = 0.15;
  const boundLumCut = isRealPhoto ? 0.945 : 0.88;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bgMask[p]) continue;
      const i = p * 4;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      if (lum < boundLumCut || (isRealPhoto && sat > 0.06)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (!isSun || lum < 0.24) {
          if (lum < minLum) minLum = lum;
          if (lum > maxFrameLum) maxFrameLum = lum;
        }
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = w - 1;
    maxY = h - 1;
  }

  const span = Math.max(0.18, Math.min(0.68, maxFrameLum - minLum));
  const target = hexToRgb01(colorHex);
  const targetLum = 0.299 * target.r + 0.587 * target.g + 0.114 * target.b;
  const isDarkTarget = targetLum < 0.22;
  const lensStyle = !isSun ? getLensPreviewStyle(lensPreview) : null;
  const boxW = Math.max(1, maxX - minX + 1);
  const boxH = Math.max(1, maxY - minY + 1);

  // 2b. For sunglasses, protect polarized lens interiors via BFS from lens centers
  let sunLensMask = null;
  if (isSun) {
    sunLensMask = new Uint8Array(w * h);
    const seeds = [
      { x: Math.round(minX + boxW * 0.27), y: Math.round(minY + boxH * 0.52) },
      { x: Math.round(minX + boxW * 0.73), y: Math.round(minY + boxH * 0.52) },
    ];
    const rxPx = boxW * 0.21;
    const ryPx = boxH * 0.4;
    const lQueue = new Int32Array(w * h);

    for (const s of seeds) {
      const sIdx = s.y * w + s.x;
      if (bgMask[sIdx] || sunLensMask[sIdx]) continue;
      let sr = 0,
        sg = 0,
        sb = 0,
        cnt = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const pi = ((s.y + dy) * w + (s.x + dx)) * 4;
          sr += data[pi];
          sg += data[pi + 1];
          sb += data[pi + 2];
          cnt++;
        }
      }
      sr /= cnt;
      sg /= cnt;
      sb /= cnt;

      let lh = 0,
        lt = 0;
      sunLensMask[sIdx] = 1;
      lQueue[lt++] = sIdx;
      while (lh < lt) {
        const cur = lQueue[lh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        const co = cur * 4;
        const cr = data[co],
          cg = data[co + 1],
          cb = data[co + 2];
        const nbs = [
          [cx - 1, cy],
          [cx + 1, cy],
          [cx, cy - 1],
          [cx, cy + 1],
        ];
        for (const [qx, qy] of nbs) {
          if (qx < minX || qx > maxX || qy < minY || qy > maxY) continue;
          const edx = (qx - s.x) / rxPx;
          const edy = (qy - s.y) / ryPx;
          if (edx * edx + edy * edy > 1.0) continue;
          const ni = qy * w + qx;
          if (bgMask[ni] || sunLensMask[ni]) continue;
          const no = ni * 4;
          const nr = data[no],
            ng = data[no + 1],
            nb = data[no + 2];
          const step = Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb);
          const dist = Math.hypot(nr - sr, ng - sg, nb - sb);
          if (step < 34 && dist < 64) {
            sunLensMask[ni] = 1;
            lQueue[lt++] = ni;
          }
        }
      }
    }
  }

  // 3. Apply halo-free RGBA transparency, white-matte de-fringing, realistic 3D highlights & curved optical glass sheen
  const clearLensLumCut = isRealPhoto ? 0.946 : 0.915;
  let glassSumY = 0;
  let glassCnt = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      let r = data[i] / 255;
      let g = data[i + 1] / 255;
      let b = data[i + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

      if (bgMask[p]) {
        data[i + 3] = 0;
        continue;
      }

      if (!isSun) {
        const isClearGlass = lum >= clearLensLumCut && (!isRealPhoto || sat < 0.045);
        if (isClearGlass) {
          glassSumY += y;
          glassCnt++;
          const nx = (x - minX) / boxW;
          const ny = (y - minY) / boxH;
          // Local horizontal coordinate inside whichever lens (left 0..0.5, right 0.5..1.0)
          const lensU = nx < 0.5 ? nx * 2 : (nx - 0.5) * 2;

          if (lensStyle) {
            const diag = Math.abs(lensU - 0.36 - ny * 0.44);
            const sheen = Math.max(0, 1 - diag / 0.18) * lensStyle.sheenStrength;
            const grad = lensStyle.isDarkTint ? 0.88 + 0.22 * (1 - ny) : 1;
            data[i] = Math.min(255, Math.round(lensStyle.r * (1 - sheen) + lensStyle.sheenR * sheen));
            data[i + 1] = Math.min(255, Math.round(lensStyle.g * (1 - sheen) + lensStyle.sheenG * sheen));
            data[i + 2] = Math.min(255, Math.round(lensStyle.b * (1 - sheen) + lensStyle.sheenB * sheen));
            data[i + 3] = Math.min(225, Math.round(lensStyle.arAlpha * grad + sheen * 68));
          } else {
            // Subtle photorealistic anti-reflective curved glass window reflection (eyes stay 100% clear!)
            const band1 = Math.max(0, 1 - Math.abs(lensU - 0.28 - ny * 0.52) / 0.16);
            const band2 = Math.max(0, 1 - Math.abs(lensU - 0.58 - ny * 0.48) / 0.075);
            const topEdgeGlint = Math.max(0, 1 - ny / 0.24) * 0.35;
            const reflection = band1 * band1 * 0.62 + band2 * band2 * 0.36 + topEdgeGlint * 0.25;
            // Subtle AR green/aqua optical reflection tint on pure white glass specular
            data[i] = Math.min(255, Math.round(234 + reflection * 21));
            data[i + 1] = Math.min(255, Math.round(248 + reflection * 7));
            data[i + 2] = Math.min(255, Math.round(249 + reflection * 6));
            data[i + 3] = Math.min(46, Math.round(6 + reflection * 34));
          }
          continue;
        }

        // Smooth edge opacity (preserves crystal translucent acetate & fine wire rims cleanly)
        let edgeAlpha;
        if (isRealPhoto) {
          const darknessAlpha = 1 - smoothstep(0.74, clearLensLumCut, lum);
          const colorAlpha = Math.min(1, sat * 4.5);
          edgeAlpha = Math.min(1, Math.max(darknessAlpha, colorAlpha * 0.88));
        } else {
          edgeAlpha = 1 - smoothstep(0.84, 0.915, lum);
        }

        // Un-matte white studio background along anti-aliased border pixels -> ZERO chalky white halo on skin!
        if (edgeAlpha > 0.04 && edgeAlpha < 0.97) {
          const denom = Math.max(0.24, edgeAlpha);
          r = clamp((r - (1 - edgeAlpha)) / denom, 0, 1);
          g = clamp((g - (1 - edgeAlpha)) / denom, 0, 1);
          b = clamp((b - (1 - edgeAlpha)) / denom, 0, 1);
        }

        if (isDefaultColor) {
          // Slightly deepen pale crystal rims against human skin so translucent frames read naturally
          if (isRealPhoto && lum > 0.7 && edgeAlpha > 0.16) {
            r *= 0.93;
            g *= 0.93;
            b *= 0.93;
          }
          data[i] = Math.round(r * 255);
          data[i + 1] = Math.round(g * 255);
          data[i + 2] = Math.round(b * 255);
          data[i + 3] = Math.round(edgeAlpha * 255);
        } else {
          const isHingeHighlight = !isRealPhoto && lum > 0.78 && sat < 0.12 && !isWire;
          if (!isHingeHighlight && edgeAlpha > 0.06) {
            const t = clamp((lum - minLum) / span, 0, 1);
            // Physically inspired 3D acetate/metal shading: rich core + crisp studio bevel highlight
            const diffuse = isDarkTarget ? 0.48 + 0.95 * t : 0.46 + 0.84 * t;
            const specCurve = Math.pow(smoothstep(0.56, 0.98, t), 1.65);
            const specular = specCurve * (isDarkTarget ? 0.34 : 0.42);

            // Subtle upper-brow directional studio light gradient for authentic 3D depth
            const ny = (y - minY) / boxH;
            const topLight = (1 - ny) * 0.045;

            data[i] = Math.round(clamp(target.r * diffuse + specular * 0.96 + topLight, 0, 1) * 255);
            data[i + 1] = Math.round(clamp(target.g * diffuse + specular * 0.98 + topLight, 0, 1) * 255);
            data[i + 2] = Math.round(clamp(target.b * diffuse + specular * 1.0 + topLight, 0, 1) * 255);
            // Boost alpha slightly on recolored pale crystal frames so Midnight Navy / Tortoise looks solid & crisp
            data[i + 3] = Math.round(
              (isRealPhoto && edgeAlpha > 0.14 ? Math.min(1, Math.pow(edgeAlpha, 0.74)) : edgeAlpha) * 255
            );
          } else {
            data[i] = Math.round(r * 255);
            data[i + 1] = Math.round(g * 255);
            data[i + 2] = Math.round(b * 255);
            data[i + 3] = Math.round(edgeAlpha * 255);
          }
        }
      } else {
        if (lum >= 0.945 && sat < 0.05) {
          data[i + 3] = 0;
          continue;
        }
        if (sunLensMask && sunLensMask[p]) {
          glassSumY += y;
          glassCnt++;
          data[i + 3] = 214;
          continue;
        }
        const edgeAlpha = 1 - smoothstep(0.84, 0.945, lum);
        if (edgeAlpha > 0.04 && edgeAlpha < 0.97) {
          const denom = Math.max(0.24, edgeAlpha);
          r = clamp((r - (1 - edgeAlpha)) / denom, 0, 1);
          g = clamp((g - (1 - edgeAlpha)) / denom, 0, 1);
          b = clamp((b - (1 - edgeAlpha)) / denom, 0, 1);
        }
        data[i + 3] = Math.round(edgeAlpha * 255);

        const isSilverPin = lum > 0.68 && sat < 0.14;
        if (!isDefaultColor && !isSilverPin && edgeAlpha > 0.08) {
          const t = clamp((lum - minLum) / span, 0, 1);
          const diffuse = 0.48 + 0.88 * t;
          const specular = Math.pow(smoothstep(0.58, 0.98, t), 1.6) * 0.4;
          data[i] = Math.round(clamp(target.r * diffuse + specular, 0, 1) * 255);
          data[i + 1] = Math.round(clamp(target.g * diffuse + specular, 0, 1) * 255);
          data[i + 2] = Math.round(clamp(target.b * diffuse + specular, 0, 1) * 255);
        } else {
          data[i] = Math.round(r * 255);
          data[i + 1] = Math.round(g * 255);
          data[i + 2] = Math.round(b * 255);
        }
      }
    }
  }

  sctx.putImageData(imageData, 0, 0);

  // 4. Tightly crop to actual glasses bounding box (+2px padding) so face scaling is mathematically exact
  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  cropped.getContext('2d').drawImage(srcCanvas, cx0, cy0, cw, ch, 0, 0, cw, ch);

  const lensCenterYNorm =
    glassCnt > 30 ? clamp((glassSumY / glassCnt - cy0) / Math.max(1, ch), 0.38, 0.56) : 0.47;

  return {
    canvas: cropped,
    width: cw,
    height: ch,
    aspect: cw / Math.max(1, ch),
    lensCenterYNorm,
  };
}

function getSpriteMeta(frame, variant = null, lensPreview = 'none') {
  const { assetUrl, fallbackUrl, isRealProductPhoto, styleKey } = resolveTryOnAsset(frame, variant);
  const colorHex = (variant?.color_hex || frame.tryon_color_hex || '#191C1F').toLowerCase();
  const colorName = (variant?.color_name || '').toLowerCase();
  const isSun =
    frame.product_type === 'sunglasses' ||
    styleKey.startsWith('sun-') ||
    String(frame.name || '')
      .toLowerCase()
      .includes('polarized');
  const isWire = styleKey === 'round' || styleKey === 'aviator' || styleKey === 'rimless';
  const isDefaultSwatch = !variant || Boolean(variant.is_default);
  const isDefaultColor = isRealProductPhoto && isDefaultSwatch;
  const normalizedLens = isSun ? 'none' : lensPreview || 'none';
  const key = `v3|${assetUrl}|${styleKey}|${colorHex}|${isDefaultColor ? 'orig' : 'tint'}|${isWire ? 'w' : 'f'}|${isSun ? 's' : 'o'}|${normalizedLens}`;

  return {
    assetUrl,
    fallbackUrl,
    isRealProductPhoto,
    styleKey,
    colorHex,
    colorName,
    isSun,
    isWire,
    isDefaultColor,
    normalizedLens,
    key,
  };
}

/**
 * Ensures the transparent photorealistic eyewear sprite for a given frame + color is ready in cache.
 */
export async function preloadEyewearSprite(frame, variant = null, lensPreview = 'none') {
  if (!frame) return null;
  const meta = getSpriteMeta(frame, variant, lensPreview);
  if (spriteCache.has(meta.key)) return spriteCache.get(meta.key);

  let sourceEl = null;
  let usedRealPhoto = false;

  if (meta.isRealProductPhoto) {
    try {
      const rawImg = await loadBaseImage(meta.assetUrl);
      const extracted = extractSymmetricFrontCanvas(rawImg, meta.assetUrl, meta.styleKey);
      if (extracted) {
        sourceEl = extracted;
        usedRealPhoto = true;
      }
    } catch {
      // Gracefully fall back below
    }
  }

  if (!sourceEl) {
    sourceEl = await loadBaseImage(meta.fallbackUrl);
    usedRealPhoto = false;
  }

  const sprite = buildTransparentSprite(sourceEl, {
    colorHex: meta.colorHex,
    isSun: meta.isSun,
    isWire: meta.isWire,
    isDefaultColor: usedRealPhoto ? meta.isDefaultColor : false,
    isRealPhoto: usedRealPhoto,
    lensPreview: meta.normalizedLens,
  });

  spriteCache.set(meta.key, sprite);
  return sprite;
}

function getCachedSprite(frame, variant = null, lensPreview = 'none') {
  if (!frame) return null;
  const meta = getSpriteMeta(frame, variant, lensPreview);
  return spriteCache.get(meta.key) || null;
}

/**
 * Velocity-adaptive smoothing: rock-steady when still, instant snap when turning head.
 */
export function smoothFacePose(prev, next) {
  if (!next) return null;
  if (!prev) return next;

  const movePx = Math.hypot(next.bridgeX - prev.bridgeX, next.bridgeY - prev.bridgeY);
  const alpha = Math.min(0.76, Math.max(0.24, 0.22 + movePx * 0.028));

  const lerp = (a, b) => a + (b - a) * alpha;
  const lerpPt = (p1, p2) => (p1 && p2 ? { x: lerp(p1.x, p2.x), y: lerp(p1.y, p2.y) } : p2);

  return {
    ...next,
    bridgeX: lerp(prev.bridgeX, next.bridgeX),
    bridgeY: lerp(prev.bridgeY, next.bridgeY),
    midEyesY: lerp(prev.midEyesY ?? prev.bridgeY, next.midEyesY ?? next.bridgeY),
    eyebrowBottomY: lerp(
      prev.eyebrowBottomY ?? prev.bridgeY,
      next.eyebrowBottomY ?? next.bridgeY
    ),
    eyeDist: lerp(prev.eyeDist, next.eyeDist),
    outerSpanPx: lerp(prev.outerSpanPx ?? prev.eyeDist, next.outerSpanPx ?? next.eyeDist),
    faceWidthPx: lerp(prev.faceWidthPx, next.faceWidthPx),
    rollRad: lerp(prev.rollRad, next.rollRad),
    yawRatio: lerp(prev.yawRatio, next.yawRatio),
    pitchRatio: lerp(prev.pitchRatio, next.pitchRatio),
    leftEar: lerpPt(prev.leftEar, next.leftEar),
    rightEar: lerpPt(prev.rightEar, next.rightEar),
  };
}

/**
 * Extracts accurate 3D anatomical pose (eyes, lower eyebrows, nose bridge, temples) from MediaPipe's 468-point Face Landmarker.
 */
export function computeFacePose(landmarks, width, height, mirrored = true) {
  if (!landmarks || landmarks.length < 455) return null;

  const pt = (idx) => {
    const lm = landmarks[idx];
    return {
      x: (mirrored ? 1 - lm.x : lm.x) * width,
      y: lm.y * height,
      z: lm.z || 0,
    };
  };

  const leftOuter = pt(33);
  const leftInner = pt(133);
  const rightInner = pt(362);
  const rightOuter = pt(263);

  const eyeLeftRaw =
    landmarks.length > 473
      ? pt(468)
      : { x: (leftOuter.x + leftInner.x) / 2, y: (leftOuter.y + leftInner.y) / 2, z: leftOuter.z };
  const eyeRightRaw =
    landmarks.length > 473
      ? pt(473)
      : { x: (rightOuter.x + rightInner.x) / 2, y: (rightOuter.y + rightInner.y) / 2, z: rightOuter.z };

  const isSwapped = eyeLeftRaw.x > eyeRightRaw.x;
  const pLeft = isSwapped ? eyeRightRaw : eyeLeftRaw;
  const pRight = isSwapped ? eyeLeftRaw : eyeRightRaw;

  const glabella = pt(168);
  const noseBridge = pt(6);
  const noseTip = pt(1);
  const forehead = pt(10);
  const chin = pt(152);

  // Lower eyebrow margin landmarks (left: 55, 65, 52; right: 285, 295, 282) for accurate browbar seating
  const browPts = [55, 65, 52, 285, 295, 282].map(pt);
  const eyebrowBottomY = browPts.reduce((acc, p) => acc + p.y, 0) / browPts.length;

  const templeA = pt(127);
  const templeB = pt(356);
  const leftEar = templeA.x < templeB.x ? templeA : templeB;
  const rightEar = templeA.x < templeB.x ? templeB : templeA;

  const dx = pRight.x - pLeft.x;
  const dy = pRight.y - pLeft.y;
  const interPupilPx = Math.hypot(dx, dy);
  const outerSpanPx = Math.hypot(rightOuter.x - leftOuter.x, rightOuter.y - leftOuter.y);
  const faceWidthPx = Math.hypot(rightEar.x - leftEar.x, rightEar.y - leftEar.y);

  const rollRad = Math.atan2(dy, dx);

  const midEyesX = (pLeft.x + pRight.x) / 2;
  const midEyesY = (pLeft.y + pRight.y) / 2;
  const yawRatio = clamp((noseBridge.x - midEyesX) / Math.max(1, interPupilPx * 0.48), -0.85, 0.85);

  const faceHeightPx = Math.max(1, Math.hypot(chin.x - forehead.x, chin.y - forehead.y));
  const noseRel = (noseTip.y - midEyesY) / faceHeightPx;
  const pitchRatio = clamp((noseRel - 0.19) * 2.4, -0.45, 0.45);

  // Center eyewear horizontally over eyes + nose bridge
  const bridgeX = midEyesX * 0.65 + noseBridge.x * 0.35;
  const bridgeY = midEyesY * 0.78 + noseBridge.y * 0.22;

  const estPdMm =
    faceWidthPx > 24 ? clamp((interPupilPx / faceWidthPx) * 134, 55, 70) : 63;
  const fitTier = estPdMm < 60 ? 'Narrow' : estPdMm > 65.5 ? 'Wide' : 'Medium';

  return {
    bridgeX,
    bridgeY,
    midEyesY,
    eyebrowBottomY,
    eyeDist: Math.max(outerSpanPx, interPupilPx * 1.48),
    outerSpanPx,
    interPupilPx,
    faceWidthPx,
    estPdMm: Number(estPdMm.toFixed(1)),
    fitTier,
    rollRad,
    rollDeg: Number(((rollRad * 180) / Math.PI).toFixed(1)),
    yawRatio,
    yawDeg: Number((yawRatio * 48).toFixed(1)),
    pitchRatio,
    leftEar,
    rightEar,
    points: [pLeft, pRight, glabella, noseBridge, leftEar, rightEar],
  };
}

/**
 * Samples ambient skin brightness around the nose bridge / eye zone so the overlaid glasses
 * harmonize naturally with dim webcams or bright outdoor selfies.
 */
function sampleFaceAmbientBrightness(ctx, x, y, spanPx) {
  try {
    const r = Math.max(6, Math.round(spanPx * 0.25));
    const sx = Math.max(0, Math.round(x - r));
    const sy = Math.max(0, Math.round(y - r * 0.4));
    const sw = Math.min(ctx.canvas.width - sx, r * 2);
    const sh = Math.min(ctx.canvas.height - sy, Math.max(6, Math.round(r * 1.2)));
    if (sw < 4 || sh < 4) return 1.0;

    const img = ctx.getImageData(sx, sy, sw, sh).data;
    let sum = 0;
    let cnt = 0;
    const step = Math.max(4, Math.floor((sw * sh) / 36)) * 4;
    for (let i = 0; i < img.length; i += step) {
      sum += (0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]) / 255;
      cnt++;
    }
    if (!cnt) return 1.0;
    const avgLum = sum / cnt;
    return clamp(0.86 + (avgLum - 0.52) * 0.34, 0.82, 1.08);
  } catch {
    return 1.0;
  }
}

/**
 * Composites the photorealistic transparent studio eyewear sprite onto the face canvas
 * with anatomical sizing, eyebrow-aware vertical seating, face-adaptive exposure, warm-skin
 * contact shadows, and head-turn temple arms.
 */
export function drawTrackedEyewear(ctx, pose, frame, options = {}) {
  if (!pose || !frame) return;
  const {
    variant = null,
    scaleAdjust = 1.0,
    verticalOffsetPx = 0,
    showLandmarks = false,
    lensPreview = 'none',
  } = options;

  const sprite = getCachedSprite(frame, variant, lensPreview);
  if (!sprite) {
    preloadEyewearSprite(frame, variant, lensPreview).catch(() => {});
    return;
  }

  const frameColor = variant?.color_hex || frame.tryon_color_hex || '#191C1F';
  const yaw = pose.yawRatio || 0;
  const yawCos = Math.max(0.74, 1 - Math.abs(yaw) * 0.3);

  // Subtle physical width calibration from frame_width_mm (e.g. Kids 126mm vs Wide 144mm)
  const frameWidthMm = Number(frame?.frame_width_mm || 138);
  const mmFactor = clamp(frameWidthMm / 139, 0.92, 1.04);

  // Natural optical fit: spans ~90-94% of bizygomatic temple width (never protruding wildly past head)
  const baseFaceSpan = pose.outerSpanPx
    ? Math.min(pose.faceWidthPx * 0.94, Math.max(pose.outerSpanPx * 1.44, pose.faceWidthPx * 0.89))
    : pose.faceWidthPx * 0.92;

  const drawW = baseFaceSpan * mmFactor * scaleAdjust * yawCos;
  const drawH = (drawW / yawCos) / sprite.aspect;

  const eyeCenterY = pose.midEyesY ?? pose.bridgeY;
  const originX = pose.bridgeX;
  const originY = eyeCenterY + verticalOffsetPx + (pose.pitchRatio || 0) * drawH * 0.08;

  // Seat optical lens center cleanly over pupils (~42% from top edge), keeping top browbar just below eyebrows
  const lensRatio = sprite.lensCenterYNorm ?? 0.46;
  let drawTopY = -drawH * Math.max(0.39, Math.min(0.45, lensRatio - 0.03));

  if (pose.eyebrowBottomY != null) {
    const browRelY = pose.eyebrowBottomY - eyeCenterY;
    // Allow browbar to gently kiss the lower eyebrow edge, never riding high over the forehead
    const minTopY = browRelY - drawH * 0.035;
    if (drawTopY < minTopY) {
      drawTopY = drawTopY * 0.3 + minTopY * 0.7;
    }
  }

  // 1. Dynamic 3D Temple Arms — ONLY drawn smoothly behind hinges when head turns (zero awkward sticks on 0° selfies!)
  if (Math.abs(yaw) > 0.09) {
    const cosR = Math.cos(pose.rollRad);
    const sinR = Math.sin(pose.rollRad);
    const toScreen = (lx, ly) => ({
      x: originX + lx * cosR - ly * sinR,
      y: originY + lx * sinR + ly * cosR,
    });

    const hingeYRel = drawTopY + drawH * 0.24;
    const leftHinge = toScreen(-drawW * 0.48, hingeYRel);
    const rightHinge = toScreen(drawW * 0.48, hingeYRel);
    const armThick = Math.max(1.8, drawW * 0.018);

    const drawTemple = (hinge, earPt, vis) => {
      if (!earPt || vis <= 0.14) return;
      ctx.save();
      ctx.globalAlpha = vis;
      ctx.strokeStyle = shadeHex(frameColor, 0.74);
      ctx.lineWidth = armThick;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(32, 16, 10, 0.24)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.moveTo(hinge.x, hinge.y);
      ctx.quadraticCurveTo(
        (hinge.x + earPt.x) * 0.5,
        (hinge.y + earPt.y) * 0.5 - drawH * 0.05,
        earPt.x,
        earPt.y
      );
      ctx.stroke();
      ctx.restore();
    };

    const leftVis = clamp((yaw - 0.07) * 1.4, 0, 0.86);
    const rightVis = clamp((-yaw - 0.07) * 1.4, 0, 0.86);
    drawTemple(leftHinge, pose.leftEar, leftVis);
    drawTemple(rightHinge, pose.rightEar, rightVis);
  }

  // 2. Ambient face lighting match + Two-Pass Natural Warm-Skin Contact Shadow & Crisp Frame Composite
  const ambientBrightness = sampleFaceAmbientBrightness(ctx, originX, originY, pose.interPupilPx || drawW * 0.4);

  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(pose.rollRad);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Pass A: Soft warm-brown ambient occlusion shadow cast subtly below rims & nose bridge onto cheeks/skin
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.shadowColor = 'rgba(36, 16, 8, 0.55)';
  ctx.shadowBlur = Math.max(5, drawW * 0.036);
  ctx.shadowOffsetY = Math.max(3, drawH * 0.068);
  ctx.shadowOffsetX = -yaw * 3.5;
  ctx.drawImage(sprite.canvas, -drawW / 2, drawTopY + drawH * 0.015, drawW, drawH);
  ctx.restore();

  // Pass B: Crisp photorealistic eyewear sprite with tight nasal contact shadow & face-matched exposure
  ctx.save();
  if (typeof ctx.filter === 'string') {
    ctx.filter = `brightness(${ambientBrightness.toFixed(2)})`;
  }
  ctx.shadowColor = 'rgba(28, 12, 6, 0.26)';
  ctx.shadowBlur = Math.max(2.5, drawW * 0.014);
  ctx.shadowOffsetY = Math.max(1.5, drawH * 0.028);
  ctx.shadowOffsetX = -yaw * 1.5;
  ctx.drawImage(sprite.canvas, -drawW / 2, drawTopY, drawW, drawH);
  ctx.filter = 'none';
  ctx.restore();

  ctx.restore();

  // 3. Optional Landmark HUD
  if (showLandmarks && pose.points) {
    ctx.save();
    ctx.fillStyle = '#2dd4bf';
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pose.points[0].x, pose.points[0].y);
    ctx.lineTo(pose.points[1].x, pose.points[1].y);
    ctx.stroke();
    for (const pt of pose.points) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
