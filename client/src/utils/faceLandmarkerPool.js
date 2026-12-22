const LOCAL_WASM_ROOT = '/mediapipe/wasm';
const CDN_WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const LOCAL_MODEL_URL = '/mediapipe/face_landmarker.task';
const CDN_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let visionModulePromise = null;
let filesetResolverPromise = null;
const landmarkerPromises = {
  IMAGE: null,
  VIDEO: null,
};
let prewarmScheduled = false;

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

async function buildLandmarker(runningMode) {
  const { vision, filesetResolver } = await getVisionAndResolver();

  const tryCreate = (modelAssetPath, delegate) =>
    vision.FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: { modelAssetPath, delegate },
      runningMode,
      numFaces: 1,
      minFaceDetectionConfidence: 0.45,
      minFacePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45,
    });

  // Prefer locally hosted model + GPU delegate, with zero redundant HEAD probes
  try {
    return await tryCreate(LOCAL_MODEL_URL, 'GPU');
  } catch {
    try {
      return await tryCreate(LOCAL_MODEL_URL, 'CPU');
    } catch {
      try {
        return await tryCreate(CDN_MODEL_URL, 'GPU');
      } catch {
        return await tryCreate(CDN_MODEL_URL, 'CPU');
      }
    }
  }
}

/**
 * Returns a persistent singleton MediaPipe FaceLandmarker ('IMAGE' or 'VIDEO').
 * Never close() this instance on component unmount — it is reused instantaneously
 * across all product pages and the full Virtual Try-On studio.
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
 * Silently warms up the WASM runtime & IMAGE FaceLandmarker during browser idle time
 * so clicking "Upload Image" or "Enable Live Camera" responds nearly instantaneously.
 */
export function prewarmFaceLandmarker(mode = 'IMAGE') {
  if (typeof window === 'undefined') return;
  if (landmarkerPromises[mode] || prewarmScheduled) return;
  prewarmScheduled = true;

  const start = () => {
    getFaceLandmarker(mode).catch(() => {
      prewarmScheduled = false;
    });
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(start, { timeout: 1500 });
  } else {
    window.setTimeout(start, 650);
  }
}

/**
 * Fast on-device downscale + decode for uploaded portrait files.
 * Keeps facial landmarks accurate while shrinking 12MP phone photos to <= 900px
 * so MediaPipe detection finishes in ~30-60ms instead of 2-3 seconds.
 */
export async function preparePortraitForTryOn(file, maxDimension = 900, quality = 0.88) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const rawImg = new Image();
    await new Promise((resolve, reject) => {
      rawImg.onload = resolve;
      rawImg.onerror = () => reject(new Error('Could not decode the selected image.'));
      rawImg.src = objectUrl;
    });

    const natW = rawImg.naturalWidth || 640;
    const natH = rawImg.naturalHeight || 480;
    const scale = Math.min(1, maxDimension / Math.max(natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(rawImg, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Could not prepare the portrait image.'));
      img.src = dataUrl;
    });

    return { dataUrl, img, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
