const LOCAL_WASM_ROOT = '/mediapipe/wasm';
const CDN_WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const LOCAL_MODEL_URL = '/mediapipe/face_landmarker.task';
const CDN_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let visionModulePromise = null;
let filesetResolverPromise = null;
let modelBytesPromise = null;
const landmarkerPromises = {
  IMAGE: null,
  VIDEO: null,
};
let prewarmScheduled = false;

export function isMobileDevice() {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );
}

async function getVisionAndResolver() {
  if (!visionModulePromise) {
    visionModulePromise = import('@mediapipe/tasks-vision');
  }
  const vision = await visionModulePromise;

  if (!filesetResolverPromise) {
    filesetResolverPromise = vision.FilesetResolver.forVisionTasks(LOCAL_WASM_ROOT).catch(() =>
      vision.FilesetResolver.forVisionTasks(CDN_WASM_ROOT)
    );
  }
  const filesetResolver = await filesetResolverPromise;
  return { vision, filesetResolver };
}

/**
 * Fetches & caches the 3.8MB face_landmarker.task binary ONCE in memory so
 * GPU/CPU fallback or switching IMAGE <-> VIDEO never re-downloads the model file.
 */
async function getModelBytes() {
  if (!modelBytesPromise) {
    modelBytesPromise = fetch(LOCAL_MODEL_URL)
      .then((res) => {
        if (!res.ok) throw new Error('Local model fetch failed');
        return res.arrayBuffer();
      })
      .catch(() =>
        fetch(CDN_MODEL_URL).then((res) => {
          if (!res.ok) throw new Error('CDN model fetch failed');
          return res.arrayBuffer();
        })
      )
      .then((buf) => new Uint8Array(buf))
      .catch((err) => {
        modelBytesPromise = null;
        throw err;
      });
  }
  return modelBytesPromise;
}

async function buildLandmarker(runningMode) {
  // Fetch WASM runtime + model bytes in parallel!
  const [{ vision, filesetResolver }, modelBytes] = await Promise.all([
    getVisionAndResolver(),
    getModelBytes(),
  ]);

  const tryCreate = (delegate) =>
    vision.FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        // Clone buffer slice because MediaPipe transfers/consumes the TypedArray
        modelAssetBuffer: modelBytes.slice(),
        delegate,
      },
      runningMode,
      numFaces: 1,
      minFaceDetectionConfidence: 0.45,
      minFacePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });

  // Mobile GPUs (Android Chrome Adreno/Mali & mobile WebGL2) frequently stall 30-90s compiling
  // MediaPipe GPU shaders. Using XNNPACK SIMD CPU first on mobile & IMAGE mode initializes in
  // ~180-450ms reliably! Desktop VIDEO keeps GPU-first for 60fps tracking.
  const mobile = isMobileDevice();
  const delegates = runningMode === 'IMAGE' || mobile ? ['CPU', 'GPU'] : ['GPU', 'CPU'];
  let lastErr = null;
  for (const delegate of delegates) {
    try {
      return await tryCreate(delegate);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Failed to initialize FaceLandmarker.');
}

/**
 * Returns a persistent singleton MediaPipe FaceLandmarker ('IMAGE' or 'VIDEO').
 */
export function getFaceLandmarker(runningMode = 'IMAGE') {
  const mode = runningMode === 'VIDEO' ? 'VIDEO' : 'IMAGE';
  if (!landmarkerPromises[mode]) {
    landmarkerPromises[mode] = buildLandmarker(mode).catch((err) => {
      landmarkerPromises[mode] = null;
      throw err;
    });
  }
  return landmarkerPromises[mode];
}

/**
 * Silently warms up MediaPipe WASM + model bytes (and full landmarker on desktop).
 * On mobile, pre-fetching ONLY the shared WASM + model bytes avoids allocating a wasted
 * duplicate FaceLandmarker instance in mobile RAM before the user chooses Camera vs Upload!
 */
export function prewarmFaceLandmarker(mode = 'IMAGE', immediate = false) {
  if (typeof window === 'undefined') return;
  if (landmarkerPromises[mode]) return;
  if (!immediate && prewarmScheduled) return;
  prewarmScheduled = true;

  const mobile = isMobileDevice();
  const start = () => {
    if (mobile) {
      Promise.all([getVisionAndResolver(), getModelBytes()]).catch(() => {
        prewarmScheduled = false;
      });
    } else {
      getFaceLandmarker(mode).catch(() => {
        prewarmScheduled = false;
      });
    }
  };

  if (immediate) {
    start();
  } else if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(start, { timeout: 1200 });
  } else {
    window.setTimeout(start, 400);
  }
}

/**
 * Ultra-fast on-device portrait decode & downscale using hardware createImageBitmap().
 * Returns a ready-to-render & ready-to-detect <canvas> in ~15-30ms with ZERO blocking
 * JPEG re-encode or double-decode on the hot path!
 */
export async function preparePortraitForTryOn(file, maxDimension = 960, quality = 0.88) {
  let bitmap = null;
  let objectUrl = null;
  try {
    let source;
    let natW;
    let natH;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        source = bitmap;
        natW = bitmap.width || 640;
        natH = bitmap.height || 480;
      } catch {
        bitmap = null;
      }
    }

    if (!source) {
      objectUrl = URL.createObjectURL(file);
      const rawImg = new Image();
      await new Promise((resolve, reject) => {
        rawImg.onload = resolve;
        rawImg.onerror = () => reject(new Error('Could not decode the selected image.'));
        rawImg.src = objectUrl;
      });
      source = rawImg;
      natW = rawImg.naturalWidth || 640;
      natH = rawImg.naturalHeight || 480;
    }

    const effectiveMax = isMobileDevice() ? Math.min(maxDimension, 720) : maxDimension;
    const scale = Math.min(1, effectiveMax / Math.max(natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0, width, height);

    // Expose naturalWidth / naturalHeight aliases so canvas works everywhere an HTMLImageElement does!
    canvas.naturalWidth = width;
    canvas.naturalHeight = height;

    let cachedDataUrl = null;
    const getDataUrl = () => {
      if (!cachedDataUrl) {
        cachedDataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      return cachedDataUrl;
    };

    return { canvas, img: canvas, width, height, getDataUrl };
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Fast client-side image optimizer for Admin product/CMS image uploads.
 * Resizes huge 3-8MB uploads to crisp <= 1000px WebP/JPEG (~45-95KB) so uploads
 * complete in ~0.3s instead of 5-10s over Turso cloud storage.
 */
export async function compressImageFileForUpload(file, maxDimension = 1000, quality = 0.88) {
  if (!file || !file.type?.startsWith('image/')) return file;
  if (file.size <= 160 * 1024) return file;

  let bitmap = null;
  let objectUrl = null;
  try {
    let source;
    let natW;
    let natH;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
        source = bitmap;
        natW = bitmap.width;
        natH = bitmap.height;
      } catch {
        bitmap = null;
      }
    }

    if (!source) {
      objectUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = objectUrl;
      });
      source = img;
      natW = img.naturalWidth;
      natH = img.naturalHeight;
    }

    const scale = Math.min(1, maxDimension / Math.max(natW || 1, natH || 1));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);

    const outType = 'image/webp';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, outType, quality));
    if (!blob || blob.size >= file.size) {
      const jpgBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!jpgBlob || jpgBlob.size >= file.size) return file;
      const baseName = file.name.replace(/\.[^.]+$/, '');
      return new File([jpgBlob], `${baseName}.jpg`, { type: 'image/jpeg' });
    }
    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.webp`, { type: outType });
  } catch {
    return file;
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
