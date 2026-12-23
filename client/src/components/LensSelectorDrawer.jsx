import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileText,
  Glasses,
  Headphones,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { ADD_OPTIONS, CYL_OPTIONS, PD_OPTIONS, SPH_OPTIONS } from '../utils/lensPackages';
import VariantFrameImage from './VariantFrameImage';

/**
 * Custom crisp SVG optical lens illustrations matching the Lenskart-style
 * lens package cards (Anti-Glare, BLU Screen, Photochromic Transition, High-Index 1.67, Progressive).
 */
function LensPackageGraphic({ previewKey }) {
  if (previewKey === 'blue-cut') {
    return (
      <svg viewBox="0 0 88 66" width="76" height="58" aria-hidden="true">
        <defs>
          <linearGradient id="bluLensGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eff6ff" />
            <stop offset="100%" stopColor="#dbeafe" />
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="72" height="50" rx="22" fill="url(#bluLensGrad)" stroke="#cbd5e1" strokeWidth="1.5" />
        <path d="M12 18 L44 33 L18 46" fill="none" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M10 27 L38 38 L16 50" fill="none" stroke="#60a5fa" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M52 14 L68 52" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      </svg>
    );
  }
  if (previewKey === 'photochromic-dark' || previewKey === 'photochromic-clear') {
    return (
      <svg viewBox="0 0 88 66" width="76" height="58" aria-hidden="true">
        <defs>
          <linearGradient id="transLensGrad" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#262c34" />
            <stop offset="48%" stopColor="#525c68" />
            <stop offset="78%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="72" height="50" rx="22" fill="url(#transLensGrad)" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="60" cy="22" r="7" fill="#fbbf24" opacity="0.88" />
        <path d="M22 48 Q44 38 68 46" fill="none" stroke="#f8fafc" strokeWidth="1.5" opacity="0.55" />
      </svg>
    );
  }
  if (previewKey === 'high-index') {
    return (
      <svg viewBox="0 0 88 66" width="76" height="58" aria-hidden="true">
        <defs>
          <linearGradient id="hiLensGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5f3ff" />
            <stop offset="100%" stopColor="#ede9fe" />
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="72" height="50" rx="22" fill="url(#hiLensGrad)" stroke="#c4b5fd" strokeWidth="1.5" />
        <path d="M24 14 L42 52 M36 14 L54 52" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
        <text x="44" y="38" textAnchor="middle" fontSize="12" fontWeight="700" fill="#6d28d9">
          1.67
        </text>
      </svg>
    );
  }
  if (previewKey === 'progressive') {
    return (
      <svg viewBox="0 0 88 66" width="76" height="58" aria-hidden="true">
        <defs>
          <linearGradient id="progLensGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="50%" stopColor="#fffbeb" />
            <stop offset="100%" stopColor="#ecfdf5" />
          </linearGradient>
        </defs>
        <rect x="8" y="8" width="72" height="50" rx="22" fill="url(#progLensGrad)" stroke="#d6d3d1" strokeWidth="1.5" />
        <line x1="18" y1="26" x2="70" y2="26" stroke="#d97706" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
        <line x1="22" y1="41" x2="66" y2="41" stroke="#0e4d45" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
        <text x="44" y="21" textAnchor="middle" fontSize="8" fontWeight="700" fill="#78350f">FAR</text>
        <text x="44" y="36" textAnchor="middle" fontSize="8" fontWeight="700" fill="#44403c">MID</text>
        <text x="44" y="51" textAnchor="middle" fontSize="8" fontWeight="700" fill="#0e4d45">NEAR</text>
      </svg>
    );
  }
  // Default: Anti-Glare Premium
  return (
    <svg viewBox="0 0 88 66" width="76" height="58" aria-hidden="true">
      <defs>
        <linearGradient id="arLensGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#ecfdf5" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="72" height="50" rx="22" fill="url(#arLensGrad)" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M12 18 L44 33 L18 46" fill="none" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 28 L36 39 L16 50" fill="none" stroke="#14b8a6" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M52 14 L68 52" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

const POWER_TYPES = [
  {
    id: 'single_vision',
    title: 'Single Vision',
    subtitle: 'For distance or near vision (Thin, Anti-Glare, Blue-Cut & Photochromic)',
    badge: 'MOST COMMON',
    icon: Eye,
  },
  {
    id: 'progressive',
    title: 'Bifocal / Progressive',
    subtitle: 'Seamless all-distance clarity — far, computer & reading in one lens',
    badge: 'NO-LINE',
    icon: Sparkles,
  },
  {
    id: 'zero_power',
    title: 'Zero Power (Non-Prescription)',
    subtitle: 'Block 95% screen blue light or outdoor UV protection — no Rx needed',
    badge: 'SCREEN PROTECT',
    icon: Shield,
  },
  {
    id: 'frame_only',
    title: 'Frame Only',
    subtitle: 'Buy just the frame with clear demo lenses — no lens cost added',
    badge: '+C$ 0',
    icon: Glasses,
  },
];

export default function LensSelectorDrawer({
  open,
  onClose,
  product,
  selectedVariant,
  lensPackages = [],
  selectedPackageId, // 'frame-only' | package.id
  onSelectPackageId,
  rxMode, // 'rx_later' | 'zero_power' | 'manual' | 'upload'
  onChangeRxMode,
  manualRx,
  onChangeManualRx,
  savedRx,
  onSavedRx,
  photochromicDark,
  onTogglePhotochromic,
  activeLensPreview,
  onAddConfigured,
  onAddFrameOnly,
  addingBusy = false,
}) {
  // 3-step Lenskart-style wizard state:
  // step 1 = Power Type | step 2 = Lenses | step 3 = Add Power (Eye Power)
  const [step, setStep] = useState(1);
  const [powerType, setPowerType] = useState('single_vision');
  // Sub-view inside Step 3: 'choose' | 'manual' | 'upload' | 'submit_later' | 'zero_confirm'
  const [powerSubView, setPowerSubView] = useState('choose');
  const [sameBothEyes, setSameBothEyes] = useState(false);
  const [rxUploadBusy, setRxUploadBusy] = useState(false);
  const [rxError, setRxError] = useState('');

  // Reset cleanly whenever drawer opens
  useEffect(() => {
    if (!open) return undefined;
    setRxError('');
    if (selectedPackageId && selectedPackageId !== 'frame-only') {
      const existingPkg = lensPackages.find((p) => p.id === selectedPackageId);
      if (existingPkg?.needsAddPower) setPowerType('progressive');
      else if (rxMode === 'zero_power') setPowerType('zero_power');
      else setPowerType('single_vision');
      setStep(2);
      setPowerSubView('choose');
    } else {
      setStep(1);
      setPowerSubView('choose');
    }

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Filter / order the 5 lens packages sensibly for the chosen Step 1 Power Type
  const visiblePackages = useMemo(() => {
    if (powerType === 'progressive') {
      return [
        ...lensPackages.filter((p) => p.needsAddPower),
        ...lensPackages.filter((p) => !p.needsAddPower),
      ];
    }
    if (powerType === 'zero_power') {
      return lensPackages.filter((p) => p.supportsZeroPower || p.id === 'anti-glare-basic');
    }
    return lensPackages;
  }, [lensPackages, powerType]);

  if (!open || !product) return null;

  const framePrice =
    Number(product.price_cad || 0) + Number(selectedVariant?.price_delta_cad || 0);
  const selectedPkg =
    selectedPackageId === 'frame-only'
      ? null
      : lensPackages.find((p) => p.id === selectedPackageId) || null;
  const lensAddon = selectedPkg ? Number(selectedPkg.addonPriceCad || 0) : 0;
  const totalCad = Number((framePrice + lensAddon).toFixed(2));

  const handleSelectPowerType = (typeId) => {
    setRxError('');
    setPowerType(typeId);
    if (typeId === 'frame_only') {
      onSelectPackageId?.('frame-only');
      onChangeRxMode?.('zero_power');
      return;
    }
    if (typeId === 'zero_power') {
      onChangeRxMode?.('zero_power');
    } else if (rxMode === 'zero_power') {
      onChangeRxMode?.('rx_later');
    }
    setStep(2);
  };

  const handleSelectLensPackage = (pkg) => {
    setRxError('');
    onSelectPackageId?.(pkg.id);
    if (powerType === 'zero_power' && pkg.supportsZeroPower) {
      onChangeRxMode?.('zero_power');
      setPowerSubView('zero_confirm');
    } else {
      setPowerSubView('choose');
    }
    setStep(3);
  };

  const handleBack = () => {
    setRxError('');
    if (step === 3 && powerSubView !== 'choose' && powerSubView !== 'zero_confirm') {
      setPowerSubView('choose');
      return;
    }
    if (step > 1) {
      setStep((s) => s - 1);
    } else {
      onClose?.();
    }
  };

  const handleUploadRxFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRxError('');
    setRxUploadBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('patient_name', manualRx.patient_name || 'Customer');
      fd.append('pd_single', manualRx.pd_single || '63.0');
      fd.append(
        'prescription_date',
        manualRx.prescription_date || new Date().toISOString().slice(0, 10)
      );
      const res = await apiRequest('/api/prescriptions/upload', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      onSavedRx?.(res.prescription);
      onChangeRxMode?.('upload');
    } catch (err) {
      setRxError(err.message || 'Could not upload prescription file.');
    } finally {
      setRxUploadBusy(false);
    }
  };

  const handleSaveManualAndAdd = async (shouldAddToBag = true) => {
    setRxError('');
    const osSph = sameBothEyes ? manualRx.od_sph : manualRx.os_sph;
    const osCyl = sameBothEyes ? manualRx.od_cyl : manualRx.os_cyl;
    const osAxis = sameBothEyes ? manualRx.od_axis : manualRx.os_axis;
    const osAdd = sameBothEyes ? manualRx.od_add : manualRx.os_add;

    if (!manualRx.patient_name?.trim() || manualRx.patient_name.trim().length < 2) {
      setRxError('Please enter your name (at least 2 characters) for the prescription.');
      return;
    }
    if (Number(manualRx.od_cyl || 0) !== 0 && !manualRx.od_axis) {
      setRxError('Please enter Right Eye (OD) AXIS (1–180) when CYL is provided.');
      return;
    }
    if (Number(osCyl || 0) !== 0 && !osAxis) {
      setRxError('Please enter Left Eye (OS) AXIS (1–180) when CYL is provided.');
      return;
    }

    setRxUploadBusy(true);
    try {
      const payload = {
        patient_name: manualRx.patient_name.trim(),
        od_sph: manualRx.od_sph || '0.00',
        od_cyl: manualRx.od_cyl || '0.00',
        od_axis: Number(manualRx.od_cyl || 0) !== 0 ? String(manualRx.od_axis || '') : '',
        od_add: selectedPkg?.needsAddPower ? manualRx.od_add || '+1.50' : '',
        os_sph: osSph || '0.00',
        os_cyl: osCyl || '0.00',
        os_axis: Number(osCyl || 0) !== 0 ? String(osAxis || '') : '',
        os_add: selectedPkg?.needsAddPower ? osAdd || '+1.50' : '',
        pd_single: manualRx.pd_single || '63.0',
        prescription_date: manualRx.prescription_date || new Date().toISOString().slice(0, 10),
        notes: `Entered in Lens Drawer (${selectedPkg?.name || 'Optical Lens'})`,
      };
      const res = await apiRequest('/api/prescriptions/manual', {
        method: 'POST',
        body: payload,
      });
      if (sameBothEyes) {
        onChangeManualRx?.({
          ...manualRx,
          os_sph: osSph,
          os_cyl: osCyl,
          os_axis: osAxis,
          os_add: osAdd,
        });
      }
      onSavedRx?.(res.prescription);
      onChangeRxMode?.('manual');
      if (shouldAddToBag) {
        await onAddConfigured?.({
          overrideRxMode: 'manual',
          overrideSavedRx: res.prescription,
          overrideManualRx: { ...manualRx, os_sph: osSph, os_cyl: osCyl, os_axis: osAxis, os_add: osAdd },
        });
      } else {
        onClose?.();
      }
    } catch (err) {
      setRxError(err.message || 'Please check your prescription values.');
    } finally {
      setRxUploadBusy(false);
    }
  };

  const handleChooseSubmitLater = async (shouldAddToBag = false) => {
    setRxError('');
    onChangeRxMode?.('rx_later');
    setPowerSubView('submit_later');
    if (shouldAddToBag) {
      await onAddConfigured?.({ overrideRxMode: 'rx_later' });
    }
  };

  const headerTitle =
    step === 1
      ? 'Select Power Type'
      : step === 2
      ? 'Choose Lens Package'
      : powerSubView === 'manual'
      ? 'Enter Power Manually'
      : powerSubView === 'upload'
      ? 'Upload Prescription'
      : 'Eye Power';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Lenses and Eye Power"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 30, 0.56)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 490,
          height: '100%',
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(10, 18, 28, 0.24)',
        }}
      >
        {/* Top Bar with Back Arrow, Step Title & Close */}
        <div
          style={{
            padding: '15px 20px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                border: '1px solid var(--border)',
                background: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={15} />
            </button>
            <h2
              style={{
                fontSize: 18,
                fontWeight: 700,
                margin: 0,
                color: 'var(--ink)',
                letterSpacing: '-0.01em',
              }}
            >
              {headerTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lens selector"
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              border: '1px solid var(--border)',
              background: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Exact Lenskart-Style 3-Step Progress Stepper: 1. Power Type -> 2. Lenses -> 3. Add Power */}
        <div style={{ padding: '6px 20px 0', borderBottom: '1px solid var(--border)' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              textAlign: 'center',
              paddingBottom: 10,
              position: 'relative',
            }}
          >
            {[
              { num: 1, label: 'Power Type' },
              { num: 2, label: 'Lenses' },
              { num: 3, label: 'Add Power' },
            ].map((s) => {
              const isDone = step > s.num;
              const isCurrent = step === s.num;
              const canJump = s.num === 1 || (s.num === 2 && powerType !== 'frame_only') || (s.num === 3 && Boolean(selectedPkg));
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (!canJump) return;
                    setRxError('');
                    if (s.num === 3) setPowerSubView(powerType === 'zero_power' && selectedPkg?.supportsZeroPower ? 'zero_confirm' : 'choose');
                    setStep(s.num);
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px 0',
                    cursor: canJump ? 'pointer' : 'default',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    opacity: isCurrent || isDone ? 1 : 0.52,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      background: isDone ? '#10b981' : isCurrent ? '#0f172a' : '#e2e8f0',
                      color: isDone || isCurrent ? '#ffffff' : '#64748b',
                    }}
                  >
                    {isDone ? <Check size={13} strokeWidth={3} /> : s.num}
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: isCurrent ? 700 : 500,
                      color: isCurrent ? '#0f172a' : 'var(--ink-muted)',
                    }}
                  >
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Bottom Active Step Progress Bar */}
          <div style={{ height: 3, background: '#e5e7eb', margin: '0 -20px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${(step / 3) * 100}%`,
                background: 'var(--accent)',
                transition: 'width 0.25s ease',
              }}
            />
          </div>
        </div>

        {/* Compact Live Frame + Active Lens Preview Strip */}
        <div
          style={{
            padding: '10px 20px',
            background: 'var(--bg-ivory)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 82,
              aspectRatio: '16 / 10',
              background: '#fff',
              border: '1px solid var(--border)',
              borderRadius: 6,
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <VariantFrameImage
              src={product.primary_image}
              variant={selectedVariant}
              lensPreview={activeLensPreview}
              alt={product.name}
              loading="eager"
            />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--ink)' }}>
              {product.name} • {selectedVariant?.color_name || 'Default'}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span>
                {selectedPkg
                  ? `Frame + ${selectedPkg.name}`
                  : `Frame Only (${formatCAD(framePrice)})`}
              </span>
              {selectedPkg?.isPhotochromic && (
                <button
                  type="button"
                  onClick={onTogglePhotochromic}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    padding: '1px 7px',
                    borderRadius: 999,
                    border: '1px solid var(--border-strong)',
                    background: photochromicDark ? '#18242e' : '#ffffff',
                    color: photochromicDark ? '#ffffff' : 'var(--ink)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <Sun size={10} />
                  {photochromicDark ? 'Outdoor UV' : 'Indoor Clear'}
                </button>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink)' }}>
              {formatCAD(totalCad)}
            </div>
          </div>
        </div>

        {/* Scrollable Step Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* ================= STEP 1: SELECT POWER TYPE ================= */}
          {step === 1 && (
            <>
              <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 2 }}>
                Choose how you want to use your <strong>{product.name}</strong> frames:
              </div>

              {POWER_TYPES.map((pt) => {
                const Icon = pt.icon;
                const isSelected = powerType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => handleSelectPowerType(pt.id)}
                    style={{
                      textAlign: 'left',
                      padding: '15px 16px',
                      borderRadius: 12,
                      border: isSelected ? '2px solid var(--accent)' : '1px solid #e2e8f0',
                      background: isSelected ? '#f4fbf9' : '#ffffff',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
                    }}
                  >
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 10,
                        background: isSelected ? 'var(--accent)' : '#f1f5f9',
                        color: isSelected ? '#ffffff' : 'var(--accent)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={21} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--ink)' }}>
                          {pt.title}
                        </span>
                        <span
                          className={`badge ${pt.id === 'single_vision' ? 'badge-teal' : ''}`}
                          style={{ fontSize: 9.5, padding: '2px 7px' }}
                        >
                          {pt.badge}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3, lineHeight: 1.4 }}>
                        {pt.subtitle}
                      </div>
                    </div>
                    <span
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: '#0f172a',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <ChevronRight size={14} />
                    </span>
                  </button>
                );
              })}

              {/* Instant Frame-Only Confirmation Box when Frame Only is selected */}
              {powerType === 'frame_only' && (
                <div
                  style={{
                    marginTop: 6,
                    padding: '15px 16px',
                    borderRadius: 10,
                    background: 'var(--bg-ivory)',
                    border: '1px solid var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ fontSize: 13, color: 'var(--ink-body)' }}>
                    <strong>Frame Only Selected:</strong> Includes clear non-prescription demo
                    lenses for <strong>{formatCAD(framePrice)}</strong>.
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={onClose}
                      style={{ flex: 1 }}
                    >
                      Keep on Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={addingBusy}
                      onClick={onAddFrameOnly}
                      style={{ flex: 1.3 }}
                    >
                      <ShoppingBag size={14} /> {addingBusy ? 'Adding...' : `Add Frame Only — ${formatCAD(framePrice)}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================= STEP 2: CHOOSE LENS PACKAGE (Matches Screenshot 2!) ================= */}
          {step === 2 && (
            <>
              {visiblePackages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                const combinedTotal = Number((framePrice + Number(pkg.addonPriceCad || 0)).toFixed(2));
                const showRibbon = pkg.badge === 'MOST POPULAR' || pkg.badge === 'INDOOR → OUTDOOR';

                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => handleSelectLensPackage(pkg)}
                    style={{
                      position: 'relative',
                      textAlign: 'left',
                      padding: 0,
                      borderRadius: 12,
                      border: isSelected ? '2px solid var(--accent)' : '1px solid #e2e8f0',
                      background: '#ffffff',
                      boxShadow: isSelected
                        ? '0 8px 22px rgba(14, 77, 69, 0.14)'
                        : '0 2px 8px rgba(15, 23, 42, 0.05)',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
                    }}
                  >
                    {showRibbon && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 0,
                          background: pkg.badge === 'MOST POPULAR' ? '#0ea5e9' : 'var(--accent)',
                          color: '#ffffff',
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 10px 2px 8px',
                          borderTopRightRadius: 999,
                          borderBottomRightRadius: 999,
                          letterSpacing: '0.03em',
                          zIndex: 2,
                        }}
                      >
                        {pkg.badge === 'MOST POPULAR' ? 'Screen Friendly' : 'Transitions Adaptive'}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '104px 1fr',
                        gap: 12,
                        padding: showRibbon ? '26px 14px 12px' : '14px 14px 12px',
                        alignItems: 'center',
                      }}
                    >
                      {/* Left: Custom Lens SVG + Warranty */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          textAlign: 'center',
                          gap: 6,
                        }}
                      >
                        <LensPackageGraphic previewKey={pkg.previewKey} />
                        <div
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            color: '#1e293b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <ShieldCheck size={12} color="var(--accent)" />
                          {pkg.warranty.replace(' Optical Warranty', ' Warranty').replace(' Coating Warranty', ' Warranty').replace(' Adaptive Warranty', ' Warranty').replace(' Adaptation Warranty', ' Warranty')}
                        </div>
                      </div>

                      {/* Right: Title, Arrow, Bulleted Specs, Index & Power Points */}
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 6,
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                            {pkg.name}
                          </span>
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              background: '#0f172a',
                              color: '#ffffff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <ChevronRight size={13} />
                          </span>
                        </div>

                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: 'var(--accent)',
                            marginBottom: 6,
                          }}
                        >
                          {pkg.indexLabel} • {pkg.powerRange}
                        </div>

                        <ul
                          style={{
                            listStyle: 'none',
                            padding: 0,
                            margin: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          {pkg.features.slice(0, 3).map((feat) => (
                            <li
                              key={feat}
                              style={{
                                fontSize: 12,
                                color: '#334155',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <Zap size={12} color="#0e4d45" style={{ flexShrink: 0 }} />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Bottom Price Row matching Screenshot 2 ("Frame + Lens: C$ XX.00") */}
                    <div
                      style={{
                        borderTop: '1px solid #f1f5f9',
                        padding: '9px 14px',
                        background: '#fafbfc',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: 12.5,
                      }}
                    >
                      <span style={{ color: '#475569', fontWeight: 500 }}>
                        Frame + Lens{' '}
                        <span style={{ color: '#94a3b8', fontSize: 11 }}>
                          (+{formatCAD(pkg.addonPriceCad)} lenses)
                        </span>
                      </span>
                      <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 13.5 }}>
                        {formatCAD(combinedTotal)}{' '}
                        <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 11.5 }}>
                          | UV400 Included
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </>
          )}

          {/* ================= STEP 3: EYE POWER / ADD POWER (Matches Screenshot 3!) ================= */}
          {step === 3 && selectedPkg && (
            <>
              {rxError && (
                <div
                  className="alert alert-error"
                  style={{
                    padding: '9px 12px',
                    fontSize: 12.5,
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span>{rxError}</span>
                </div>
              )}

              {/* Step 3A: Main "Eye Power" Choice Cards (EXACT Screenshot 3 layout!) */}
              {powerSubView === 'choose' && (
                <>
                  <div style={{ fontWeight: 700, fontSize: 16, color: '#0f172a', marginTop: 2 }}>
                    I know my power
                  </div>

                  {/* Card 1: Enter Power Manually */}
                  <button
                    type="button"
                    onClick={() => {
                      setRxError('');
                      onChangeRxMode?.('manual');
                      setPowerSubView('manual');
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '15px 16px',
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: '#0f172a',
                      }}
                    >
                      <FileText size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                        Enter Power Manually
                      </div>
                      <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                        Input your latest eye prescription (OD / OS • SPH, CYL, AXIS, PD)
                      </div>
                      {savedRx?.submission_method === 'manual' && (
                        <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
                          Saved: OD {savedRx.od_sph} / OS {savedRx.os_sph}
                        </div>
                      )}
                    </div>
                    <ChevronRight size={18} color="#64748b" />
                  </button>

                  {/* Card 2: Upload Prescription */}
                  <button
                    type="button"
                    onClick={() => {
                      setRxError('');
                      onChangeRxMode?.('upload');
                      setPowerSubView('upload');
                    }}
                    style={{
                      textAlign: 'left',
                      padding: '15px 16px',
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 10,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--accent)',
                      }}
                    >
                      <Upload size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                        Upload Prescription
                      </div>
                      <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                        Upload an image or PDF of your eye prescription
                      </div>
                      {savedRx?.original_filename && (
                        <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
                          Uploaded: {savedRx.original_filename}
                        </div>
                      )}
                    </div>
                    <ChevronRight size={18} color="#64748b" />
                  </button>

                  <div style={{ fontWeight: 700, fontSize: 16, color: '#0f172a', marginTop: 12 }}>
                    I don&apos;t know my power
                  </div>

                  {/* Card 3: Submit Later */}
                  <button
                    type="button"
                    onClick={() => handleChooseSubmitLater(false)}
                    style={{
                      textAlign: 'left',
                      padding: '15px 16px',
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      background: '#ffffff',
                      boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: 10,
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--accent)',
                      }}
                    >
                      <Headphones size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}>
                        Submit Later
                      </div>
                      <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                        Our optical specialists will verify your power after checkout
                      </div>
                    </div>
                    <ChevronRight size={18} color="#64748b" />
                  </button>

                  {selectedPkg.supportsZeroPower && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeRxMode?.('zero_power');
                        setPowerSubView('zero_confirm');
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '13px 16px',
                        borderRadius: 12,
                        border: '1px dashed var(--accent)',
                        background: '#f4fbf9',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>
                          Use Zero Power (0.00 Plano — No Rx Needed)
                        </div>
                        <div style={{ fontSize: 12, color: '#475569' }}>
                          Keep full {selectedPkg.name} protection without prescription magnification
                        </div>
                      </div>
                      <ChevronRight size={16} color="var(--accent)" />
                    </button>
                  )}
                </>
              )}

              {/* Step 3B: Enter Power Manually (OD / OS Table) */}
              {powerSubView === 'manual' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 125px', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Patient Name *
                      </label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Ayesha Khan"
                        value={manualRx.patient_name}
                        onChange={(e) =>
                          onChangeManualRx?.({ ...manualRx, patient_name: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        PD (mm)
                      </label>
                      <select
                        className="form-select"
                        value={manualRx.pd_single}
                        onChange={(e) =>
                          onChangeManualRx?.({ ...manualRx, pd_single: e.target.value })
                        }
                      >
                        {PD_OPTIONS.map((v) => (
                          <option key={v} value={v}>
                            {v} mm
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                      fontWeight: 500,
                      color: '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={sameBothEyes}
                      onChange={(e) => setSameBothEyes(e.target.checked)}
                    />
                    I have the same power in both eyes
                  </label>

                  {/* Right Eye (OD) */}
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                    }}
                  >
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>
                      {sameBothEyes ? 'BOTH EYES (OD & OS)' : 'RIGHT EYE (OD)'}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: selectedPkg.needsAddPower
                          ? 'repeat(4, minmax(0, 1fr))'
                          : 'repeat(3, minmax(0, 1fr))',
                        gap: 8,
                      }}
                    >
                      <div>
                        <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>SPH</label>
                        <select
                          className="form-select"
                          value={manualRx.od_sph}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_sph: e.target.value })
                          }
                        >
                          {SPH_OPTIONS.map((v) => (
                            <option key={`od-sph-${v}`} value={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>CYL</label>
                        <select
                          className="form-select"
                          value={manualRx.od_cyl}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_cyl: e.target.value })
                          }
                        >
                          {CYL_OPTIONS.map((v) => (
                            <option key={`od-cyl-${v}`} value={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>AXIS</label>
                        <input
                          type="number"
                          min="1"
                          max="180"
                          placeholder="1-180"
                          className="form-input"
                          value={manualRx.od_axis}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_axis: e.target.value })
                          }
                        />
                      </div>
                      {selectedPkg.needsAddPower && (
                        <div>
                          <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>ADD</label>
                          <select
                            className="form-select"
                            value={manualRx.od_add}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, od_add: e.target.value })
                            }
                          >
                            {ADD_OPTIONS.map((v) => (
                              <option key={`od-add-${v}`} value={v}>{v || 'None'}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Left Eye (OS) */}
                  {!sameBothEyes && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid #e2e8f0',
                        background: '#f8fafc',
                      }}
                    >
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>
                        LEFT EYE (OS)
                      </div>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: selectedPkg.needsAddPower
                            ? 'repeat(4, minmax(0, 1fr))'
                            : 'repeat(3, minmax(0, 1fr))',
                          gap: 8,
                        }}
                      >
                        <div>
                          <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>SPH</label>
                          <select
                            className="form-select"
                            value={manualRx.os_sph}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_sph: e.target.value })
                            }
                          >
                            {SPH_OPTIONS.map((v) => (
                              <option key={`os-sph-${v}`} value={v}>{v}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>CYL</label>
                          <select
                            className="form-select"
                            value={manualRx.os_cyl}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_cyl: e.target.value })
                            }
                          >
                            {CYL_OPTIONS.map((v) => (
                              <option key={`os-cyl-${v}`} value={v}>{v}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>AXIS</label>
                          <input
                            type="number"
                            min="1"
                            max="180"
                            placeholder="1-180"
                            className="form-input"
                            value={manualRx.os_axis}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_axis: e.target.value })
                            }
                          />
                        </div>
                        {selectedPkg.needsAddPower && (
                          <div>
                            <label style={{ fontSize: 11, color: '#64748b', display: 'block', marginBottom: 3 }}>ADD</label>
                            <select
                              className="form-select"
                              value={manualRx.os_add}
                              onChange={(e) =>
                                onChangeManualRx?.({ ...manualRx, os_add: e.target.value })
                              }
                            >
                              {ADD_OPTIONS.map((v) => (
                                <option key={`os-add-${v}`} value={v}>{v || 'None'}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={rxUploadBusy || addingBusy}
                      onClick={() => handleSaveManualAndAdd(false)}
                      style={{ flex: 1 }}
                    >
                      {rxUploadBusy ? 'Saving...' : 'Save & Preview on Frame'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={rxUploadBusy || addingBusy}
                      onClick={() => handleSaveManualAndAdd(true)}
                      style={{ flex: 1.3 }}
                    >
                      <ShoppingBag size={15} />
                      {rxUploadBusy || addingBusy ? 'Saving...' : `Save & Add — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3B: Upload Prescription File */}
              {powerSubView === 'upload' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ fontSize: 13, color: '#475569' }}>
                    Upload a clear photo or PDF of your prescription. Stored privately for optician verification.
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: '26px 16px',
                      borderRadius: 12,
                      border: '2px dashed #cbd5e1',
                      background: '#f8fafc',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <Upload size={26} color="var(--accent)" />
                    <span style={{ fontWeight: 600, fontSize: 14, color: '#0f172a' }}>
                      {rxUploadBusy
                        ? 'Uploading prescription...'
                        : savedRx?.original_filename
                        ? `Uploaded: ${savedRx.original_filename}`
                        : 'Click to Upload Prescription (JPG, PNG, or PDF)'}
                    </span>
                    <span style={{ fontSize: 11.5, color: '#64748b' }}>Max 8 MB • Encrypted private storage</span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleUploadRxFile}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {savedRx?.original_filename && (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={onClose}
                        style={{ flex: 1 }}
                      >
                        Apply to Frame
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={addingBusy}
                        onClick={() => onAddConfigured?.({ overrideRxMode: 'upload' })}
                        style={{ flex: 1.3 }}
                      >
                        <ShoppingBag size={15} /> {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3B: Submit Later Confirmation */}
              {powerSubView === 'submit_later' && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid #a7f3d0',
                    background: '#f0fdf9',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--accent)', fontSize: 15 }}>
                    <CheckCircle2 size={18} /> Submit Prescription Later Selected
                  </div>
                  <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
                    Your <strong>{product.name}</strong> with <strong>{selectedPkg.name}</strong> ({selectedPkg.indexLabel}) is ready. After checkout, you can upload or email your prescription anytime before lens surfacing.
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={onClose}
                      style={{ flex: 1 }}
                    >
                      Apply to Product Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingBusy}
                      onClick={() => handleChooseSubmitLater(true)}
                      style={{ flex: 1.3 }}
                    >
                      <ShoppingBag size={15} /> {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3B: Zero Power Confirmation */}
              {powerSubView === 'zero_confirm' && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid #bfdbfe',
                    background: '#eff6ff',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#1d4ed8', fontSize: 15 }}>
                    <CheckCircle2 size={18} /> Zero Power (0.00 Plano) Ready
                  </div>
                  <div style={{ fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
                    <strong>{product.name}</strong> with <strong>{selectedPkg.name}</strong> (Zero Power — no prescription required).
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={onClose}
                      style={{ flex: 1 }}
                    >
                      Apply to Product Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingBusy}
                      onClick={() => onAddConfigured?.({ overrideRxMode: 'zero_power' })}
                      style={{ flex: 1.3 }}
                    >
                      <ShoppingBag size={15} /> {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Clean Sticky Footer Bar */}
        <div
          style={{
            padding: '13px 20px',
            borderTop: '1px solid var(--border)',
            background: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
              {selectedPkg ? `Frame + ${selectedPkg.shortName}` : 'Frame Only'}
            </div>
            <div style={{ fontSize: 19, fontWeight: 700, color: '#0f172a' }}>
              {formatCAD(totalCad)}
            </div>
          </div>

          <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={14} /> 100% UV400 &amp; 30-Day Fit Guarantee
          </div>
        </div>
      </div>
    </div>
  );
}
