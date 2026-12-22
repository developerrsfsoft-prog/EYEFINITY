import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Columns2,
  Download,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import {
  computeFacePose,
  drawTrackedEyewear,
  preloadEyewearSprite,
  smoothFacePose,
} from '../utils/eyewearOverlay';
import PhoneQrTryOnModal from '../components/PhoneQrTryOnModal';
import VariantFrameImage from '../components/VariantFrameImage';
import SeoHead from '../components/SeoHead';

// Compress and normalize orientation of mobile camera / gallery photos cleanly on-device
async function compressImageFileToDataUrl(file, maxDimension = 1080, quality = 0.88) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Could not read the selected photo.'));
      img.src = objectUrl;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || 640) * scale));
    const height = Math.max(1, Math.round((img.naturalHeight || 480) * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// Local bundled WASM & model (fast, zero-CDN dependency) with automatic official CDN fallback
const LOCAL_WASM_ROOT = '/mediapipe/wasm';
const CDN_WASM_ROOT = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const LOCAL_MODEL_URL = '/mediapipe/face_landmarker.task';
const CDN_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const STUDIO_MODELS = [
  {
    id: 'elena',
    name: 'Elena',
    meta: 'Female • Wavy Bob',
    src: '/assets/tryon/bare-model.jpg',
  },
  {
    id: 'maya',
    name: 'Maya',
    meta: 'Female • Long Hair',
    src: '/assets/tryon/model-female-long.jpg',
  },
  {
    id: 'liam',
    name: 'Liam',
    meta: 'Male • Short Hair',
    src: '/assets/tryon/model-male-short.jpg',
  },
  {
    id: 'marcus',
    name: 'Marcus',
    meta: 'Male • Short Fade',
    src: '/assets/tryon/model-male-beard.jpg',
  },
];

export default function VirtualTryOnPage() {
  const [searchParams] = useSearchParams();
  const phoneSessionToken = searchParams.get('phoneSession') || '';
  const { addToCart, notify } = useApp();
  const [frames, setFrames] = useState([]);
  const [tryonCat, setTryonCat] = useState('all');
  const [frameA, setFrameA] = useState(null);
  const [frameB, setFrameB] = useState(null);
  const [variantA, setVariantA] = useState(null);
  const [variantB, setVariantB] = useState(null);

  // Desktop QR handoff & Phone sync states
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrSession, setQrSession] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState('');
  const [phoneSyncedActive, setPhoneSyncedActive] = useState(false);
  const [phoneModeStatus, setPhoneModeStatus] = useState('connecting'); // connecting | ready | syncing | synced | expired
  const [phoneModeError, setPhoneModeError] = useState('');
  const lastAppliedPhotoTsRef = useRef(0);
  const lastRemoteSelectionRef = useRef('');
  const phoneCameraInputRef = useRef(null);
  const framesRef = useRef([]);
  framesRef.current = frames;

  // Input source: 'camera' | 'photo'
  const [inputMode, setInputMode] = useState('camera');
  const [activeModelId, setActiveModelId] = useState('elena');
  // View layout: 'single' | 'split_bare' | 'compare'
  const [viewMode, setViewMode] = useState('single');
  const [activeSlot, setActiveSlot] = useState('A'); // 'A' | 'B' when in compare mode
  const [scaleAdjust, setScaleAdjust] = useState(1.0);
  const [verticalOffset, setVerticalOffset] = useState(0);
  const [showLandmarks, setShowLandmarks] = useState(false);

  // Runtime states
  const [engineState, setEngineState] = useState('idle'); // idle | loading_model | requesting_camera | active | photo_active | error
  const [statusNote, setStatusNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [telemetry, setTelemetry] = useState({
    faceDetected: false,
    estPdMm: 63.0,
    fitTier: 'Medium',
    rollDeg: 0,
    yawDeg: 0,
  });
  const [snapshotUrl, setSnapshotUrl] = useState('');

  // Photo-mode state (runs REAL MediaPipe FaceLandmarker in IMAGE mode!)
  const photoImgRef = useRef(null);
  const photoPoseRef = useRef(null);

  const videoRef = useRef(null);
  const canvasPrimaryRef = useRef(null);
  const canvasCompareRef = useRef(null);
  const videoLandmarkerRef = useRef(null);
  const imageLandmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const smoothPoseRef = useRef(null);
  const lastHudUpdateRef = useRef(0);
  const fileInputRef = useRef(null);

  const stateRef = useRef({});
  stateRef.current = {
    frameA,
    frameB,
    variantA,
    variantB,
    viewMode,
    scaleAdjust,
    verticalOffset,
    showLandmarks,
  };

  useEffect(() => {
    apiRequest('/api/catalog/products?tryon=1')
      .then((res) => {
        const list = res.products || [];
        setFrames(list);
        const paramSlug = searchParams.get('frame');
        const paramVariantId = Number(searchParams.get('variant'));
        const first = list.find((f) => f.slug === paramSlug) || list[0] || null;
        const second = list.find((f) => f.id !== first?.id) || list[1] || first;
        setFrameA(first);
        setFrameB(second);
        const firstVar =
          first?.variants?.find((v) => v.id === paramVariantId) || first?.variants?.[0] || null;
        const secondVar = second?.variants?.[0] || null;
        setVariantA(firstVar);
        setVariantB(secondVar);
      })
      .catch(console.error);
  }, [searchParams]);

  const createFaceLandmarker = useCallback(async (runningMode) => {
    const vision = await import('@mediapipe/tasks-vision');

    let filesetResolver;
    try {
      filesetResolver = await vision.FilesetResolver.forVisionTasks(LOCAL_WASM_ROOT);
    } catch {
      filesetResolver = await vision.FilesetResolver.forVisionTasks(CDN_WASM_ROOT);
    }

    // Prefer locally bundled model first; fall back to Google Storage CDN if absent
    let modelUrl = LOCAL_MODEL_URL;
    try {
      const head = await fetch(LOCAL_MODEL_URL, { method: 'HEAD' });
      if (!head.ok) modelUrl = CDN_MODEL_URL;
    } catch {
      modelUrl = CDN_MODEL_URL;
    }

    try {
      return await vision.FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'GPU' },
        runningMode,
        numFaces: 1,
        minFaceDetectionConfidence: 0.45,
        minFacePresenceConfidence: 0.45,
        minTrackingConfidence: 0.45,
      });
    } catch {
      return await vision.FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: { modelAssetPath: modelUrl, delegate: 'CPU' },
        runningMode,
        numFaces: 1,
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    smoothPoseRef.current = null;
    setEngineState('idle');
    setTelemetry((t) => ({ ...t, faceDetected: false }));
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      try {
        videoLandmarkerRef.current?.close?.();
        imageLandmarkerRef.current?.close?.();
      } catch {}
    };
  }, [stopCamera]);

  // Shared helper to render eyewear on primary & compare canvases
  const renderFramePair = useCallback((sourceEl, vw, vh, pose, mirrored) => {
    const cur = stateRef.current;
    const canvasA = canvasPrimaryRef.current;
    if (!canvasA) return;
    if (canvasA.width !== vw || canvasA.height !== vh) {
      canvasA.width = vw;
      canvasA.height = vh;
    }

    const ctxA = canvasA.getContext('2d');
    ctxA.save();
    if (mirrored) {
      ctxA.scale(-1, 1);
      ctxA.drawImage(sourceEl, -vw, 0, vw, vh);
    } else {
      ctxA.drawImage(sourceEl, 0, 0, vw, vh);
    }
    ctxA.restore();

    if (pose && cur.frameA) {
      const optsA = {
        variant: cur.variantA,
        scaleAdjust: cur.scaleAdjust,
        verticalOffsetPx: cur.verticalOffset,
        showLandmarks: cur.showLandmarks,
      };
      if (cur.viewMode === 'split_bare') {
        ctxA.save();
        ctxA.beginPath();
        ctxA.rect(vw / 2, 0, vw / 2, vh);
        ctxA.clip();
        drawTrackedEyewear(ctxA, pose, cur.frameA, optsA);
        ctxA.restore();

        ctxA.save();
        ctxA.strokeStyle = 'rgba(255,255,255,0.92)';
        ctxA.lineWidth = 2;
        ctxA.beginPath();
        ctxA.moveTo(vw / 2, 0);
        ctxA.lineTo(vw / 2, vh);
        ctxA.stroke();
        ctxA.restore();
      } else {
        drawTrackedEyewear(ctxA, pose, cur.frameA, optsA);
      }
    }

    if (cur.viewMode === 'compare' && canvasCompareRef.current) {
      const canvasB = canvasCompareRef.current;
      if (canvasB.width !== vw || canvasB.height !== vh) {
        canvasB.width = vw;
        canvasB.height = vh;
      }
      const ctxB = canvasB.getContext('2d');
      ctxB.save();
      if (mirrored) {
        ctxB.scale(-1, 1);
        ctxB.drawImage(sourceEl, -vw, 0, vw, vh);
      } else {
        ctxB.drawImage(sourceEl, 0, 0, vw, vh);
      }
      ctxB.restore();

      if (pose && cur.frameB) {
        drawTrackedEyewear(ctxB, pose, cur.frameB, {
          variant: cur.variantB,
          scaleAdjust: cur.scaleAdjust,
          verticalOffsetPx: cur.verticalOffset,
          showLandmarks: cur.showLandmarks,
        });
      }
    }
  }, []);

  // Preload transparent photorealistic eyewear sprites & re-render photo mode immediately on selection changes
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      frameA ? preloadEyewearSprite(frameA, variantA) : Promise.resolve(),
      frameB ? preloadEyewearSprite(frameB, variantB) : Promise.resolve(),
    ])
      .then(() => {
        if (cancelled) return;
        if (engineState === 'photo_active' && photoImgRef.current && photoPoseRef.current) {
          const img = photoImgRef.current;
          renderFramePair(img, img.naturalWidth, img.naturalHeight, photoPoseRef.current, false);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    engineState,
    frameA,
    frameB,
    variantA,
    variantB,
    viewMode,
    scaleAdjust,
    verticalOffset,
    showLandmarks,
    renderFramePair,
  ]);

  const startTrackingLoop = useCallback(() => {
    const loop = (now) => {
      const video = videoRef.current;
      const landmarker = videoLandmarkerRef.current;

      if (!video || !landmarker || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;

      let detectedPose = null;
      try {
        const result = landmarker.detectForVideo(video, now);
        if (result?.faceLandmarks?.length > 0) {
          detectedPose = computeFacePose(result.faceLandmarks[0], vw, vh, true);
        }
      } catch {
        // Ignore single dropped video frame
      }

      smoothPoseRef.current = smoothFacePose(smoothPoseRef.current, detectedPose);
      const pose = smoothPoseRef.current;

      renderFramePair(video, vw, vh, pose, true);

      if (now - lastHudUpdateRef.current > 150) {
        lastHudUpdateRef.current = now;
        setTelemetry({
          faceDetected: Boolean(pose),
          estPdMm: pose?.estPdMm || 63.0,
          fitTier: pose?.fitTier || 'Medium',
          rollDeg: pose?.rollDeg || 0,
          yawDeg: pose?.yawDeg || 0,
        });
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [renderFramePair]);

  const handleStartCamera = async () => {
    setErrorMessage('');
    setInputMode('camera');
    photoImgRef.current = null;
    photoPoseRef.current = null;

    if (!navigator.mediaDevices?.getUserMedia) {
      setEngineState('error');
      setErrorMessage(
        'Camera API is unavailable in this browser context (requires localhost or HTTPS). You can still try frames on using Photo Try-On below!'
      );
      return;
    }

    try {
      setEngineState('loading_model');
      setStatusNote('Loading on-device MediaPipe 468-point Face Landmarker...');
      if (!videoLandmarkerRef.current) {
        videoLandmarkerRef.current = await createFaceLandmarker('VIDEO');
      }

      setEngineState('requesting_camera');
      setStatusNote('Waiting for front-camera permission...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await new Promise((resolve) => {
          video.onloadedmetadata = () => resolve();
          setTimeout(resolve, 1200);
        });
        await video.play();
      }
      setStatusNote('');
      setEngineState('active');
      startTrackingLoop();
    } catch (err) {
      stopCamera();
      setEngineState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage(
          'Camera permission was denied. Allow front-camera access in your browser address bar, or use "Upload Selfie Photo" for instant MediaPipe AR try-on.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMessage(
          'No front camera device was detected on this machine. Connect a webcam, open on your phone, or use "Upload Selfie Photo" below for live MediaPipe face-tracked try-on.'
        );
      } else {
        setErrorMessage(err.message || 'Unable to start live camera tracking.');
      }
    }
  };

  // Real MediaPipe FaceLandmarker IMAGE-mode tracking on a user-uploaded selfie or studio model!
  const runPhotoTryOn = async (imgUrl, modelId = null) => {
    stopCamera();
    setErrorMessage('');
    setInputMode('photo');
    if (modelId) setActiveModelId(modelId);
    else setActiveModelId('custom');
    try {
      setEngineState('loading_model');
      setStatusNote('Running on-device MediaPipe 468-point face detection on photo...');
      if (!imageLandmarkerRef.current) {
        imageLandmarkerRef.current = await createFaceLandmarker('IMAGE');
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Could not load selected portrait image.'));
        img.src = imgUrl;
      });

      const result = imageLandmarkerRef.current.detect(img);
      if (!result?.faceLandmarks?.length) {
        throw new Error(
          'No clear front-facing face detected in that photo. Please choose a well-lit front-facing selfie.'
        );
      }

      const pose = computeFacePose(result.faceLandmarks[0], img.naturalWidth, img.naturalHeight, false);
      photoImgRef.current = img;
      photoPoseRef.current = pose;

      setTelemetry({
        faceDetected: true,
        estPdMm: pose.estPdMm,
        fitTier: pose.fitTier,
        rollDeg: pose.rollDeg,
        yawDeg: pose.yawDeg,
      });
      setStatusNote('');
      await Promise.all([
        frameA ? preloadEyewearSprite(frameA, variantA) : Promise.resolve(),
        frameB ? preloadEyewearSprite(frameB, variantB) : Promise.resolve(),
      ]);
      setEngineState('photo_active');
      requestAnimationFrame(() => {
        renderFramePair(img, img.naturalWidth, img.naturalHeight, pose, false);
      });
    } catch (err) {
      setEngineState('error');
      setErrorMessage(err.message || 'Photo landmark detection failed.');
    }
  };

  const runPhotoTryOnRef = useRef(runPhotoTryOn);
  runPhotoTryOnRef.current = runPhotoTryOn;

  // Helper to apply a synced frame + variant from paired device without echoing back
  const applyRemoteFrameSelection = useCallback((frameSlug, variantId) => {
    if (!frameSlug) return;
    const match = framesRef.current.find((f) => f.slug === frameSlug);
    if (!match) return;
    const matchedVar =
      match.variants?.find((v) => Number(v.id) === Number(variantId)) ||
      match.variants?.[0] ||
      null;
    lastRemoteSelectionRef.current = `${match.slug}:${matchedVar?.id || ''}`;
    setFrameA(match);
    setVariantA(matchedVar);
  }, []);

  // Desktop: Open / create QR pairing session
  const handleCreateQrSession = useCallback(
    async (customBaseUrl = null) => {
      setQrLoading(true);
      setQrError('');
      try {
        const res = await apiRequest('/api/tryon/sessions', {
          method: 'POST',
          body: {
            frameSlug: stateRef.current.frameA?.slug || null,
            variantId: stateRef.current.variantA?.id || null,
            baseUrl: customBaseUrl,
          },
        });
        lastAppliedPhotoTsRef.current = 0;
        setQrSession({
          ...res,
          phoneConnected: false,
          hasPhoto: false,
        });
      } catch (err) {
        setQrError(err.message || 'Could not start Phone QR pairing session.');
      } finally {
        setQrLoading(false);
      }
    },
    []
  );

  const handleOpenQrModal = async () => {
    setQrModalOpen(true);
    if (!qrSession?.token || (qrSession.expiresAt && Date.now() > qrSession.expiresAt - 15000)) {
      await handleCreateQrSession();
    }
  };

  const handleChangeQrBaseUrl = async (newBaseUrl) => {
    if (!qrSession?.token) return;
    setQrError('');
    try {
      const targetUrl = new URL('/virtual-try-on', `${newBaseUrl.replace(/\/+$/, '')}/`);
      targetUrl.searchParams.set('phoneSession', qrSession.token);
      if (stateRef.current.frameA?.slug) {
        targetUrl.searchParams.set('frame', stateRef.current.frameA.slug);
      }
      if (stateRef.current.variantA?.id) {
        targetUrl.searchParams.set('variant', String(stateRef.current.variantA.id));
      }
      const res = await apiRequest(`/api/tryon/qr?url=${encodeURIComponent(targetUrl.toString())}`);
      setQrSession((prev) =>
        prev
          ? {
              ...prev,
              mobileUrl: targetUrl.toString(),
              recommendedBaseUrl: newBaseUrl.replace(/\/+$/, ''),
              qrDataUrl: res.qrDataUrl,
            }
          : prev
      );
    } catch (err) {
      setQrError(err.message || 'Invalid URL — please enter a valid http:// or https:// host.');
    }
  };

  const handleClearQrSession = async () => {
    const token = qrSession?.token;
    setQrSession(null);
    setPhoneSyncedActive(false);
    setQrModalOpen(false);
    if (token) {
      try {
        await apiRequest(`/api/tryon/sessions/${token}`, { method: 'DELETE' });
      } catch {
        // Ignore cleanup failure
      }
    }
    notify?.('Phone QR session ended.');
  };

  // Desktop: Real-time SSE + lightweight polling fallback for phone connection, selfie capture & frame sync
  useEffect(() => {
    if (phoneSessionToken || !qrSession?.token) return undefined;
    const token = qrSession.token;
    let cancelled = false;

    const pullLatestPhoto = async () => {
      try {
        const data = await apiRequest(`/api/tryon/sessions/${token}`);
        if (cancelled) return;
        setQrSession((prev) =>
          prev
            ? {
                ...prev,
                status: data.status,
                phoneConnected: data.phoneConnected,
                hasPhoto: data.hasPhoto,
              }
            : prev
        );
        if (data.frameSlug) {
          const selKey = `${data.frameSlug}:${data.variantId || ''}`;
          if (selKey !== lastRemoteSelectionRef.current) {
            applyRemoteFrameSelection(data.frameSlug, data.variantId);
          }
        }
        if (data.hasPhoto && data.photoDataUrl && data.photoUpdatedAt !== lastAppliedPhotoTsRef.current) {
          lastAppliedPhotoTsRef.current = data.photoUpdatedAt;
          setPhoneSyncedActive(true);
          notify?.('Phone selfie received! Fitting EYEFINITY AR frames now...');
          await runPhotoTryOnRef.current(data.photoDataUrl, 'phone');
          setTimeout(() => {
            if (!cancelled) setQrModalOpen(false);
          }, 650);
        }
      } catch (err) {
        if (!cancelled && err.status === 404) {
          setQrSession(null);
        }
      }
    };

    let es = null;
    try {
      es = new EventSource(`/api/tryon/sessions/${token}/events`);
      es.addEventListener('phone_connected', () => {
        if (cancelled) return;
        setQrSession((prev) =>
          prev ? { ...prev, phoneConnected: true, status: 'phone_connected' } : prev
        );
      });
      es.addEventListener('photo_received', () => {
        if (!cancelled) pullLatestPhoto();
      });
      es.addEventListener('selection_updated', (ev) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse(ev.data || '{}');
          if (payload.source === 'phone' && payload.frameSlug) {
            applyRemoteFrameSelection(payload.frameSlug, payload.variantId);
          }
        } catch {}
      });
      es.addEventListener('session_cleared', () => {
        if (!cancelled) {
          setQrSession(null);
          setPhoneSyncedActive(false);
        }
      });
    } catch {
      // EventSource unavailable — fallback interval handles sync cleanly
    }

    const pollTimer = setInterval(pullLatestPhoto, 2500);
    return () => {
      cancelled = true;
      clearInterval(pollTimer);
      es?.close?.();
    };
  }, [phoneSessionToken, qrSession?.token, applyRemoteFrameSelection, notify]);

  // Phone mode: Connect immediately when opened via QR (?phoneSession=<token>)
  useEffect(() => {
    if (!phoneSessionToken) return undefined;
    let cancelled = false;
    setPhoneModeStatus('connecting');
    setPhoneModeError('');
    apiRequest(`/api/tryon/sessions/${phoneSessionToken}?client=phone&includePhoto=0`)
      .then((data) => {
        if (cancelled) return;
        setPhoneModeStatus(data.hasPhoto ? 'synced' : 'ready');
        if (data.frameSlug) {
          applyRemoteFrameSelection(data.frameSlug, data.variantId);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setPhoneModeStatus('expired');
        setPhoneModeError(
          err.message || 'This QR session has expired. Please scan a new QR code on your desktop.'
        );
      });
    return () => {
      cancelled = true;
    };
  }, [phoneSessionToken, applyRemoteFrameSelection]);

  // Phone mode: Sync selected frame & color live back to desktop whenever user taps a frame/color
  useEffect(() => {
    if (!phoneSessionToken || phoneModeStatus === 'expired' || !frameA?.slug) return;
    const key = `${frameA.slug}:${variantA?.id || ''}`;
    if (key === lastRemoteSelectionRef.current) return;
    const timer = setTimeout(() => {
      apiRequest(`/api/tryon/sessions/${phoneSessionToken}/selection`, {
        method: 'PATCH',
        body: {
          frameSlug: frameA.slug,
          variantId: variantA?.id || null,
          source: 'phone',
        },
      }).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [phoneSessionToken, phoneModeStatus, frameA?.slug, variantA?.id]);

  // Phone mode: Compress & sync captured phone photo (camera or gallery) -> local phone AR + Desktop screen
  const syncPhotoToPairedDesktop = async (dataUrl) => {
    if (!phoneSessionToken) return;
    setPhoneModeStatus('syncing');
    setPhoneModeError('');
    try {
      await apiRequest(`/api/tryon/sessions/${phoneSessionToken}/photo`, {
        method: 'POST',
        body: {
          photoDataUrl: dataUrl,
          frameSlug: stateRef.current.frameA?.slug || null,
          variantId: stateRef.current.variantA?.id || null,
        },
      });
      setPhoneModeStatus('synced');
      notify?.('Selfie synced live to your desktop screen!');
    } catch (err) {
      setPhoneModeStatus('ready');
      setPhoneModeError(err.message || 'Could not sync photo to desktop.');
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1080, 0.88);
      await runPhotoTryOn(dataUrl, phoneSessionToken ? 'phone' : 'custom');
      if (phoneSessionToken) {
        await syncPhotoToPairedDesktop(dataUrl);
      }
    } catch (err) {
      setEngineState('error');
      setErrorMessage(err.message || 'Could not process the selected photo.');
    }
  };

  // Phone mode: When live video camera is active on phone, capture bare frame & sync to desktop
  const handleSnapLiveCameraToDesktop = async () => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 960;
    const canvas = document.createElement('canvas');
    canvas.width = vw;
    canvas.height = vh;
    const ctx = canvas.getContext('2d');
    ctx.scale(-1, 1);
    ctx.drawImage(video, -vw, 0, vw, vh);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    await syncPhotoToPairedDesktop(dataUrl);
  };

  const handleCaptureSnapshot = () => {
    const canvas = canvasPrimaryRef.current;
    if (!canvas) return;
    setSnapshotUrl(canvas.toDataURL('image/png'));
  };

  const isStageLive = engineState === 'active' || engineState === 'photo_active';

  return (
    <>
      <SeoHead
        title="Live AR Virtual Try-On — Real-Time Face Tracking"
        description="Snapchat-style real-time 3D AR eyewear try-on powered by on-device MediaPipe 468-point Face Landmarker with live camera tracking, selfie photo try-on, and side-by-side comparison."
        canonicalPath="/virtual-try-on"
      />

      <section className="section-sm section-dark">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <span className="eyebrow">
                <Sparkles size={13} /> 3D AR FACE TRACKING • 100% ON-DEVICE MEDIAPIPE
              </span>
              <h1 className="h-section" style={{ color: '#fff', marginBottom: 8 }}>
                Live AR Virtual Try-On Studio
              </h1>
              <p className="lead" style={{ margin: 0 }}>
                Real-time 468-point facial landmark tracking locks frames naturally to your eyes, nose bridge,
                cheekbones, and ear temples as you turn and tilt your head — with zero video ever leaving your device.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {engineState !== 'active' ? (
                <button
                  type="button"
                  className="btn btn-white"
                  onClick={handleStartCamera}
                  disabled={engineState === 'loading_model' || engineState === 'requesting_camera'}
                >
                  <Camera size={16} />
                  {engineState === 'loading_model'
                    ? 'Loading AR Engine...'
                    : engineState === 'requesting_camera'
                    ? 'Opening Camera...'
                    : 'Start Live AR Camera'}
                </button>
              ) : (
                <button type="button" className="btn btn-white btn-sm" onClick={stopCamera}>
                  <CameraOff size={14} /> Stop Camera
                </button>
              )}

              {!phoneSessionToken && (
                <button
                  type="button"
                  className="btn btn-dark-outline btn-sm"
                  onClick={handleOpenQrModal}
                  style={{
                    borderColor: phoneSyncedActive ? '#2dd4bf' : undefined,
                    color: phoneSyncedActive ? '#99f6e4' : undefined,
                  }}
                >
                  <QrCode size={14} /> {phoneSyncedActive ? 'Phone QR Synced' : 'Try on Phone (QR)'}
                </button>
              )}

              <button
                type="button"
                className="btn btn-dark-outline btn-sm"
                onClick={() => runPhotoTryOn(STUDIO_MODELS[0].src, STUDIO_MODELS[0].id)}
                disabled={engineState === 'loading_model'}
              >
                <ImageIcon size={14} /> Try On Studio Models
              </button>

              <button
                type="button"
                className="btn btn-dark-outline btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={engineState === 'loading_model'}
              >
                <Upload size={14} /> Try With My Selfie
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={handlePhotoUpload}
              />
              <input
                ref={phoneCameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                style={{ display: 'none' }}
                onChange={handlePhotoUpload}
              />

              {isStageLive && (
                <button type="button" className="btn btn-dark-outline btn-sm" onClick={handleCaptureSnapshot}>
                  <Download size={14} /> Save Look
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section-sm section-ivory">
        <div className="container">
          {/* Dedicated Phone Camera Capture & Live Sync Panel (shown automatically when QR is scanned on phone) */}
          {phoneSessionToken && (
            <div
              className="card-box"
              style={{
                padding: '18px 20px',
                marginBottom: 18,
                border: '1.5px solid var(--accent)',
                background: '#ffffff',
                boxShadow: '0 8px 28px rgba(14, 77, 69, 0.08)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  marginBottom: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 8,
                      background: 'var(--accent)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Smartphone size={19} />
                  </div>
                  <div>
                    <span className="eyebrow" style={{ fontSize: 10 }}>
                      PHONE QR CAMERA STUDIO • LIVE SYNC
                    </span>
                    <h2 className="h-card" style={{ fontSize: '1.2rem', margin: 0 }}>
                      Take Your Selfie &amp; Try On Glasses
                    </h2>
                  </div>
                </div>

                {phoneModeStatus === 'synced' ? (
                  <span
                    className="badge"
                    style={{
                      background: '#dcfce7',
                      color: '#166534',
                      border: '1px solid #86efac',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <CheckCircle2 size={13} /> Synced to Desktop Screen
                  </span>
                ) : phoneModeStatus === 'syncing' ? (
                  <span className="badge badge-teal">Syncing selfie to desktop...</span>
                ) : phoneModeStatus === 'expired' ? (
                  <span className="badge" style={{ background: '#fee2e2', color: '#991b1b' }}>
                    Session Expired
                  </span>
                ) : (
                  <span className="badge badge-teal">
                    <span className="admin-live-dot" style={{ width: 7, height: 7, marginRight: 6 }} />
                    Connected to Desktop
                  </span>
                )}
              </div>

              {phoneModeError && (
                <div className="alert alert-error" style={{ marginBottom: 12, fontSize: 13 }}>
                  {phoneModeError}
                </div>
              )}

              <p style={{ fontSize: 13, color: 'var(--ink-soft)', margin: '0 0 14px' }}>
                Capture a clear front-facing photo with your phone&apos;s camera. Your selfie will
                fit EYEFINITY glasses right here on your phone <strong>and sync live to your desktop screen</strong>.
                Selecting any frame or color below also updates desktop instantly.
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => phoneCameraInputRef.current?.click()}
                  disabled={engineState === 'loading_model' || phoneModeStatus === 'expired'}
                >
                  <Camera size={16} />
                  {phoneModeStatus === 'synced'
                    ? 'Retake Selfie With Phone Camera'
                    : 'Open Phone Camera & Take Selfie'}
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={engineState === 'loading_model' || phoneModeStatus === 'expired'}
                >
                  <Upload size={14} /> Choose From Gallery
                </button>

                {engineState === 'active' ? (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleSnapLiveCameraToDesktop}
                    disabled={phoneModeStatus === 'expired'}
                  >
                    <Send size={14} /> Snap Live Frame to Desktop
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={handleStartCamera}
                    disabled={engineState === 'loading_model' || engineState === 'requesting_camera'}
                  >
                    <Sparkles size={14} /> Live Front Video
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="alert alert-info" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', marginBottom: 18 }}>
            <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13 }}>
              <strong>100% Private On-Device AR Tracking:</strong> MediaPipe Face Landmarker runs locally in your
              browser via WebAssembly — live camera video never leaves your device, and optional Phone QR selfies stay
              only in temporary session memory (auto-wiped in 15 minutes).
            </div>
          </div>

          {errorMessage && (
            <div className="alert alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertCircle size={17} /> {errorMessage}
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={handleStartCamera}>
                  <RefreshCw size={13} /> Retry Camera
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon size={13} /> Upload Selfie Photo
                </button>
              </div>
            </div>
          )}

          {/* Mode & Live AR Telemetry Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[
                ['single', 'Live AR Fit'],
                ['split_bare', 'Split: Bare Eyes vs Frame'],
                ['compare', 'Side-by-Side Frame A vs B'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`btn btn-sm ${viewMode === key ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setViewMode(key)}
                >
                  {key === 'compare' && <Columns2 size={14} />} {label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-teal">
                {isStageLive
                  ? telemetry.faceDetected
                    ? `AR LOCKED • PD ~${telemetry.estPdMm}mm (${telemetry.fitTier} Fit) • TILT ${telemetry.rollDeg}° • TURN ${telemetry.yawDeg}°`
                    : 'CAMERA LIVE — FACE THE CAMERA'
                  : statusNote || 'AR ENGINE READY'}
              </span>
            </div>
          </div>

          {/* Hidden live video source */}
          <video ref={videoRef} playsInline muted style={{ display: 'none' }} />

          {/* Side-by-Side Same-Row AR Studio Layout (No Scrolling Needed!) */}
          <div className="tryon-studio-layout">
            {/* LEFT COLUMN: Live AR Camera / Face Preview + Compact Calibration */}
            <div className="tryon-stage-col">
              <div
                className={viewMode === 'compare' ? 'grid-2' : undefined}
                style={{ gap: 12, marginBottom: 14 }}
              >
                <div
                  style={{
                    position: 'relative',
                    background: '#0e151d',
                    borderRadius: 10,
                    overflow: 'hidden',
                    aspectRatio: viewMode === 'compare' ? '4 / 3.6' : '4 / 3',
                    border: '1px solid var(--border-strong)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <canvas
                    ref={canvasPrimaryRef}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: isStageLive ? 'block' : 'none',
                    }}
                  />

                  {!isStageLive && (
                    <div style={{ textAlign: 'center', color: '#fff', padding: 24, maxWidth: 460 }}>
                      <Camera size={42} strokeWidth={1.3} style={{ margin: '0 auto 12px', color: '#5eead4' }} />
                      <h2 className="h-card" style={{ color: '#fff', fontSize: '1.55rem', marginBottom: 8 }}>
                        Real-Time AR Virtual Try-On
                      </h2>
                      <p style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.78)', marginBottom: 20 }}>
                        {statusNote ||
                          `Enable your live camera for 60fps 3D tracked fitting of ${
                            frameA?.name || 'EYEFINITY frames'
                          }, or try instantly on our bare-face studio model.`}
                      </p>
                      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-white btn-sm"
                          onClick={handleStartCamera}
                          disabled={engineState === 'loading_model' || engineState === 'requesting_camera'}
                        >
                          <Camera size={14} />
                          {engineState === 'loading_model'
                            ? 'Loading AR...'
                            : engineState === 'requesting_camera'
                            ? 'Allow Camera...'
                            : 'Enable Live Camera'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-dark-outline btn-sm"
                          onClick={() => runPhotoTryOn(STUDIO_MODELS[0].src, STUDIO_MODELS[0].id)}
                          disabled={engineState === 'loading_model'}
                        >
                          <ImageIcon size={14} /> Studio Models (4)
                        </button>
                        {!phoneSessionToken ? (
                          <button
                            type="button"
                            className="btn btn-dark-outline btn-sm"
                            onClick={handleOpenQrModal}
                            disabled={engineState === 'loading_model'}
                          >
                            <QrCode size={14} /> Scan QR on Phone
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-white btn-sm"
                            onClick={() => phoneCameraInputRef.current?.click()}
                            disabled={engineState === 'loading_model'}
                          >
                            <Smartphone size={14} /> Phone Camera Selfie
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-dark-outline btn-sm"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={engineState === 'loading_model'}
                        >
                          <Upload size={14} /> Upload Selfie
                        </button>
                      </div>
                    </div>
                  )}

                  {isStageLive && (
                    <>
                      <div
                        style={{
                          position: 'absolute',
                          top: 10,
                          left: 10,
                          right: 10,
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 6,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span className="tryon-hud-pill">
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              background: telemetry.faceDetected ? '#2dd4bf' : '#f59e0b',
                            }}
                          />
                          {inputMode === 'camera'
                            ? 'LIVE 3D AR CAMERA'
                            : activeModelId === 'phone'
                            ? 'PHONE QR SELFIE SYNCED'
                            : 'AR STUDIO FIT'}
                        </span>
                        <span className="tryon-hud-pill">
                          PD ~{telemetry.estPdMm}mm • {telemetry.fitTier.toUpperCase()}
                        </span>
                      </div>

                      <div
                        style={{
                          position: 'absolute',
                          left: 10,
                          right: 10,
                          bottom: 10,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span className="tryon-hud-pill">
                          {viewMode === 'split_bare' ? 'BARE | ' : viewMode === 'compare' ? 'A: ' : ''}
                          {frameA?.name} — {variantA?.color_name || 'Default'}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {viewMode === 'compare' && (
                  <div
                    style={{
                      position: 'relative',
                      background: '#0e151d',
                      borderRadius: 10,
                      overflow: 'hidden',
                      aspectRatio: '4 / 3.6',
                      border: '1px solid var(--border-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <canvas
                      ref={canvasCompareRef}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: isStageLive ? 'block' : 'none',
                      }}
                    />
                    {!isStageLive && (
                      <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.75)', padding: 20 }}>
                        <Columns2 size={32} style={{ marginBottom: 8, color: '#5eead4' }} />
                        <div style={{ fontSize: 13 }}>Comparison Panel B</div>
                        <div style={{ fontSize: 12, marginTop: 4 }}>
                          <strong>{frameB?.name}</strong>
                        </div>
                      </div>
                    )}
                    {isStageLive && (
                      <div style={{ position: 'absolute', left: 10, bottom: 10 }}>
                        <span className="tryon-hud-pill">
                          B: {frameB?.name} — {variantB?.color_name || 'Default'}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Studio Model Switcher Strip (4 Diverse Male & Female Bare-Face Models) */}
              <div
                className="card-box"
                style={{
                  padding: '12px 14px',
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span className="eyebrow" style={{ fontSize: 10 }}>CHOOSE STUDIO MODEL</span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {STUDIO_MODELS.map((m) => {
                    const isActive = inputMode === 'photo' && activeModelId === m.id && isStageLive;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={engineState === 'loading_model'}
                        onClick={() => runPhotoTryOn(m.src, m.id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '4px 10px 4px 5px',
                          borderRadius: 999,
                          border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                          background: isActive ? 'var(--accent-soft)' : '#fff',
                          fontSize: 12,
                          fontWeight: isActive ? 600 : 500,
                          color: 'var(--ink)',
                        }}
                      >
                        <img
                          src={m.src}
                          alt={m.name}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: 'center 20%',
                          }}
                        />
                        <span>{m.name}</span>
                      </button>
                    );
                  })}
                  {!phoneSessionToken && (
                    <button
                      type="button"
                      onClick={handleOpenQrModal}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '5px 11px',
                        borderRadius: 999,
                        border: phoneSyncedActive
                          ? '1.5px solid var(--accent)'
                          : '1px dashed var(--accent)',
                        background: phoneSyncedActive ? 'var(--accent-soft)' : '#fff',
                        fontSize: 12,
                        fontWeight: 600,
                        color: 'var(--accent)',
                        cursor: 'pointer',
                      }}
                    >
                      <QrCode size={14} />
                      <span>{phoneSyncedActive ? 'Phone Selfie (QR)' : 'Use Phone QR'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Compact AR Fit Calibration Bar directly below preview */}
              <div className="card-box" style={{ padding: '14px 18px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, letterSpacing: '0.06em' }}>FRAME SCALE</span>
                      <strong>{Math.round(scaleAdjust * 100)}%</strong>
                    </div>
                    <input
                      type="range"
                      min="0.82"
                      max="1.22"
                      step="0.02"
                      value={scaleAdjust}
                      onChange={(e) => setScaleAdjust(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, letterSpacing: '0.06em' }}>BRIDGE HEIGHT</span>
                      <strong>{verticalOffset > 0 ? `+${verticalOffset}px` : `${verticalOffset}px`}</strong>
                    </div>
                    <input
                      type="range"
                      min="-18"
                      max="18"
                      step="1"
                      value={verticalOffset}
                      onChange={(e) => setVerticalOffset(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>

                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showLandmarks}
                      onChange={(e) => setShowLandmarks(e.target.checked)}
                    />
                    Show Landmark Points
                  </label>
                </div>
              </div>

              {snapshotUrl && (
                <div className="card-box" style={{ marginTop: 14, padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="eyebrow">CAPTURED AR LOOK (LOCAL ONLY)</span>
                    <a
                      href={snapshotUrl}
                      download={`eyefinity-ar-${frameA?.slug || 'frame'}.png`}
                      className="btn btn-outline btn-sm"
                    >
                      <Download size={13} /> Download PNG
                    </a>
                  </div>
                  <img src={snapshotUrl} alt="Virtual Try-On snapshot" style={{ width: '100%', maxHeight: 240, objectFit: 'contain', borderRadius: 4, background: '#0e151d' }} />
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Live Frame Switcher + Color Swatches + Order Actions in the SAME Row */}
            <aside className="tryon-controls-col">
              <div className="card-box" style={{ padding: 18 }}>
                {viewMode === 'compare' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${activeSlot === 'A' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setActiveSlot('A')}
                    >
                      Select Frame A
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${activeSlot === 'B' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setActiveSlot('B')}
                    >
                      Select Frame B
                    </button>
                  </div>
                )}

                {(() => {
                  const isEditingB = viewMode === 'compare' && activeSlot === 'B';
                  const currentFrame = isEditingB ? frameB : frameA;
                  const currentVariant = isEditingB ? variantB : variantA;
                  const setCurrentFrame = isEditingB ? setFrameB : setFrameA;
                  const setCurrentVariant = isEditingB ? setVariantB : setVariantA;

                  return (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 10 }}>
                        <div>
                          <span className="eyebrow">
                            {isEditingB ? 'FRAME B (RIGHT)' : 'SWITCH FRAME LIVE'}
                          </span>
                          <h3 className="h-card" style={{ fontSize: '1.3rem', marginTop: 2 }}>
                            {currentFrame?.name}
                          </h3>
                        </div>
                        {currentFrame && (
                          <strong style={{ fontSize: 15 }}>{formatCAD(currentFrame.price_cad)}</strong>
                        )}
                      </div>

                      {currentFrame?.variants?.length > 0 && (
                        <div
                          style={{
                            marginBottom: 14,
                            padding: '10px 12px',
                            background: 'var(--bg-ivory)',
                            borderRadius: 4,
                            border: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.06em' }}>
                            COLOR: {currentVariant?.color_name}
                          </span>
                          <div className="swatches">
                            {currentFrame.variants.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                className={`swatch-dot ${currentVariant?.id === v.id ? 'active' : ''}`}
                                style={{ background: v.color_hex, width: 20, height: 20 }}
                                onClick={() => setCurrentVariant(v)}
                                title={v.color_name}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {currentFrame && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 8, marginBottom: 14 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              addToCart({
                                product_id: currentFrame.id,
                                variant_id: currentVariant?.id || null,
                                item_type: 'product',
                                quantity: 1,
                              })
                            }
                          >
                            <ShoppingBag size={13} /> Add Frame
                          </button>
                          <Link
                            to={`/lenses?frame=${currentFrame.slug}${
                              currentVariant ? `&variant=${currentVariant.id}` : ''
                            }`}
                            className="btn btn-primary btn-sm"
                          >
                            Select Lenses &rarr;
                          </Link>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                        {[
                          ['all', 'All'],
                          ['mens-eyeglasses', "Men's"],
                          ['womens-eyeglasses', "Women's"],
                          ['kids-eyeglasses', "Kids'"],
                          ['luxury-eyeglasses', 'Luxury'],
                        ].map(([slugKey, label]) => (
                          <button
                            key={slugKey}
                            type="button"
                            onClick={() => setTryonCat(slugKey)}
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: 999,
                              border:
                                tryonCat === slugKey
                                  ? '1.5px solid var(--accent)'
                                  : '1px solid var(--border)',
                              background:
                                tryonCat === slugKey ? 'var(--accent-soft)' : '#fff',
                              color: tryonCat === slugKey ? 'var(--accent)' : 'var(--ink-body)',
                              cursor: 'pointer',
                            }}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="tryon-frame-scroll">
                        {frames
                          .filter((f) => tryonCat === 'all' || f.category_slug === tryonCat)
                          .map((f) => {
                            const active = currentFrame?.id === f.id;
                            const defaultVar = f.variants?.[0] || null;
                            return (
                              <button
                                key={f.id}
                                type="button"
                                onClick={() => {
                                  setCurrentFrame(f);
                                  setCurrentVariant(defaultVar);
                                }}
                                style={{
                                  textAlign: 'left',
                                  padding: 8,
                                  borderRadius: 4,
                                  border: active ? '2px solid var(--accent)' : '1px solid var(--border)',
                                  background: active ? 'var(--accent-soft)' : '#fff',
                                }}
                              >
                                <div
                                  style={{
                                    width: '100%',
                                    aspectRatio: '16/10',
                                    borderRadius: 3,
                                    marginBottom: 5,
                                    background: '#fff',
                                    overflow: 'hidden',
                                  }}
                                >
                                  <VariantFrameImage
                                    src={f.primary_image}
                                    variant={active ? currentVariant : defaultVar}
                                    alt={f.name}
                                  />
                                </div>
                                <strong style={{ fontSize: 12, display: 'block', lineHeight: 1.25 }}>
                                  {f.name}
                                </strong>
                                <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                                  {f.shape_name} • {formatCAD(f.price_cad)}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </>
                  );
                })()}
              </div>
            </aside>
          </div>
        </div>
      </section>

      <PhoneQrTryOnModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        session={qrSession}
        loading={qrLoading}
        error={qrError}
        onRefreshSession={() => handleCreateQrSession()}
        onChangeBaseUrl={handleChangeQrBaseUrl}
        onClearSession={handleClearQrSession}
      />
    </>
  );
}
