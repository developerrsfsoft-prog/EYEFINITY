import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AlertCircle, Camera, CameraOff, Sparkles, Sun, Upload, X } from 'lucide-react';
import {
  computeFacePose,
  drawTrackedEyewear,
  preloadEyewearSprite,
  smoothFacePose,
} from '../utils/eyewearOverlay';
import {
  getSavedTryOnPhoto,
  setSavedTryOnEnabled,
  setSavedTryOnPhoto,
} from '../utils/tryOnSessionStore';
import {
  getFaceLandmarker,
  isMobileDevice,
  preparePortraitForTryOn,
  prewarmFaceLandmarker,
} from '../utils/faceLandmarkerPool';
import VariantFrameImage from './VariantFrameImage';

const InlineProductTryOn = forwardRef(function InlineProductTryOn(
  {
    product,
    selectedVariant,
    onSelectVariant,
    activeImage,
    onSelectImage,
    supportsTryOn,
    lensPreview = 'none',
    lensLabel = '',
    isPhotochromic = false,
    photochromicDark = true,
    onTogglePhotochromic,
  },
  ref
) {
  const initialSaved = supportsTryOn ? getSavedTryOnPhoto() : null;

  const [engineState, setEngineState] = useState(
    initialSaved?.enabled ? 'photo_active' : 'idle'
  ); // idle | loading_model | requesting_camera | active | photo_active | error
  const [inputMode, setInputMode] = useState(initialSaved?.enabled ? 'photo' : 'camera'); // camera | photo
  const [hasSavedPhoto, setHasSavedPhoto] = useState(Boolean(initialSaved));
  const [statusNote, setStatusNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [telemetry, setTelemetry] = useState(
    initialSaved?.telemetry || {
      faceDetected: false,
      estPdMm: 63.0,
      fitTier: 'Medium',
    }
  );

  const stageTopRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const videoLandmarkerRef = useRef(null);
  const imageLandmarkerRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const smoothPoseRef = useRef(null);
  const lastHudUpdateRef = useRef(0);
  const lastDetectRef = useRef(0);
  const cameraSessionIdRef = useRef(0);
  const photoImgRef = useRef(initialSaved?.img || null);
  const photoPoseRef = useRef(initialSaved?.pose || null);

  const stateRef = useRef({});
  stateRef.current = { product, selectedVariant, lensPreview };

  // Warm up the shared MediaPipe FaceLandmarker immediately when a try-on product opens
  useEffect(() => {
    if (supportsTryOn) {
      prewarmFaceLandmarker('IMAGE', true);
    }
  }, [supportsTryOn]);

  const stopCamera = useCallback(() => {
    cameraSessionIdRef.current += 1;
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
    lastDetectRef.current = 0;
  }, []);

  // Switch back to studio product photo while KEEPING the saved selfie ready to resume in 1 click
  const showProductPhotoView = useCallback(() => {
    stopCamera();
    setSavedTryOnEnabled(false);
    setEngineState('idle');
    setStatusNote('');
    setErrorMessage('');
  }, [stopCamera]);

  const resumeSavedPhoto = useCallback(() => {
    const saved = getSavedTryOnPhoto();
    if (!saved?.img || !saved?.pose) return;
    stopCamera();
    setErrorMessage('');
    setInputMode('photo');
    photoImgRef.current = saved.img;
    photoPoseRef.current = saved.pose;
    setSavedTryOnEnabled(true);
    setTelemetry(saved.telemetry);
    setEngineState('photo_active');
  }, [stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
      // Keep shared singleton landmarkers alive in faceLandmarkerPool for instant reuse!
    };
  }, [stopCamera]);

  const renderCanvasFrame = useCallback((sourceEl, vw, vh, pose, mirrored) => {
    const canvas = canvasRef.current;
    const {
      product: curProduct,
      selectedVariant: curVariant,
      lensPreview: curLensPreview,
    } = stateRef.current;
    if (!canvas || !curProduct) return;

    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }
    const ctx = canvas.getContext('2d');
    ctx.save();
    if (mirrored) {
      ctx.scale(-1, 1);
      ctx.drawImage(sourceEl, -vw, 0, vw, vh);
    } else {
      ctx.drawImage(sourceEl, 0, 0, vw, vh);
    }
    ctx.restore();

    if (pose) {
      drawTrackedEyewear(ctx, pose, curProduct, {
        variant: curVariant,
        lensPreview: curLensPreview,
        scaleAdjust: 1.0,
        verticalOffsetPx: 0,
        showLandmarks: false,
      });
    }
  }, []);

  // Re-render photo mode immediately whenever product, color variant, lens variety, or saved photo mounts
  useEffect(() => {
    if (!product || !supportsTryOn) return undefined;
    let cancelled = false;

    const saved = getSavedTryOnPhoto();
    if (engineState === 'photo_active' && saved?.img && saved?.pose) {
      photoImgRef.current = saved.img;
      photoPoseRef.current = saved.pose;
    }

    preloadEyewearSprite(product, selectedVariant, lensPreview)
      .then(() => {
        if (cancelled) return;
        if (engineState === 'photo_active' && photoImgRef.current && photoPoseRef.current) {
          const img = photoImgRef.current;
          renderCanvasFrame(img, img.naturalWidth, img.naturalHeight, photoPoseRef.current, false);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [engineState, product, selectedVariant, lensPreview, supportsTryOn, renderCanvasFrame]);

  const startTrackingLoop = useCallback(() => {
    const mobile = isMobileDevice();
    const minDetectGapMs = mobile ? 48 : 0;

    const loop = (now) => {
      const video = videoRef.current;
      const landmarker = videoLandmarkerRef.current;

      if (!video || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const vw = video.videoWidth || 640;
      const vh = video.videoHeight || 480;

      // Run MediaPipe face tracking once loaded (throttled gently on mobile for silky smooth FPS)
      if (landmarker && (!minDetectGapMs || now - lastDetectRef.current >= minDetectGapMs)) {
        lastDetectRef.current = now;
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
      }

      const pose = smoothPoseRef.current;
      renderCanvasFrame(video, vw, vh, pose, true);

      if (now - lastHudUpdateRef.current > 180) {
        lastHudUpdateRef.current = now;
        setTelemetry({
          faceDetected: Boolean(pose),
          estPdMm: pose?.estPdMm || 63.0,
          fitTier: pose?.fitTier || 'Medium',
        });
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [renderCanvasFrame]);

  const handleStartCamera = useCallback(async () => {
    stopCamera();
    const sessionId = cameraSessionIdRef.current;
    setErrorMessage('');
    setInputMode('camera');

    if (!navigator.mediaDevices?.getUserMedia) {
      setEngineState('error');
      setErrorMessage(
        'Live camera requires HTTPS or localhost. Click "Upload Image" to try this frame on your photo.'
      );
      return;
    }

    try {
      setEngineState('requesting_camera');
      setStatusNote('Opening camera...');

      const mobile = isMobileDevice();

      // Kick off MediaPipe VIDEO landmarker + eyewear sprite in the background WITHOUT blocking camera open!
      const arInitPromise = Promise.all([
        getFaceLandmarker('VIDEO'),
        preloadEyewearSprite(
          stateRef.current.product,
          stateRef.current.selectedVariant,
          stateRef.current.lensPreview
        ).catch(() => {}),
      ]);

      // 1. Open front camera IMMEDIATELY (~0.3-0.7s on mobile & desktop!)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: mobile ? 640 : 960 },
          height: { ideal: mobile ? 480 : 720 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });

      if (cameraSessionIdRef.current !== sessionId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await new Promise((resolve) => {
          if (video.readyState >= 1) return resolve();
          video.onloadedmetadata = () => resolve();
          setTimeout(resolve, 600);
        });
        await video.play();
      }

      if (cameraSessionIdRef.current !== sessionId) return;

      // Show LIVE camera video on stage IMMEDIATELY while AR tracking finishes attaching!
      setStatusNote(videoLandmarkerRef.current ? '' : 'Syncing AR fit...');
      setEngineState('active');
      startTrackingLoop();

      // 2. Attach MediaPipe FaceLandmarker as soon as it is ready (~0.4-1.5s)
      arInitPromise
        .then(([landmarker]) => {
          if (cameraSessionIdRef.current !== sessionId) return;
          videoLandmarkerRef.current = landmarker;
          setStatusNote('');
        })
        .catch(() => {
          if (cameraSessionIdRef.current !== sessionId) return;
          setStatusNote('');
        });
    } catch (err) {
      stopCamera();
      setEngineState('error');
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setErrorMessage(
          'Camera permission was denied. Allow camera access or click "Upload Image" instead.'
        );
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setErrorMessage(
          'No front camera detected on this device. Click "Upload Image" to try this frame on your photo.'
        );
      } else {
        setErrorMessage(err.message || 'Unable to start live camera.');
      }
    }
  }, [startTrackingLoop, stopCamera]);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    stopCamera();
    setErrorMessage('');
    setInputMode('photo');

    try {
      // Kick off MediaPipe landmarker + eyewear sprite immediately in parallel with fast bitmap decode
      const landmarkerPromise = getFaceLandmarker('IMAGE');
      const spritePromise = preloadEyewearSprite(
        stateRef.current.product,
        stateRef.current.selectedVariant,
        stateRef.current.lensPreview
      ).catch(() => {});

      // 1. Hardware-accelerated decode & 960px crisp downscale (~20ms) -> INSTANT HD preview on stage!
      const prepared = await preparePortraitForTryOn(file, 960, 0.88);
      const sourceCanvas = prepared.canvas;
      photoImgRef.current = sourceCanvas;
      photoPoseRef.current = null;
      setStatusNote('Fitting frame...');
      setEngineState('photo_active');
      requestAnimationFrame(() => {
        renderCanvasFrame(sourceCanvas, prepared.width, prepared.height, null, false);
      });

      // 2. Wait for singleton XNNPACK landmarker + exact frame sprite & detect directly on canvas (~25–45ms)
      const [landmarker] = await Promise.all([landmarkerPromise, spritePromise]);
      imageLandmarkerRef.current = landmarker;

      const result = landmarker.detect(sourceCanvas);
      if (!result?.faceLandmarks?.length) {
        throw new Error('No clear front-facing face detected. Please upload a clear front selfie.');
      }

      const pose = computeFacePose(
        result.faceLandmarks[0],
        prepared.width,
        prepared.height,
        false
      );
      const nextTelemetry = {
        faceDetected: true,
        estPdMm: pose.estPdMm,
        fitTier: pose.fitTier,
      };

      photoPoseRef.current = pose;
      setHasSavedPhoto(true);
      setTelemetry(nextTelemetry);
      setStatusNote('');
      renderCanvasFrame(sourceCanvas, prepared.width, prepared.height, pose, false);

      // 3. Persist compressed JPEG to sessionStorage lazily AFTER frame is already drawn on screen
      window.setTimeout(() => {
        try {
          setSavedTryOnPhoto({
            dataUrl: prepared.getDataUrl(),
            img: sourceCanvas,
            pose,
            telemetry: nextTelemetry,
            enabled: true,
          });
        } catch {}
      }, 40);
    } catch (err) {
      setStatusNote('');
      setEngineState('error');
      setErrorMessage(err.message || 'Could not apply virtual try-on to that photo.');
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      startCameraInline() {
        stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const saved = getSavedTryOnPhoto();
        if (saved?.img && saved?.pose && engineState !== 'photo_active') {
          resumeSavedPhoto();
        } else {
          handleStartCamera();
        }
      },
      focusTryOn() {
        stageTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    }),
    [engineState, handleStartCamera, resumeSavedPhoto]
  );

  const isStageLive = engineState === 'active' || engineState === 'photo_active';
  const isBusy = engineState === 'loading_model' || engineState === 'requesting_camera';
  const showingTryOnInMainBox = supportsTryOn && (isStageLive || isBusy);

  return (
    <div ref={stageTopRef}>
      {/* Hidden video & file input */}
      <video ref={videoRef} playsInline muted style={{ display: 'none' }} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={handleUploadImage}
      />

      {/* Slim, Immediately Visible Try-On Controls Bar DIRECTLY ABOVE the Main Product Image */}
      {supportsTryOn && (
        <div style={{ marginBottom: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            {engineState === 'active' ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={showProductPhotoView}
                style={{ flex: 1, minWidth: 150 }}
              >
                <CameraOff size={14} /> Stop Camera
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={handleStartCamera}
                disabled={isBusy}
                style={{ flex: 1, minWidth: 150 }}
              >
                <Camera size={14} />
                {engineState === 'requesting_camera'
                  ? 'Opening...'
                  : engineState === 'loading_model' && inputMode === 'camera'
                  ? 'Loading...'
                  : 'Enable Live Camera'}
              </button>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onMouseEnter={() => prewarmFaceLandmarker('IMAGE', true)}
              onPointerDown={() => prewarmFaceLandmarker('IMAGE', true)}
              onClick={() => fileInputRef.current?.click()}
              disabled={isBusy}
              style={{ flex: 1, minWidth: 140 }}
            >
              <Upload size={14} />
              {statusNote && inputMode === 'photo'
                ? 'Fitting...'
                : engineState === 'photo_active'
                ? 'Change Image'
                : 'Upload Image'}
            </button>

            {isStageLive ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={showProductPhotoView}
                title="View studio product photo"
              >
                Product Photo
              </button>
            ) : hasSavedPhoto ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={resumeSavedPhoto}
                title="Resume try-on with your saved photo"
              >
                <Sparkles size={13} /> My Face
              </button>
            ) : null}
          </div>

          {errorMessage && (
            <div
              className="alert alert-error"
              style={{
                padding: '8px 10px',
                fontSize: 12,
                marginTop: 8,
                marginBottom: 0,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <AlertCircle size={14} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* External Top Status Bar when Live Camera / Photo Try-On is active (ZERO text covering the face!) */}
      {isStageLive && (
        <div className="tryon-stage-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: telemetry.faceDetected ? '#2dd4bf' : '#f59e0b',
                flexShrink: 0,
              }}
            />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {statusNote
                ? statusNote.toUpperCase()
                : inputMode === 'camera'
                ? 'LIVE CAMERA TRY-ON'
                : 'PHOTO TRY-ON'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span style={{ color: '#99f6e4', fontWeight: 600 }}>
              PD ~{telemetry.estPdMm}mm • {telemetry.fitTier.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={showProductPhotoView}
              title="Back to product photo"
              aria-label="Close try-on and view product photo"
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* MAIN STAGE: Clean, 100% unobstructed face view (larger 3:4 portrait on mobile when Try-On is active!) */}
      <div
        className={`tryon-stage-box ${isStageLive ? 'is-live-tryon has-external-bars' : ''}`}
        style={{
          background: showingTryOnInMainBox ? '#0e151d' : 'var(--bg-card-img)',
          border: isStageLive
            ? '1px solid var(--border-strong)'
            : showingTryOnInMainBox
            ? '1px solid var(--border-strong)'
            : '1px solid var(--border)',
        }}
      >
        {!showingTryOnInMainBox && (
          <VariantFrameImage
            src={activeImage || product.primary_image}
            variant={selectedVariant}
            lensPreview={lensPreview}
            alt={`${product.name}${selectedVariant ? ` in ${selectedVariant.color_name}` : ''}`}
            loading="eager"
          />
        )}

        {/* Studio-mode lens badge (when viewing product photo only — during Try-On it lives in the external caption bar!) */}
        {lensPreview && lensPreview !== 'none' && !showingTryOnInMainBox && (
          <div
            style={{
              position: 'absolute',
              right: 10,
              bottom: 10,
              zIndex: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
            }}
          >
            {isPhotochromic && (
              <button
                type="button"
                onClick={onTogglePhotochromic}
                style={{
                  padding: '5px 10px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: photochromicDark ? 'rgba(15, 23, 30, 0.86)' : 'rgba(255, 255, 255, 0.94)',
                  color: photochromicDark ? '#ffffff' : '#11181c',
                  fontSize: 10.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.16)',
                }}
              >
                <Sun size={11} />
                {photochromicDark ? 'Outdoor UV (Tap for Indoor)' : 'Indoor Clear (Tap for Sun)'}
              </button>
            )}
            <span
              className="tryon-hud-pill"
              style={{
                fontSize: 10.5,
                background: 'rgba(14, 77, 69, 0.9)',
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            >
              LENS: {lensLabel || lensPreview}
            </span>
          </div>
        )}

        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: isStageLive ? 'block' : 'none',
          }}
        />

        {isBusy && (
          <div style={{ textAlign: 'center', color: '#fff', padding: 20, fontSize: 13.5 }}>
            <Camera
              size={30}
              style={{ margin: '0 auto 10px', color: '#5eead4', display: 'block' }}
            />
            {statusNote || 'Opening camera...'}
          </div>
        )}
      </div>

      {/* External Bottom Caption & Lens Bar when Live Try-On is active (keeps the face 100% clear!) */}
      {isStageLive && (
        <div className="tryon-stage-captionbar">
          <span
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              minWidth: 0,
            }}
          >
            {product?.name} — <strong>{selectedVariant?.color_name || 'Default'}</strong>
          </span>

          {lensPreview && lensPreview !== 'none' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {isPhotochromic && (
                <button
                  type="button"
                  onClick={onTogglePhotochromic}
                  style={{
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: '1px solid rgba(255,255,255,0.24)',
                    background: photochromicDark ? 'rgba(255,255,255,0.12)' : '#ffffff',
                    color: photochromicDark ? '#ffffff' : '#11181c',
                    fontSize: 10.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Sun size={11} />
                  {photochromicDark ? 'Outdoor UV' : 'Indoor Clear'}
                </button>
              )}
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 999,
                  background: 'rgba(14, 77, 69, 0.92)',
                  color: '#ffffff',
                  fontSize: 10.5,
                  fontWeight: 600,
                }}
              >
                LENS: {lensLabel || lensPreview}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Visual Finish & Color Selector Strip directly below the Main Image / Try-On Div */}
      {product?.variants?.length > 0 && (
        <div
          className="card-box"
          style={{
            marginTop: 14,
            padding: '14px 16px',
            background: 'var(--bg-ivory)',
            border: '1px solid var(--border)',
            borderRadius: 6,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: '50%',
                  backgroundColor: selectedVariant?.color_hex || '#191C1F',
                  border: '1px solid rgba(17, 24, 28, 0.2)',
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--ink)',
                }}
              >
                Finish: {selectedVariant?.color_name || 'Default'}
              </span>
            </div>

            <div className="swatches" style={{ gap: 7 }}>
              {product.variants.map((v) => (
                <button
                  key={`dot-${v.id}`}
                  type="button"
                  className={`swatch-dot ${selectedVariant?.id === v.id ? 'active' : ''}`}
                  style={{ backgroundColor: v.color_hex, width: 18, height: 18 }}
                  onClick={() => onSelectVariant?.(v)}
                  title={v.color_name}
                  aria-label={`Select finish ${v.color_name}`}
                />
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.min(4, product.variants.length)}, minmax(0, 1fr))`,
              gap: 10,
            }}
          >
            {product.variants.map((v) => {
              const isSelected = selectedVariant?.id === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVariant?.(v)}
                  title={`Try ${v.color_name}`}
                  style={{
                    textAlign: 'left',
                    padding: 8,
                    borderRadius: 6,
                    border: isSelected ? '2px solid var(--accent)' : '1px solid var(--border)',
                    background: '#ffffff',
                    boxShadow: isSelected ? '0 4px 14px rgba(14, 77, 69, 0.12)' : 'none',
                    cursor: 'pointer',
                    transition: 'border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '16 / 10',
                      borderRadius: 4,
                      overflow: 'hidden',
                      background: '#ffffff',
                      marginBottom: 7,
                    }}
                  >
                    <VariantFrameImage
                      src={product.primary_image}
                      variant={v}
                      alt={`${product.name} in ${v.color_name}`}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      minWidth: 0,
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        backgroundColor: v.color_hex,
                        border: '1px solid rgba(17, 24, 28, 0.18)',
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: isSelected ? 600 : 500,
                        color: isSelected ? 'var(--accent)' : 'var(--ink-body)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {v.color_name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Extra gallery thumbnails (shown only if product has additional alternate photos) */}
      {product.images?.length > 1 && (
        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
          {product.images.map((img, idx) => {
            const matchingVariant = product.variants?.[idx] || null;
            const isSelectedThumb = showingTryOnInMainBox
              ? Boolean(matchingVariant && selectedVariant?.id === matchingVariant.id)
              : activeImage === img.image_url;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => {
                  onSelectImage?.(img.image_url);
                  if (showingTryOnInMainBox && matchingVariant && onSelectVariant) {
                    onSelectVariant(matchingVariant);
                  }
                }}
                title={
                  showingTryOnInMainBox && matchingVariant
                    ? `Try ${matchingVariant.color_name} on your face`
                    : img.alt_text || product.name
                }
                style={{
                  width: 92,
                  height: 68,
                  padding: 0,
                  borderRadius: 4,
                  overflow: 'hidden',
                  border: isSelectedThumb ? '2px solid var(--accent)' : '1px solid var(--border)',
                }}
              >
                <img
                  src={img.image_url}
                  alt={img.alt_text || product.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

export default InlineProductTryOn;
