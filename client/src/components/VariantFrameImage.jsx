import React, { useEffect, useState } from 'react';
import { getLensPreviewStyle } from '../utils/lensPackages';

const recolorCache = new Map();
const inFlightRecolor = new Map();
const baseImageCache = new Map();
const MAX_RECOLOR_WIDTH = 520;

function loadBaseImage(src) {
  if (!baseImageCache.has(src)) {
    const p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => {
        baseImageCache.delete(src);
        reject(new Error('Image load failed'));
      };
      img.src = src;
    });
    baseImageCache.set(src, p);
  }
  return baseImageCache.get(src);
}

// Normalized (x, y) seed coordinates inside the left & right lenses for studio sunglasses photos,
// allowing pixel-exact BFS lens-interior masking so ONLY the frame changes color while the
// polarized lenses retain their natural dark optical tint.
const SUNGLASS_LENS_SEEDS = {
  'frame-sol-sun.jpg': {
    seeds: [
      { x: 0.54, y: 0.57, rx: 0.12, ry: 0.22 },
      { x: 0.72, y: 0.49, rx: 0.11, ry: 0.20 },
    ],
    colorTol: 48,
    stepTol: 18,
    maxLum: 175,
  },
  'frame-cove-sun.jpg': {
    seeds: [
      { x: 0.57, y: 0.59, rx: 0.10, ry: 0.21 },
      { x: 0.785, y: 0.50, rx: 0.095, ry: 0.19 },
    ],
    colorTol: 28,
    stepTol: 11,
    maxLum: 158,
    strictGlass: true,
  },
  'frame-solstice-sun.jpg': {
    seeds: [
      { x: 0.59, y: 0.59, rx: 0.12, ry: 0.23 },
      { x: 0.80, y: 0.47, rx: 0.11, ry: 0.21 },
    ],
    colorTol: 46,
    stepTol: 18,
    maxLum: 170,
  },
  'frame-crest-sun.jpg': {
    seeds: [
      { x: 0.58, y: 0.58, rx: 0.115, ry: 0.21 },
      { x: 0.795, y: 0.47, rx: 0.11, ry: 0.20 },
    ],
    colorTol: 52,
    stepTol: 20,
    maxLum: 175,
    maxRedBlueDiff: 22,
  },
};

function hexToRgb01(hex) {
  const clean = String(hex || '#1A1A1A').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Builds a pixel-exact lens interior mask using edge-aware BFS flood-fill from lens centers.
 * Stops precisely at the inner rim of the sunglass frame so lenses keep their original polarized tint.
 */
function buildLensProtectionMask(data, w, h, src) {
  const filename = String(src || '').split('/').pop()?.split('?')[0] || '';
  const cfg = SUNGLASS_LENS_SEEDS[filename];
  if (!cfg) return null;

  const mask = new Uint8Array(w * h); // 0 = frame/bg, 1 = protected lens interior
  const queue = new Int32Array(w * h);

  for (const seed of cfg.seeds) {
    const sx = Math.max(0, Math.min(w - 1, Math.round(seed.x * w)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(seed.y * h)));
    const startIdx = sy * w + sx;
    if (mask[startIdx]) continue;

    // Average a small 5x5 patch around the seed for stable lens reference color
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let cnt = 0;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const px = Math.max(0, Math.min(w - 1, sx + dx));
        const py = Math.max(0, Math.min(h - 1, sy + dy));
        const pi = (py * w + px) * 4;
        sr += data[pi];
        sg += data[pi + 1];
        sb += data[pi + 2];
        cnt++;
      }
    }
    sr /= cnt;
    sg /= cnt;
    sb /= cnt;

    let head = 0;
    let tail = 0;
    mask[startIdx] = 1;
    queue[tail++] = startIdx;

    // Elliptical bounding clamp prevents BFS from ever bleeding into outer frame/temples
    const rxPx = Math.max(8, seed.rx * w);
    const ryPx = Math.max(8, seed.ry * h);

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % w;
      const cy = (cur - cx) / w;
      const cOff = cur * 4;
      const cr = data[cOff];
      const cg = data[cOff + 1];
      const cb = data[cOff + 2];

      const neighbors = [
        [cx - 1, cy],
        [cx + 1, cy],
        [cx, cy - 1],
        [cx, cy + 1],
      ];

      for (const [qx, qy] of neighbors) {
        if (qx < 0 || qx >= w || qy < 0 || qy >= h) continue;
        const edx = (qx - sx) / rxPx;
        const edy = (qy - sy) / ryPx;
        if (edx * edx + edy * edy > 1.0) continue;
        const nIdx = qy * w + qx;
        if (mask[nIdx]) continue;

        const nOff = nIdx * 4;
        const nr = data[nOff];
        const ng = data[nOff + 1];
        const nb = data[nOff + 2];
        const nLum = 0.299 * nr + 0.587 * ng + 0.114 * nb;

        // Never spill into pure white background
        if (nLum > cfg.maxLum) continue;

        // Optional neutral-lens guard (e.g., grey polarized lenses inside warm brown frame)
        if (cfg.maxRedBlueDiff && Math.abs(nr - nb) > cfg.maxRedBlueDiff) continue;

        // Local gradient edge check (stops cleanly at the frame rim edge)
        const stepDist = Math.abs(nr - cr) + Math.abs(ng - cg) + Math.abs(nb - cb);
        if (stepDist > cfg.stepTol * 3) continue;

        // Distance from seed lens color
        const seedDist = Math.hypot(nr - sr, ng - sg, nb - sb);
        const isGlassHighlight =
          !cfg.strictGlass &&
          nLum > 60 &&
          nLum < cfg.maxLum &&
          Math.abs(nr - sr) < 56 &&
          Math.abs(ng - sg) < 56 &&
          Math.abs(nb - sb) < 56 &&
          stepDist < cfg.stepTol * 2;

        if (seedDist <= cfg.colorTol || isGlassHighlight) {
          mask[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      }
    }
  }

  // Dilate lens mask by 1px to eliminate any colored halo at the inner lens bevel
  const dilated = new Uint8Array(mask);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (mask[idx]) continue;
      if (mask[idx - 1] || mask[idx + 1] || mask[idx - w] || mask[idx + w]) {
        dilated[idx] = 2; // 50% feathered boundary pixel
      }
    }
  }

  return dilated;
}

/**
 * Recolors white-background studio eyewear photographs to match the selected variant hex color
 * while keeping the studio background, clear optical lenses, and polarized sunglass lenses untouched.
 */
function buildExteriorBgMask(data, w, h) {
  const bgMask = new Uint8Array(w * h);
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
  return bgMask;
}

function generateVariantDataUrl(src, colorHex, lensPreview = 'none') {
  const normalizedLens = lensPreview || 'none';
  const cacheKey = `${src}|${(colorHex || 'base').toLowerCase()}|${normalizedLens}|v5`;
  if (recolorCache.has(cacheKey)) {
    return Promise.resolve({ url: recolorCache.get(cacheKey), isStudio: true });
  }
  if (inFlightRecolor.has(cacheKey)) {
    return inFlightRecolor.get(cacheKey);
  }

  const job = loadBaseImage(src)
    .then((img) => {
      try {
        const natW = img.naturalWidth;
        const natH = img.naturalHeight;
        if (!natW || !natH) {
          return { url: src, isStudio: false };
        }
        // Downscale recolor working canvas to <= 520px wide (~4x faster pixel pass, crisp on cards)
        const scale = Math.min(1, MAX_RECOLOR_WIDTH / natW);
        const w = Math.max(1, Math.round(natW * scale));
        const h = Math.max(1, Math.round(natH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Check corner pixels to verify white studio background
        const sampleCoords = [
          [2, 2],
          [w - 3, 2],
          [2, h - 3],
          [w - 3, h - 3],
          [Math.floor(w / 2), 2],
        ];
        let cornerLumSum = 0;
        for (const [sx, sy] of sampleCoords) {
          const idx = (sy * w + sx) * 4;
          cornerLumSum += (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
        }
        const avgCornerLum = cornerLumSum / sampleCoords.length;

        if (avgCornerLum < 0.84) {
          return { url: src, isStudio: false };
        }

        // Build sunglass lens protection mask (null for clear optical frames)
        const lensMask = buildLensProtectionMask(data, w, h, src);
        const lensStyle = !lensMask ? getLensPreviewStyle(normalizedLens) : null;
        const bgMask = lensStyle ? buildExteriorBgMask(data, w, h) : null;

        // Measure dynamic luminance range of the frame pixels (excluding white bg & protected lenses)
        let minLum = 0.85;
        let maxFrameLum = 0.1;
        for (let p = 0; p < w * h; p += 4) {
          if (lensMask && lensMask[p] === 1) continue;
          const i = p * 4;
          const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          if (lum < 0.82) {
            if (lum < minLum) minLum = lum;
            if (lum > maxFrameLum) maxFrameLum = lum;
          }
        }
        const span = Math.max(0.18, Math.min(0.72, maxFrameLum - minLum));
        const target = colorHex ? hexToRgb01(colorHex) : null;

        for (let p = 0; p < w * h; p++) {
          const lensFlag = lensMask ? lensMask[p] : 0;
          if (lensFlag === 1) continue; // Keep polarized sunglass lenses 100% original!

          const i = p * 4;
          const r = data[i] / 255;
          const g = data[i + 1] / 255;
          const b = data[i + 2] / 255;

          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          // Live optical lens coating / photochromic tint ONLY inside enclosed lens openings
          if (lensStyle && bgMask && !bgMask[p] && lum >= 0.88) {
            const px = p % w;
            const py = (p - px) / w;
            const nx = px / w;
            const ny = py / h;
            const diag = Math.abs(((nx * 2.2) % 1) - 0.35 - ny * 0.45);
            const sheen = Math.max(0, 1 - diag / 0.17) * lensStyle.sheenStrength;
            const grad = lensStyle.isDarkTint ? 0.86 + 0.2 * (1 - ny) : 1;
            const a = Math.min(0.84, lensStyle.studioAlpha * grad);
            const tr = (lensStyle.r * (1 - sheen) + lensStyle.sheenR * sheen) / 255;
            const tg = (lensStyle.g * (1 - sheen) + lensStyle.sheenG * sheen) / 255;
            const tb = (lensStyle.b * (1 - sheen) + lensStyle.sheenB * sheen) / 255;
            data[i] = Math.round((r * (1 - a) + tr * a) * 255);
            data[i + 1] = Math.round((g * (1 - a) + tg * a) * 255);
            data[i + 2] = Math.round((b * (1 - a) + tb * a) * 255);
            continue;
          }

          // Keep pure white background & clear optical lenses untouched
          if (lum >= 0.935 || !target) continue;

          let mask = 1 - smoothstep(0.79, 0.935, lum);
          if (lum > 0.82 && sat < 0.08) {
            mask *= 0.25;
          }
          if (lensFlag === 2) {
            mask *= 0.35; // Soft anti-aliased transition at inner lens edge
          }
          if (mask <= 0.01) continue;

          const t = Math.max(0, Math.min(1, (lum - minLum) / span));
          const shade = 0.52 + 0.85 * t;
          const specular = t > 0.78 ? (t - 0.78) * 1.65 : 0;

          const nr = Math.min(1, target.r * shade + specular);
          const ng = Math.min(1, target.g * shade + specular);
          const nb = Math.min(1, target.b * shade + specular);

          data[i] = Math.round((r * (1 - mask) + nr * mask) * 255);
          data[i + 1] = Math.round((g * (1 - mask) + ng * mask) * 255);
          data[i + 2] = Math.round((b * (1 - mask) + nb * mask) * 255);
        }

        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        recolorCache.set(cacheKey, dataUrl);
        return { url: dataUrl, isStudio: true };
      } catch {
        return { url: src, isStudio: false };
      }
    })
    .catch(() => ({ url: src, isStudio: false }))
    .finally(() => {
      inFlightRecolor.delete(cacheKey);
    });

  inFlightRecolor.set(cacheKey, job);
  return job;
}

export default function VariantFrameImage({
  src,
  variant = null,
  lensPreview = 'none',
  alt = '',
  style = {},
  className = '',
  loading = 'lazy',
}) {
  const [resolvedSrc, setResolvedSrc] = useState(variant?.image_url || src);
  const [editorialTint, setEditorialTint] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const hasLensPreview = Boolean(lensPreview && lensPreview !== 'none');

    if (variant?.image_url && !hasLensPreview) {
      setResolvedSrc(variant.image_url);
      setEditorialTint(null);
      return;
    }

    const baseSrc = variant?.image_url || src;
    const isFrontStudioSprite = String(baseSrc || '').includes('/assets/tryon/front-');
    const shouldRecolor = Boolean(
      variant?.color_hex && (!variant.is_default || isFrontStudioSprite) && !variant?.image_url
    );

    if (!shouldRecolor && !hasLensPreview) {
      setResolvedSrc(baseSrc);
      setEditorialTint(null);
      return;
    }

    generateVariantDataUrl(baseSrc, shouldRecolor ? variant.color_hex : null, lensPreview).then(
      ({ url, isStudio }) => {
        if (cancelled) return;
        if (isStudio) {
          setResolvedSrc(url);
          setEditorialTint(null);
        } else {
          setResolvedSrc(baseSrc);
          setEditorialTint(shouldRecolor ? variant.color_hex : null);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [src, variant?.id, variant?.image_url, variant?.color_hex, variant?.is_default, lensPreview]);

  const safeImgSrc = resolvedSrc || src || '/assets/tryon/front-rectangle.jpg';
  const isUploadedRealPhoto = String(safeImgSrc).includes('/assets/products/');

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: '#ffffff' }}>
      <img
        src={safeImgSrc}
        alt={alt}
        width={400}
        height={300}
        loading={loading}
        decoding="async"
        className={className}
        style={{
          width: '100%',
          height: '100%',
          objectFit: isUploadedRealPhoto ? 'contain' : 'cover',
          padding: isUploadedRealPhoto ? 6 : 0,
          transition: 'opacity 0.2s ease, transform 0.5s ease',
          ...style,
        }}
      />
      {editorialTint && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: editorialTint,
            mixBlendMode: 'color',
            opacity: 0.28,
            pointerEvents: 'none',
            transition: 'background-color 0.25s ease',
          }}
        />
      )}
    </div>
  );
}
