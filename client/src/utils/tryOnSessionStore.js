// Ephemeral in-memory client store for the user's uploaded Try-On selfie & MediaPipe pose
// Persists smoothly as the user browses across different Product Detail pages so they never
// have to re-upload their photo to test a 2nd, 3rd, or 4th frame on their face.

let savedTryOnPhoto = null;
// Shape: { dataUrl, img, pose, telemetry: { faceDetected, estPdMm, fitTier }, enabled: true }

export function getSavedTryOnPhoto() {
  return savedTryOnPhoto;
}

export function setSavedTryOnPhoto(entry) {
  savedTryOnPhoto = entry;
}

export function setSavedTryOnEnabled(enabled) {
  if (savedTryOnPhoto) {
    savedTryOnPhoto = { ...savedTryOnPhoto, enabled: Boolean(enabled) };
  }
}

export function clearSavedTryOnPhoto() {
  savedTryOnPhoto = null;
}
