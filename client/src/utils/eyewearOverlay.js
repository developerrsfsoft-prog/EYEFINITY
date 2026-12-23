/**
 * Photorealistic Real-Time AR Eyewear Engine driven by MediaPipe 468-Point Face Landmarks.
 *
 * Uses genuine straight-on 0° studio front-elevation eyewear photographs with automatic
 * pure-white-to-RGBA transparency extraction, frame-only color variant tinting (protecting
 * clear optical glass & polarized sun lenses), subtle skin cast shadows, and dynamic
 * 3D perspective temple arms anchored to MediaPipe ear landmarks.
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
    img.onerror = () => reject(new Error(`Failed to load AR eyewear asset: ${url}`));
    img.src = url;
  });
  rawImageCache.set(url, promise);
  return promise;
}

/**
 * Converts a straight-on white-background studio eyewear photo into a tightly cropped,
 * halo-free transparent RGBA Canvas sprite tinted cleanly to the chosen swatch color.
 */
function buildTransparentSprite(
  img,
  { colorHex, isSun, isWire, isDefaultColor, isTortoise, lensPreview = 'none' }
) {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(img, 0, 0);

  const imageData = sctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  // 1. Border flood-fill to cleanly identify exterior white studio background (never touches interior details)
  const bgMask = new Uint8Array(w * h); // 1 = exterior white background
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const enqueueIfWhite = (x, y) => {
    const idx = y * w + x;
    if (bgMask[idx]) return;
    const o = idx * 4;
    const lum = (0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]) / 255;
    if (lum > 0.89) {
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

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bgMask[p]) continue;
      const i = p * 4;
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      if (lum < 0.88) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        // Exclude sunglass grey lenses when measuring dark rim range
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
  // stay 100% pure, smooth dark glass and ONLY the outer frame rim changes color!
  let sunLensMask = null;
  if (isSun) {
    sunLensMask = new Uint8Array(w * h);
    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;
    const seeds = [
      { x: Math.round(minX + boxW * 0.27), y: Math.round(minY + boxH * 0.52) },
      { x: Math.round(minX + boxW * 0.73), y: Math.round(minY + boxH * 0.52) },
    ];
    const rxPx = boxW * 0.19;
    const ryPx = boxH * 0.38;
    const lQueue = new Int32Array(w * h);

    for (const s of seeds) {
      const sIdx = s.y * w + s.x;
      if (bgMask[sIdx] || sunLensMask[sIdx]) continue;
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const pi = ((s.y + dy) * w + (s.x + dx)) * 4;
          sr += data[pi];
          sg += data[pi + 1];
          sb += data[pi + 2];
          cnt++;
        }
      }
      sr /= cnt; sg /= cnt; sb /= cnt;

      let lh = 0, lt = 0;
      sunLensMask[sIdx] = 1;
      lQueue[lt++] = sIdx;
      while (lh < lt) {
        const cur = lQueue[lh++];
        const cx = cur % w;
        const cy = (cur - cx) / w;
        const co = cur * 4;
        const cr = data[co], cg = data[co + 1], cb = data[co + 2];
        const nbs = [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
        for (const [qx, qy] of nbs) {
          if (qx < minX || qx > maxX || qy < minY || qy > maxY) continue;
          const edx = (qx - s.x) / rxPx;
          const edy = (qy - s.y) / ryPx;
          if (edx * edx + edy * edy > 1.0) continue;
          const ni = qy * w + qx;
          if (bgMask[ni] || sunLensMask[ni]) continue;
          const no = ni * 4;
          const nr = data[no], ng = data[no + 1], nb = data[no + 2];
          const step = Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb);
          const dist = Math.hypot(nr - sr, ng - sg, nb - sb);
          if (step < 32 && dist < 44) {
            sunLensMask[ni] = 1;
            lQueue[lt++] = ni;
          }
        }
      }
    }
  }

  // 3. Apply crisp RGBA transparency + smooth frame-only recoloring (zero speckles!)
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
        if (lum >= 0.915) {
          if (lensStyle) {
            // Subtle diagonal optical glare band inside the lens glass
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
            data[i + 3] = Math.min(
              225,
              Math.round(lensStyle.arAlpha * grad + sheen * 65)
            );
          } else {
            data[i] = 228;
            data[i + 1] = 246;
            data[i + 2] = 244;
            data[i + 3] = 10;
          }
          continue;
        }
        const edgeAlpha = 1 - smoothstep(0.84, 0.915, lum);
        data[i + 3] = Math.round(edgeAlpha * 255);

        const isHingeHighlight = lum > 0.78 && sat < 0.12 && !isWire;

        if (!isDefaultColor && !isHingeHighlight && edgeAlpha > 0.08) {
          const t = Math.max(0, Math.min(1, (lum - minLum) / span));
          const shade = 0.52 + 0.84 * t;
          const specular = t > 0.78 ? (t - 0.78) * 1.5 : 0;

          data[i] = Math.round(Math.min(1, target.r * shade + specular) * 255);
          data[i + 1] = Math.round(Math.min(1, target.g * shade + specular) * 255);
          data[i + 2] = Math.round(Math.min(1, target.b * shade + specular) * 255);
        }
      } else {
        if (lum >= 0.93) {
          data[i + 3] = 0;
          continue;
        }
        if (sunLensMask && sunLensMask[p]) {
          // Pure, clean, natural polarized dark sunglass lens (~88% opacity)
          data[i + 3] = 226;
          continue;
        }
        const edgeAlpha = 1 - smoothstep(0.84, 0.93, lum);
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

  // 4. Tightly crop to actual glasses bounding box (+2px padding) so scaling is 100% mathematically exact!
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

/**
 * Ensures the transparent photorealistic eyewear sprite for a given frame + color is ready in cache.
 */
export async function preloadEyewearSprite(frame, variant = null, lensPreview = 'none') {
  if (!frame) return null;
  const styleKey = frame.tryon_style_key || 'rectangle';
  const assetUrl = FRONT_ASSET_MAP[styleKey] || FRONT_ASSET_MAP.rectangle;
  const colorHex = (variant?.color_hex || frame.tryon_color_hex || '#191C1F').toLowerCase();
  const colorName = (variant?.color_name || '').toLowerCase();
  const isSun = frame.product_type === 'sunglasses' || styleKey.startsWith('sun-');
  const isWire = styleKey === 'round' || styleKey === 'aviator' || styleKey === 'rimless';
  const isTortoise =
    !isWire &&
    (colorName.includes('tortoise') || colorName.includes('havana') || colorName.includes('amber'));
  const isDefaultColor = false;
  const normalizedLens = isSun ? 'none' : lensPreview || 'none';

  const key = `${assetUrl}|${colorHex}|${isTortoise ? 't' : 's'}|${isWire ? 'w' : 'f'}|${normalizedLens}`;
  if (spriteCache.has(key)) return spriteCache.get(key);

  const img = await loadBaseImage(assetUrl);
  const sprite = buildTransparentSprite(img, {
    colorHex,
    isSun,
    isWire,
    isDefaultColor,
    isTortoise,
    lensPreview: normalizedLens,
  });
  spriteCache.set(key, sprite);
  return sprite;
}

function getCachedSprite(frame, variant = null, lensPreview = 'none') {
  if (!frame) return null;
  const styleKey = frame.tryon_style_key || 'rectangle';
  const assetUrl = FRONT_ASSET_MAP[styleKey] || FRONT_ASSET_MAP.rectangle;
  const colorHex = (variant?.color_hex || frame.tryon_color_hex || '#191C1F').toLowerCase();
  const colorName = (variant?.color_name || '').toLowerCase();
  const isSun = frame.product_type === 'sunglasses' || styleKey.startsWith('sun-');
  const isWire = styleKey === 'round' || styleKey === 'aviator' || styleKey === 'rimless';
  const isTortoise =
    !isWire &&
    (colorName.includes('tortoise') || colorName.includes('havana') || colorName.includes('amber'));
  const normalizedLens = isSun ? 'none' : lensPreview || 'none';
  const key = `${assetUrl}|${colorHex}|${isTortoise ? 't' : 's'}|${isWire ? 'w' : 'f'}|${normalizedLens}`;
  return spriteCache.get(key) || null;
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
    // Trigger async preload if not cached yet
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
  const armThick = Math.max(2.2, drawW * 0.022);

  const drawTemple = (hinge, earPt, vis) => {
    if (!earPt || vis <= 0.12) return;
    ctx.save();
    ctx.globalAlpha = vis;
    ctx.strokeStyle = shadeHex(frameColor, 0.72);
    ctx.lineWidth = armThick;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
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

  // Only reveal temple arms naturally as the head turns slightly
  const leftVis = Math.max(0, Math.min(0.9, 0.35 + yaw * 1.1));
  const rightVis = Math.max(0, Math.min(0.9, 0.35 - yaw * 1.1));
  drawTemple(leftHinge, pose.leftEar, leftVis);
  drawTemple(rightHinge, pose.rightEar, rightVis);

  // 2. Photorealistic Transparent Glasses Sprite + Natural Cheek/Nose Contact Shadow
  ctx.save();
  ctx.translate(originX, originY);
  ctx.rotate(pose.rollRad);
  ctx.shadowColor = 'rgba(12, 16, 22, 0.36)';
  ctx.shadowBlur = Math.max(6, drawW * 0.042);
  ctx.shadowOffsetY = Math.max(3, drawH * 0.055);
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
