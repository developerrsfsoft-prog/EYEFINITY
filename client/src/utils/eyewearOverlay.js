/**
 * Photorealistic Real-Time AR Eyewear Engine driven by MediaPipe 468-Point Face Landmarks.
 *
 * Uses EACH SELECTED PRODUCT'S OWN REAL STUDIO PHOTOGRAPH (/assets/products/* or uploaded media):
 *  - Automatically detects whether the photo is already a 0° front view or a 3/4 angled studio shot.
 *  - For 3/4 angled studio shots, cleanly isolates the unobstructed viewer-right front half
 *    (zero open side temples, zero back-temple overlap, zero corner stickers), gently levels
 *    turntable tilt, and mirrors symmetrically across the nose bridge to produce an exact 0°
 *    front-elevation transparent RGBA sprite of THAT EXACT FRAME!
 *  - Preserves 100% real frame colors, crystal translucent acetate, gradients, metallic hinges,
 *    and polarized sun lenses on the default finish, and supports frame-only color swatch tinting
 *    plus live optical lens coating / photochromic previews.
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
  const styleKey = frame?.tryon_style_key || 'rectangle';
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
 * Extracts a clean, 0° straight-on symmetrical white-background front elevation canvas
 * directly from a 3/4 angled studio eyewear photograph (eliminating side temples, back-temple
 * arcs, and corner badges). If the image is already a symmetric 0° front view, returns it directly.
 */
function extractSymmetricFrontCanvas(img, cacheUrl) {
  if (frontCanvasCache.has(cacheUrl)) return frontCanvasCache.get(cacheUrl);

  const maxDim = 600;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || 600) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 600) * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(0, 0, w, h);
  sctx.drawImage(img, 0, 0, w, h);

  const imgData = sctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // 1. Exterior pure-white flood-fill (high threshold so crystal translucent frames stay sealed!)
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
    return minC >= 241 && maxC - minC <= 12;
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

  // 2. Keep ONLY the largest non-background connected component (drops "Unbreakables" / "2-5 Years" corner badges!)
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

  if (!bestComp || bestSize < w * h * 0.015) {
    frontCanvasCache.set(cacheUrl, null);
    return null;
  }

  // Build clean foreground mask of main eyewear object only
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

  // 3. Detect whether the photo is ALREADY a symmetric 0° front view vs 3/4 angled studio photo
  // In a 0° front view, the nasal bridge saddle is centered around fgMinX + 0.50 * fgW.
  // In a 3/4 angled photo (temples extending right), the bridge saddle sits around fgMinX + 0.24..0.38 * fgW.
  const searchL = Math.max(fgMinX + Math.round(fgW * 0.18), 1);
  const searchR = Math.min(fgMinX + Math.round(fgW * 0.62), w - 2);

  // Smooth colMaxY over a 5px window to ignore tiny nose-pad jags
  const smoothBottom = new Float32Array(w);
  for (let x = fgMinX; x <= fgMaxX; x++) {
    let sum = 0;
    let cnt = 0;
    for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx;
      if (nx >= fgMinX && nx <= fgMaxX && colMaxY[nx] >= 0) {
        sum += colMaxY[nx];
        cnt++;
      }
    }
    smoothBottom[x] = cnt ? sum / cnt : fgMinY;
  }

  // Find the two deep bottom peaks (left lens bottom & right lens bottom)
  // First find the deepest bottom overall (which is ALWAYS the closer right lens bottom!)
  let deepRightX = fgMinX + Math.round(fgW * 0.45);
  let deepRightY = -1;
  for (let x = fgMinX + Math.round(fgW * 0.25); x <= fgMinX + Math.round(fgW * 0.72); x++) {
    if (smoothBottom[x] > deepRightY) {
      deepRightY = smoothBottom[x];
      deepRightX = x;
    }
  }

  // Find the highest nose-bridge cutout (minimum smoothBottom) to the LEFT of deepRightX
  let xBridge = -1;
  let yBridgeBottom = h;
  const bridgeMinX = Math.max(fgMinX + Math.round(fgW * 0.18), searchL);
  const bridgeMaxX = Math.min(deepRightX - Math.round(fgW * 0.07), searchR);
  for (let x = bridgeMinX; x <= bridgeMaxX; x++) {
    if (colMaxY[x] >= 0 && smoothBottom[x] < yBridgeBottom) {
      yBridgeBottom = smoothBottom[x];
      xBridge = x;
    }
  }

  if (xBridge < 0) {
    frontCanvasCache.set(cacheUrl, null);
    return null;
  }

  const relBridge = (xBridge - fgMinX) / Math.max(1, fgW);

  // If the bridge is centered (0.43..0.57), this image is ALREADY a clean 0° front view!
  if (relBridge >= 0.43 && relBridge <= 0.57) {
    // Strip any floating badges by whitening non-fgMask pixels and return cleanly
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
    frontCanvasCache.set(cacheUrl, srcCanvas);
    return srcCanvas;
  }

  // 4. 3/4 Angled Studio Photo: Find exact outer edge of the viewer's right lens (xRightRim)
  // Right lens stays deep down (near deepRightY) and jumps sharply UP when it exits into the thin right temple!
  const rimExitThresholdY = yBridgeBottom + (deepRightY - yBridgeBottom) * 0.24;
  let xRightRim = deepRightX;
  for (let x = deepRightX; x <= Math.min(fgMaxX, xBridge + Math.round(fgW * 0.48)); x++) {
    if (smoothBottom[x] < rimExitThresholdY) {
      break;
    }
    xRightRim = x;
  }

  // Include a clean small hinge lug (~7% of lens width) without grabbing the long side temple arm
  const lensSpan = xRightRim - xBridge;
  if (lensSpan < fgW * 0.16 || lensSpan > fgW * 0.52) {
    frontCanvasCache.set(cacheUrl, null);
    return null;
  }
  const hingePad = Math.max(4, Math.round(lensSpan * 0.065));
  const xRightCut = Math.min(fgMaxX, xRightRim + hingePad);

  // 5. Isolate ONLY the connected front-rim half inside [xBridge, xRightCut], seeded from the
  //    bottom of the right lens! This completely eliminates the floating back-temple arc above!
  const keepMask = new Uint8Array(w * h);
  const seedX = Math.min(xRightRim - 2, Math.max(xBridge + 4, deepRightX));
  let seedY = colMaxY[seedX];
  while (seedY > fgMinY && !fgMask[seedY * w + seedX]) seedY--;

  if (seedY <= fgMinY) {
    frontCanvasCache.set(cacheUrl, null);
    return null;
  }

  // Also locate top of bridge at xBridge so if a back-temple barely touches near the upper-left corner,
  // we cap how high pixels can climb above the front brow bar.
  let yBridgeTop = h;
  for (let y = Math.max(fgMinY, Math.round(yBridgeBottom - fgH * 0.45)); y <= Math.round(yBridgeBottom); y++) {
    if (fgMask[y * w + xBridge]) {
      yBridgeTop = y;
      break;
    }
  }
  // Find the front brow top directly above deepRightX by scanning UP from deepRightY until pure white bgMask!
  let yRightLensTop = seedY;
  for (let y = seedY; y >= fgMinY; y--) {
    if (!fgMask[y * w + seedX]) {
      yRightLensTop = y + 1;
      break;
    }
  }
  // Allow modest cat-eye upsweep above yRightLensTop (~16% of lens height) while blocking high back-temple arcs
  const rightLensH = Math.max(20, seedY - yRightLensTop);
  const maxAllowedTopY = Math.max(fgMinY, Math.round(Math.min(yRightLensTop, yBridgeTop) - rightLensH * 0.24));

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

  // 5b. Column-wise browline clip: walking UP from the lens interior in each column x,
  //     the moment we hit exterior white (bgMask === 1) above the front brow rim, erase
  //     ANY pixels above it! This 100% eliminates stray back-temple arcs arching over eyebrows.
  const lensInteriorY = Math.round(yRightLensTop + rightLensH * 0.48);
  for (let x = xBridge; x <= xRightCut; x++) {
    // Walk up from lensInteriorY until we cross the front top brow rim and hit pure exterior white (bgMask === 1)
    let passedRim = false;
    let firstBgAboveRim = -1;
    // Start inside or just below the top brow bar (in case x is near the outer hinge lug)
    let startY = lensInteriorY;
    while (startY > fgMinY && !keepMask[startY * w + x]) startY--;
    if (startY <= fgMinY) continue;

    for (let y = startY; y >= maxAllowedTopY; y--) {
      const idx = y * w + x;
      const o = idx * 4;
      const lum = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
      if (keepMask[idx] && lum < 0.93) {
        passedRim = true;
      } else if (passedRim && (bgMask[idx] || !keepMask[idx])) {
        // Confirm at least 2 consecutive white/non-rim pixels so a tiny specular highlight inside the brow rim isn't clipped
        const idxUp = Math.max(0, y - 1) * w + x;
        if (bgMask[idxUp] || !keepMask[idxUp]) {
          firstBgAboveRim = y;
          break;
        }
      }
    }
    if (firstBgAboveRim > maxAllowedTopY) {
      for (let y = maxAllowedTopY; y <= firstBgAboveRim; y++) {
        keepMask[y * w + x] = 0;
      }
    }
  }

  // Also ensure the remaining kept pixels are a single connected component anchored to the right lens bottom
  // (removes any tiny detached temple corner specks)
  const cleanMask = new Uint8Array(w * h);
  let ch = 0;
  let ct = 0;
  if (keepMask[startIdx]) {
    cleanMask[startIdx] = 1;
    queue[ct++] = startIdx;
    while (ch < ct) {
      const cur = queue[ch++];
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
        if (!keepMask[ni] || cleanMask[ni]) continue;
        cleanMask[ni] = 1;
        queue[ct++] = ni;
      }
    }
    keepMask.set(cleanMask);
  }

  // Compute tight vertical bounds of the extracted right half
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
  if (rawHalfW < 30 || rawHalfH < 24) {
    frontCanvasCache.set(cacheUrl, null);
    return null;
  }

  // 6. Compose a clean isolated right-half canvas with white background, apply subtle
  //    studio-turntable vertical de-tilt (-0.032) & horizontal de-foreshortening (1.06x),
  //    then mirror symmetrically across the nose bridge centerline!
  const halfCanvas = document.createElement('canvas');
  halfCanvas.width = rawHalfW;
  halfCanvas.height = rawHalfH;
  const hctx = halfCanvas.getContext('2d');
  const halfImg = hctx.createImageData(rawHalfW, rawHalfH);
  const hd = halfImg.data;

  for (let y = 0; y < rawHalfH; y++) {
    const sy = rMinY + y;
    for (let x = 0; x < rawHalfW; x++) {
      const sx = xBridge + x;
      const dstO = (y * rawHalfW + x) * 4;
      if (keepMask[sy * w + sx]) {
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

  // Subtle horizontal stretch to undo ~18° 3/4 foreshortening + tiny upward counter-shear to level the turntable angle
  const stretchX = 1.07;
  const shearY = -0.042;
  const outHalfW = Math.round(rawHalfW * stretchX);
  const padX = 18;
  const padY = 22;
  const outW = outHalfW * 2 + padX * 2;
  const outH = rawHalfH + padY * 2;
  const centerX = Math.floor(outW / 2);

  const symCanvas = document.createElement('canvas');
  symCanvas.width = outW;
  symCanvas.height = outH;
  const ctx = symCanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  // Draw right half (bridge -> right hinge)
  ctx.save();
  ctx.translate(centerX, padY + Math.round(rawHalfW * Math.abs(shearY) * 0.5));
  ctx.transform(stretchX, shearY, 0, 1, 0, 0);
  ctx.drawImage(halfCanvas, 0, 0);
  ctx.restore();

  // Draw exact horizontal mirror for left half (left hinge <- bridge)
  ctx.save();
  ctx.translate(centerX, padY + Math.round(rawHalfW * Math.abs(shearY) * 0.5));
  ctx.scale(-1, 1);
  ctx.transform(stretchX, shearY, 0, 1, 0, 0);
  ctx.drawImage(halfCanvas, 0, 0);
  ctx.restore();

  frontCanvasCache.set(cacheUrl, symCanvas);
  return symCanvas;
}

/**
 * Converts a straight-on 0° white-background studio eyewear canvas/image into a tightly cropped,
 * halo-free transparent RGBA Canvas sprite.
 * When `isDefaultColor` is true (real product photo on its native finish), preserves 100% of
 * the authentic frame colors, translucent crystal acetate, gradients, and polarized sun lenses.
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

  // 1. Border flood-fill to cleanly identify exterior white studio background (never touches interior lens details)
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

  // 2. Measure frame dynamic luminance range + tight bounding box of the actual glasses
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
  const lensStyle = !isSun ? getLensPreviewStyle(lensPreview) : null;
  const boxW = Math.max(1, maxX - minX + 1);
  const boxH = Math.max(1, maxY - minY + 1);

  // 2b. For symmetrical front-view sunglasses, run BFS from the two lens centers so polarized lenses
  // keep their authentic dark/gradient tint and ONLY the outer frame rim recolors on non-default swatches!
  let sunLensMask = null;
  if (isSun) {
    sunLensMask = new Uint8Array(w * h);
    const seeds = [
      { x: Math.round(minX + boxW * 0.27), y: Math.round(minY + boxH * 0.54) },
      { x: Math.round(minX + boxW * 0.73), y: Math.round(minY + boxH * 0.54) },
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

  // 3. Apply crisp RGBA transparency + preserve authentic real-photo appearance (including crystal translucent rims!)
  const clearLensLumCut = isRealPhoto ? 0.948 : 0.915;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 4;
      const r = data[i] / 255;
      const g = data[i + 1] / 255;
      const b = data[i + 2] / 255;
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
          if (lensStyle) {
            const nx = (x - minX) / boxW;
            const ny = (y - minY) / boxH;
            const diag = Math.abs(((nx * 2) % 1) - 0.35 - ny * 0.45);
            const sheen = Math.max(0, 1 - diag / 0.18) * lensStyle.sheenStrength;
            const grad = lensStyle.isDarkTint ? 0.88 + 0.22 * (1 - ny) : 1;
            data[i] = Math.min(255, Math.round(lensStyle.r * (1 - sheen) + lensStyle.sheenR * sheen));
            data[i + 1] = Math.min(
              255,
              Math.round(lensStyle.g * (1 - sheen) + lensStyle.sheenG * sheen)
            );
            data[i + 2] = Math.min(
              255,
              Math.round(lensStyle.b * (1 - sheen) + lensStyle.sheenB * sheen)
            );
            data[i + 3] = Math.min(225, Math.round(lensStyle.arAlpha * grad + sheen * 65));
          } else {
            data[i] = 228;
            data[i + 1] = 246;
            data[i + 2] = 244;
            data[i + 3] = 10;
          }
          continue;
        }

        // For real crystal/translucent acetate & metallic wire photos, compute smooth natural translucency
        let edgeAlpha;
        if (isRealPhoto) {
          const darknessAlpha = 1 - smoothstep(0.76, clearLensLumCut, lum);
          const colorAlpha = Math.min(1, sat * 4.5);
          edgeAlpha = Math.min(1, Math.max(darknessAlpha, colorAlpha * 0.88));
          // Slightly deepen translucent crystal edges against skin so light frames read crisply
          if (isDefaultColor && lum > 0.72 && edgeAlpha > 0.18) {
            data[i] = Math.round(data[i] * 0.92);
            data[i + 1] = Math.round(data[i + 1] * 0.92);
            data[i + 2] = Math.round(data[i + 2] * 0.92);
          }
        } else {
          edgeAlpha = 1 - smoothstep(0.84, 0.915, lum);
        }
        data[i + 3] = Math.round(edgeAlpha * 255);

        const isHingeHighlight = !isRealPhoto && lum > 0.78 && sat < 0.12 && !isWire;

        if (!isDefaultColor && !isHingeHighlight && edgeAlpha > 0.08) {
          const t = Math.max(0, Math.min(1, (lum - minLum) / span));
          const shade = isRealPhoto ? 0.56 + 0.62 * t : 0.52 + 0.84 * t;
          const specular = t > 0.86 ? (t - 0.86) * (isRealPhoto ? 0.9 : 1.5) : 0;

          data[i] = Math.round(Math.min(1, target.r * shade + specular) * 255);
          data[i + 1] = Math.round(Math.min(1, target.g * shade + specular) * 255);
          data[i + 2] = Math.round(Math.min(1, target.b * shade + specular) * 255);
          // Boost alpha slightly on recolored pale crystal frames so Midnight Navy / Tortoise looks rich & uniform
          if (isRealPhoto && edgeAlpha > 0.14) {
            data[i + 3] = Math.round(Math.min(1, Math.pow(edgeAlpha, 0.72)) * 255);
          }
        }
      } else {
        if (lum >= 0.945 && sat < 0.05) {
          data[i + 3] = 0;
          continue;
        }
        if (sunLensMask && sunLensMask[p]) {
          // Natural semi-translucent polarized sunglass tint (~84% opacity so eyes subtly show through)
          data[i + 3] = 216;
          continue;
        }
        const edgeAlpha = 1 - smoothstep(0.84, 0.945, lum);
        data[i + 3] = Math.round(edgeAlpha * 255);

        const isSilverPin = lum > 0.68 && sat < 0.14;
        if (!isDefaultColor && !isSilverPin && edgeAlpha > 0.1) {
          const t = Math.max(0, Math.min(1, (lum - minLum) / span));
          const shade = 0.55 + 0.82 * t;
          const specular = t > 0.76 ? (t - 0.76) * 1.45 : 0;

          data[i] = Math.round(Math.min(1, target.r * shade + specular) * 255);
          data[i + 1] = Math.round(Math.min(1, target.g * shade + specular) * 255);
          data[i + 2] = Math.round(Math.min(1, target.b * shade + specular) * 255);
        }
      }
    }
  }

  sctx.putImageData(imageData, 0, 0);

  // 4. Tightly crop to actual glasses bounding box (+2px padding) so face scaling is 100% mathematically exact!
  const pad = 2;
  const cx0 = Math.max(0, minX - pad);
  const cy0 = Math.max(0, minY - pad);
  const cw = Math.min(w - cx0, maxX - minX + 1 + pad * 2);
  const ch = Math.min(h - cy0, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  cropped.getContext('2d').drawImage(srcCanvas, cx0, cy0, cw, ch, 0, 0, cw, ch);

  return { canvas: cropped, width: cw, height: ch, aspect: cw / Math.max(1, ch) };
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
  // On real product photos + default swatch, keep 100% authentic photo colors/gradients/crystal rim!
  const isDefaultColor = isRealProductPhoto && isDefaultSwatch;
  const normalizedLens = isSun ? 'none' : lensPreview || 'none';
  const key = `${assetUrl}|${colorHex}|${isDefaultColor ? 'orig' : 'tint'}|${isWire ? 'w' : 'f'}|${isSun ? 's' : 'o'}|${normalizedLens}`;

  return {
    assetUrl,
    fallbackUrl,
    isRealProductPhoto,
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
      const extracted = extractSymmetricFrontCanvas(rawImg, meta.assetUrl);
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
    eyeDist: lerp(prev.eyeDist, next.eyeDist),
    faceWidthPx: lerp(prev.faceWidthPx, next.faceWidthPx),
    rollRad: lerp(prev.rollRad, next.rollRad),
    yawRatio: lerp(prev.yawRatio, next.yawRatio),
    pitchRatio: lerp(prev.pitchRatio, next.pitchRatio),
    leftEar: lerpPt(prev.leftEar, next.leftEar),
    rightEar: lerpPt(prev.rightEar, next.rightEar),
  };
}

/**
 * Extracts accurate 3D anatomical pose from MediaPipe's 468-point Face Landmarker output.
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
  const yawRatio = Math.max(
    -0.85,
    Math.min(0.85, (noseBridge.x - midEyesX) / Math.max(1, interPupilPx * 0.48))
  );

  const faceHeightPx = Math.max(1, Math.hypot(chin.x - forehead.x, chin.y - forehead.y));
  const noseRel = (noseTip.y - midEyesY) / faceHeightPx;
  const pitchRatio = Math.max(-0.45, Math.min(0.45, (noseRel - 0.19) * 2.4));

  // Center eyewear accurately over the eyes & nasal bridge saddle
  const bridgeX = midEyesX * 0.68 + noseBridge.x * 0.32;
  const bridgeY = midEyesY * 0.72 + noseBridge.y * 0.28;

  // Estimate PD (mm) relative to anatomical bizygomatic face width
  const estPdMm =
    faceWidthPx > 24 ? Math.min(70, Math.max(55, (interPupilPx / faceWidthPx) * 134)) : 63;
  const fitTier = estPdMm < 60 ? 'Narrow' : estPdMm > 65.5 ? 'Wide' : 'Medium';

  return {
    bridgeX,
    bridgeY,
    eyeDist: Math.max(outerSpanPx, interPupilPx * 1.48),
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
 * Composites the photorealistic transparent studio eyewear sprite onto the face canvas
 * with 3D head-pose rotation, yaw perspective scaling, dynamic ear temples, and natural skin shadow.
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
  const yawCos = Math.max(0.72, 1 - Math.abs(yaw) * 0.32);

  // Proportion eyewear width naturally to actual temple-to-temple face width
  const drawW = pose.faceWidthPx * 1.03 * scaleAdjust * yawCos;
  const drawH = (drawW / yawCos) / sprite.aspect;

  const originX = pose.bridgeX;
  const originY = pose.bridgeY + verticalOffsetPx + (pose.pitchRatio || 0) * drawH * 0.08;

  // 1. Dynamic 3D Temple Arms projecting back toward MediaPipe ear landmarks on head turns
  const cosR = Math.cos(pose.rollRad);
  const sinR = Math.sin(pose.rollRad);
  const toScreen = (lx, ly) => ({
    x: originX + lx * cosR - ly * sinR,
    y: originY + lx * sinR + ly * cosR,
  });

  const leftHinge = toScreen(-drawW * 0.47, -drawH * 0.2);
  const rightHinge = toScreen(drawW * 0.47, -drawH * 0.2);
  const armThick = Math.max(2.0, drawW * 0.02);

  const drawTemple = (hinge, earPt, vis) => {
    if (!earPt || vis <= 0.12) return;
    ctx.save();
    ctx.globalAlpha = vis;
    ctx.strokeStyle = shadeHex(frameColor, 0.72);
    ctx.lineWidth = armThick;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.24)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.moveTo(hinge.x, hinge.y);
    ctx.quadraticCurveTo(
      (hinge.x + earPt.x) * 0.5,
      (hinge.y + earPt.y) * 0.5 - drawH * 0.06,
      earPt.x,
      earPt.y
    );
    ctx.stroke();
    ctx.restore();
  };

  const leftVis = Math.max(0, Math.min(0.88, 0.32 + yaw * 1.1));
  const rightVis = Math.max(0, Math.min(0.88, 0.32 - yaw * 1.1));
  drawTemple(leftHinge, pose.leftEar, leftVis);
  drawTemple(rightHinge, pose.rightEar, rightVis);

  // 2. Photorealistic Transparent Glasses Sprite + Natural Cheek/Nose Contact Shadow
  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(pose.rollRad);
  ctx.shadowColor = 'rgba(12, 16, 22, 0.30)';
  ctx.shadowBlur = Math.max(5, drawW * 0.036);
  ctx.shadowOffsetY = Math.max(2.5, drawH * 0.048);
  ctx.shadowOffsetX = -yaw * 4;

  // Offset vertical center slightly upward (~4% drawH) so optical centers align directly over pupils
  ctx.drawImage(sprite.canvas, -drawW / 2, -drawH * 0.46, drawW, drawH);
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
