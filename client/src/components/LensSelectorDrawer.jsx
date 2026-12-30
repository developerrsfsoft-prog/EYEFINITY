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

const QUICK_PD_PRESETS = ['60.0', '62.0', '63.0', '64.0', '66.0'];

function LensPackageGraphic({ previewKey }) {
  if (previewKey === 'blue-cut') {
    return (
      <svg viewBox="0 0 88 66" style={{ width: '100%', maxWidth: 74, height: 'auto' }} aria-hidden="true">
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
      <svg viewBox="0 0 88 66" style={{ width: '100%', maxWidth: 74, height: 'auto' }} aria-hidden="true">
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
      <svg viewBox="0 0 88 66" style={{ width: '100%', maxWidth: 74, height: 'auto' }} aria-hidden="true">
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
      <svg viewBox="0 0 88 66" style={{ width: '100%', maxWidth: 74, height: 'auto' }} aria-hidden="true">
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
  return (
    <svg viewBox="0 0 88 66" style={{ width: '100%', maxWidth: 74, height: 'auto' }} aria-hidden="true">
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
    title: 'With Power (Single Vision Prescription)',
    subtitle: 'Anti Glare Premium (Free), Normal Blue Screen (Free), Owndays Japan Blu+ & iShield',
    badge: 'FREE – C$ 80',
    icon: Eye,
  },
  {
    id: 'zero_power',
    title: 'Zero Power (Non-Prescription)',
    subtitle: 'Blue Screen Blu Photochromatic, Blue Screen Anti Fog & All Tinted Colors',
    badge: 'C$ 15 – C$ 25',
    icon: Shield,
  },
  {
    id: 'reading_power',
    title: 'Add Power / Reading Power (+)',
    subtitle: 'No Addition — No extra charge applied for reading power (+) additions',
    badge: 'NO EXTRA CHARGE',
    icon: Sparkles,
  },
  {
    id: 'progressive',
    title: 'Progressive or Bifocals',
    subtitle: 'Regular Bifocal, Circular Bifocal KT, Normal & Wide View Progressives',
    badge: 'C$ 15 – C$ 110',
    icon: Sparkles,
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
  selectedSize = 'Medium',
  lensPackages = [],
  selectedPackageId,
  onSelectPackageId,
  rxMode,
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
  const [step, setStep] = useState(1);
  const [powerType, setPowerType] = useState('single_vision');
  const [powerSubView, setPowerSubView] = useState('choose');
  const [sameBothEyes, setSameBothEyes] = useState(false);
  const [manualRxFile, setManualRxFile] = useState(null);
  const [rxUploadBusy, setRxUploadBusy] = useState(false);
  const [rxError, setRxError] = useState('');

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

  const visiblePackages = useMemo(() => {
    if (powerType === 'progressive') {
      return lensPackages.filter((p) => p.categoryGroup === 'progressive_bifocal');
    }
    if (powerType === 'zero_power') {
      return lensPackages.filter((p) => p.categoryGroup === 'zero_power');
    }
    return lensPackages.filter((p) => p.categoryGroup === 'single_vision');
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

  const odNeedsAxis = Number(manualRx.od_cyl || 0) !== 0;
  const osNeedsAxis = Number(manualRx.os_cyl || 0) !== 0;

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
      setRxError('Please enter your full name (at least 2 characters) for the prescription.');
      return;
    }
    if (Number(manualRx.od_cyl || 0) !== 0 && !manualRx.od_axis) {
      setRxError('Please enter Right Eye (OD) AXIS (1–180) because CYL is selected.');
      return;
    }
    if (Number(osCyl || 0) !== 0 && !osAxis) {
      setRxError('Please enter Left Eye (OS) AXIS (1–180) because CYL is selected.');
      return;
    }
    if (!manualRxFile) {
      setRxError('Prescription upload is required: please upload a clear photo or PDF of your eye prescription before proceeding.');
      return;
    }

    setRxUploadBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', manualRxFile);
      fd.append('submission_method', 'manual');
      fd.append('patient_name', manualRx.patient_name.trim());
      fd.append('od_sph', manualRx.od_sph || '0.00');
      fd.append('od_cyl', manualRx.od_cyl || '0.00');
      fd.append('od_axis', Number(manualRx.od_cyl || 0) !== 0 ? String(manualRx.od_axis || '') : '');
      fd.append('od_add', (selectedPkg?.needsAddPower || powerType === 'reading_power') ? manualRx.od_add || '+1.50' : '');
      fd.append('os_sph', osSph || '0.00');
      fd.append('os_cyl', osCyl || '0.00');
      fd.append('os_axis', Number(osCyl || 0) !== 0 ? String(osAxis || '') : '');
      fd.append('os_add', (selectedPkg?.needsAddPower || powerType === 'reading_power') ? osAdd || '+1.50' : '');
      fd.append('pd_single', manualRx.pd_single || '63.0');
      fd.append('prescription_date', manualRx.prescription_date || new Date().toISOString().slice(0, 10));
      fd.append('notes', `Manual Rx + Verified Upload (${selectedPkg?.name || 'Optical Lens'})`);

      const res = await apiRequest('/api/prescriptions/upload', {
        method: 'POST',
        body: fd,
        isFormData: true,
      });
      const updatedManual = {
        ...manualRx,
        os_sph: osSph,
        os_cyl: osCyl,
        os_axis: osAxis,
        os_add: osAdd,
      };
      if (sameBothEyes) {
        onChangeManualRx?.(updatedManual);
      }
      onSavedRx?.(res.prescription);
      onChangeRxMode?.('manual');
      if (shouldAddToBag) {
        await onAddConfigured?.({
          overrideRxMode: 'manual',
          overrideSavedRx: res.prescription,
          overrideManualRx: updatedManual,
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
      className="lens-drawer-backdrop"
      onClick={onClose}
    >
      <div className="lens-drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Mobile bottom-sheet handle */}
        <div className="lens-drawer-handle" aria-hidden="true" />

        {/* Top Bar with Back Arrow, Title & Close */}
        <div
          style={{
            padding: '14px 18px 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <ArrowLeft size={15} />
            </button>
            <h2
              style={{
                fontSize: 17.5,
                fontWeight: 700,
                margin: 0,
                color: '#0f172a',
                letterSpacing: '-0.01em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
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
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid #e2e8f0',
              background: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* 3-Step Progress Stepper: 1. Power Type -> 2. Lenses -> 3. Add Power */}
        <div style={{ borderBottom: '1px solid #e2e8f0', flexShrink: 0 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              textAlign: 'center',
              padding: '4px 14px 10px',
            }}
          >
            {[
              { num: 1, label: 'Power Type' },
              { num: 2, label: 'Lenses' },
              { num: 3, label: 'Add Power' },
            ].map((s) => {
              const isDone = step > s.num;
              const isCurrent = step === s.num;
              const canJump =
                s.num === 1 ||
                (s.num === 2 && powerType !== 'frame_only') ||
                (s.num === 3 && Boolean(selectedPkg));
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!canJump}
                  onClick={() => {
                    if (!canJump) return;
                    setRxError('');
                    if (s.num === 3) {
                      setPowerSubView(
                        powerType === 'zero_power' && selectedPkg?.supportsZeroPower
                          ? 'zero_confirm'
                          : 'choose'
                      );
                    }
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
                    opacity: isCurrent || isDone ? 1 : 0.5,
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
                      color: isCurrent ? '#0f172a' : '#64748b',
                    }}
                  >
                    {s.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ height: 3, background: '#e5e7eb', width: '100%', overflow: 'hidden' }}>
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

        {/* Live Frame + Selected Lens Summary Strip */}
        <div
          style={{
            padding: '10px 14px',
            background: 'var(--bg-ivory)',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: 66,
              aspectRatio: '16 / 10',
              background: '#fff',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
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
            <div
              style={{
                fontWeight: 700,
                fontSize: 13,
                color: '#0f172a',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {product.name} • {selectedVariant?.color_name || 'Default'} • Size: {selectedSize}
            </div>
            <div
              style={{
                fontSize: 11.5,
                color: '#64748b',
                marginTop: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                {selectedPkg ? `Frame + ${selectedPkg.name}` : `Frame Only (${formatCAD(framePrice)})`}
              </span>
              {selectedPkg?.isPhotochromic && (
                <button
                  type="button"
                  onClick={onTogglePhotochromic}
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 999,
                    border: '1px solid #cbd5e1',
                    background: photochromicDark ? '#18242e' : '#ffffff',
                    color: photochromicDark ? '#ffffff' : '#0f172a',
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
            <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>
              {formatCAD(totalCad)}
            </div>
          </div>
        </div>

        {/* Scrollable Step Content (ZERO horizontal overflow!) */}
        <div className="lens-drawer-body">
          {/* ================= STEP 1: POWER TYPE ================= */}
          {step === 1 && (
            <>
              <div style={{ fontSize: 13, color: '#475569' }}>
                Choose how you want to wear your <strong>{product.name}</strong> frames:
              </div>

              {POWER_TYPES.map((pt) => {
                const Icon = pt.icon;
                const isSelected = powerType === pt.id;
                return (
                  <button
                    key={pt.id}
                    type="button"
                    className={`ld-card-btn ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleSelectPowerType(pt.id)}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 11,
                        background: isSelected ? 'var(--accent)' : '#f1f5f9',
                        color: isSelected ? '#ffffff' : 'var(--accent)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={20} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                          {pt.title}
                        </span>
                        <span
                          className={`badge ${pt.id === 'single_vision' ? 'badge-teal' : ''}`}
                          style={{ fontSize: 9.5, padding: '2px 7px' }}
                        >
                          {pt.badge}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, lineHeight: 1.4 }}>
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

              {powerType === 'frame_only' && (
                <div
                  style={{
                    marginTop: 4,
                    padding: 15,
                    borderRadius: 14,
                    background: 'var(--bg-ivory)',
                    border: '1.5px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 13, color: '#334155' }}>
                    <strong>Frame Only Selected:</strong> Clear non-prescription demo lenses for{' '}
                    <strong>{formatCAD(framePrice)}</strong>.
                  </div>
                  <div className="ld-actions">
                    <button type="button" className="btn btn-outline" onClick={onClose}>
                      Keep on Page
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingBusy}
                      onClick={onAddFrameOnly}
                    >
                      <ShoppingBag size={14} />{' '}
                      {addingBusy ? 'Adding...' : `Add Frame Only — ${formatCAD(framePrice)}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================= STEP 2: CHOOSE LENS PACKAGE ================= */}
          {step === 2 && (
            <>
              {powerType === 'reading_power' && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: '#eff8f6',
                    border: '1px solid #99f6e4',
                    fontSize: 12.5,
                    color: '#0e4d45',
                    fontWeight: 600,
                  }}
                >
                  Add Power / Reading Power (+): No Addition — No extra charge applied for reading power (+) additions. Choose your lens below:
                </div>
              )}
              {visiblePackages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                const combinedTotal = Number((framePrice + Number(pkg.addonPriceCad || 0)).toFixed(2));
                const showRibbon =
                  pkg.badge === 'FREE INCLUDED' ||
                  pkg.badge === 'MOST POPULAR' ||
                  pkg.badge === 'INDOOR → OUTDOOR' ||
                  pkg.badge === 'FLAGSHIP';

                return (
                  <button
                    key={pkg.id}
                    type="button"
                    className={`ld-pkg-card ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleSelectLensPackage(pkg)}
                  >
                    {showRibbon && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 8,
                          left: 0,
                          background:
                            pkg.badge === 'FREE INCLUDED'
                              ? '#059669'
                              : pkg.badge === 'MOST POPULAR'
                              ? '#0ea5e9'
                              : 'var(--accent)',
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
                        {pkg.badge === 'FREE INCLUDED'
                          ? 'Free Included'
                          : pkg.badge === 'MOST POPULAR'
                          ? 'Popular Choice'
                          : pkg.badge === 'FLAGSHIP'
                          ? 'Flagship Optics'
                          : 'Photochromatic'}
                      </div>
                    )}

                    <div className={`ld-pkg-top ${showRibbon ? 'has-ribbon' : ''}`}>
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
                            fontSize: 10,
                            fontWeight: 600,
                            color: '#1e293b',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            lineHeight: 1.2,
                          }}
                        >
                          <ShieldCheck size={11} color="var(--accent)" style={{ flexShrink: 0 }} />
                          <span>
                            {pkg.warranty
                              .replace(' Optical Warranty', ' Warranty')
                              .replace(' Coating Warranty', ' Warranty')
                              .replace(' Adaptive Warranty', ' Warranty')
                              .replace(' Adaptation Warranty', ' Warranty')}
                          </span>
                        </div>
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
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
                            lineHeight: 1.35,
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

                    <div className="ld-pkg-bottom">
                      <span style={{ color: '#475569', fontWeight: 500 }}>
                        Add-On Rate:{' '}
                        <strong style={{ color: pkg.addonPriceCad === 0 ? '#059669' : '#0f172a', fontSize: 12 }}>
                          {pkg.addonPriceCad === 0 ? 'Free (0 CAD)' : `+${formatCAD(pkg.addonPriceCad)}`}
                        </strong>
                      </span>
                      <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>
                        Total {formatCAD(combinedTotal)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </>
          )}

          {/* ================= STEP 3: EYE POWER / ADD POWER ================= */}
          {step === 3 && selectedPkg && (
            <>
              {rxError && (
                <div
                  className="alert alert-error"
                  style={{
                    padding: '10px 12px',
                    fontSize: 12.5,
                    marginBottom: 2,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span>{rxError}</span>
                </div>
              )}

              {/* Step 3A: Choose Eye Power Method */}
              {powerSubView === 'choose' && (
                <>
                  <div style={{ fontWeight: 700, fontSize: 15.5, color: '#0f172a', marginTop: 2 }}>
                    I know my power
                  </div>

                  <button
                    type="button"
                    className="ld-card-btn"
                    onClick={() => {
                      setRxError('');
                      onChangeRxMode?.('manual');
                      setPowerSubView('manual');
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: '#0f172a',
                      }}
                    >
                      <FileText size={22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                        Enter Power Manually
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        Input OD / OS (SPH, CYL, AXIS, PD) + required prescription upload
                      </div>
                      {savedRx?.submission_method === 'manual' && (
                        <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
                          Saved: OD {savedRx.od_sph} / OS {savedRx.os_sph}
                        </div>
                      )}
                    </div>
                    <ChevronRight size={18} color="#64748b" />
                  </button>

                  <button
                    type="button"
                    className="ld-card-btn"
                    onClick={() => {
                      setRxError('');
                      onChangeRxMode?.('upload');
                      setPowerSubView('upload');
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--accent)',
                      }}
                    >
                      <Upload size={22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                        Upload Prescription
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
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

                  <div style={{ fontWeight: 700, fontSize: 15.5, color: '#0f172a', marginTop: 10 }}>
                    I don&apos;t know my power
                  </div>

                  <button
                    type="button"
                    className="ld-card-btn"
                    onClick={() => handleChooseSubmitLater(false)}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        background: '#ecfdf5',
                        border: '1px solid #a7f3d0',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--accent)',
                      }}
                    >
                      <Headphones size={22} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                        Submit Later
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        Our optical specialists will verify your power after checkout
                      </div>
                    </div>
                    <ChevronRight size={18} color="#64748b" />
                  </button>

                  {selectedPkg.supportsZeroPower && (
                    <button
                      type="button"
                      className="ld-card-btn"
                      style={{ borderStyle: 'dashed', borderColor: 'var(--accent)', background: '#f4fbf9' }}
                      onClick={() => {
                        onChangeRxMode?.('zero_power');
                        setPowerSubView('zero_confirm');
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>
                          Use Zero Power (0.00 Plano — No Rx Needed)
                        </div>
                        <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                          Full {selectedPkg.name} protection without prescription magnification
                        </div>
                      </div>
                      <ChevronRight size={16} color="var(--accent)" />
                    </button>
                  )}
                </>
              )}

              {/* Step 3B: Luxury Responsive Manual Eye Power Entry */}
              {powerSubView === 'manual' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="ld-patient-row">
                    <div className="ld-field">
                      <label className="ld-label" htmlFor="ld-patient-name">
                        Patient Full Name *
                      </label>
                      <input
                        id="ld-patient-name"
                        type="text"
                        className="ld-input"
                        placeholder="e.g. Ayesha Khan"
                        value={manualRx.patient_name}
                        onChange={(e) =>
                          onChangeManualRx?.({ ...manualRx, patient_name: e.target.value })
                        }
                      />
                    </div>

                    <div className="ld-field">
                      <label className="ld-label" htmlFor="ld-pd-select">
                        <span>PD (mm)</span>
                        <span className="ld-label-hint">Avg 63</span>
                      </label>
                      <select
                        id="ld-pd-select"
                        className="ld-select"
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

                  {/* Quick 1-Tap PD Presets */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>
                      Quick PD presets:
                    </span>
                    <div className="ld-pd-chips">
                      {QUICK_PD_PRESETS.map((pdVal) => (
                        <button
                          key={pdVal}
                          type="button"
                          className={`ld-pd-chip ${manualRx.pd_single === pdVal ? 'is-active' : ''}`}
                          onClick={() => onChangeManualRx?.({ ...manualRx, pd_single: pdVal })}
                        >
                          {pdVal}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Modern Toggle Switch Card for "Same power in both eyes" */}
                  <div
                    role="switch"
                    aria-checked={sameBothEyes}
                    tabIndex={0}
                    className="ld-toggle-card"
                    onClick={() => setSameBothEyes((v) => !v)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSameBothEyes((v) => !v);
                      }
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>
                        Same power in both eyes
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        Apply your Right Eye (OD) numbers automatically to Left Eye (OS)
                      </div>
                    </div>
                    <span className={`ld-toggle-switch ${sameBothEyes ? 'is-on' : ''}`} />
                  </div>

                  {/* Right Eye (OD) Card */}
                  <div className="ld-eye-card">
                    <div className="ld-eye-head">
                      <span className="ld-eye-pill">
                        <Eye size={12} /> {sameBothEyes ? 'Both Eyes (OD & OS)' : 'Right Eye (OD)'}
                      </span>
                      <span style={{ fontSize: 11, color: '#64748b' }}>
                        {selectedPkg.indexLabel}
                      </span>
                    </div>

                    <div className={`ld-eye-grid ${selectedPkg.needsAddPower ? 'has-add' : ''}`}>
                      <div className="ld-field">
                        <label className="ld-label">
                          <span>SPH</span>
                          <span className="ld-label-hint">Power</span>
                        </label>
                        <select
                          className="ld-select"
                          value={manualRx.od_sph}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_sph: e.target.value })
                          }
                        >
                          {SPH_OPTIONS.map((v) => (
                            <option key={`od-sph-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="ld-field">
                        <label className="ld-label">
                          <span>CYL</span>
                          <span className="ld-label-hint">Astig.</span>
                        </label>
                        <select
                          className="ld-select"
                          value={manualRx.od_cyl}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_cyl: e.target.value })
                          }
                        >
                          {CYL_OPTIONS.map((v) => (
                            <option key={`od-cyl-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="ld-field">
                        <label className="ld-label">
                          <span>AXIS</span>
                          <span className="ld-label-hint">1–180</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="180"
                          disabled={!odNeedsAxis}
                          placeholder={odNeedsAxis ? 'e.g. 90' : 'Optional'}
                          className="ld-input"
                          value={odNeedsAxis ? manualRx.od_axis : ''}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_axis: e.target.value })
                          }
                        />
                      </div>

                      {selectedPkg.needsAddPower && (
                        <div className="ld-field">
                          <label className="ld-label">
                            <span>ADD</span>
                            <span className="ld-label-hint">Reading</span>
                          </label>
                          <select
                            className="ld-select"
                            value={manualRx.od_add}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, od_add: e.target.value })
                            }
                          >
                            {ADD_OPTIONS.map((v) => (
                              <option key={`od-add-${v}`} value={v}>
                                {v || 'None'}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Left Eye (OS) Card */}
                  {!sameBothEyes && (
                    <div className="ld-eye-card">
                      <div className="ld-eye-head">
                        <span className="ld-eye-pill" style={{ background: '#eff6ff', color: '#1e40af' }}>
                          <Eye size={12} /> Left Eye (OS)
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>0.25 diopter steps</span>
                      </div>

                      <div className={`ld-eye-grid ${selectedPkg.needsAddPower ? 'has-add' : ''}`}>
                        <div className="ld-field">
                          <label className="ld-label">
                            <span>SPH</span>
                            <span className="ld-label-hint">Power</span>
                          </label>
                          <select
                            className="ld-select"
                            value={manualRx.os_sph}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_sph: e.target.value })
                            }
                          >
                            {SPH_OPTIONS.map((v) => (
                              <option key={`os-sph-${v}`} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="ld-field">
                          <label className="ld-label">
                            <span>CYL</span>
                            <span className="ld-label-hint">Astig.</span>
                          </label>
                          <select
                            className="ld-select"
                            value={manualRx.os_cyl}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_cyl: e.target.value })
                            }
                          >
                            {CYL_OPTIONS.map((v) => (
                              <option key={`os-cyl-${v}`} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="ld-field">
                          <label className="ld-label">
                            <span>AXIS</span>
                            <span className="ld-label-hint">1–180</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="180"
                            disabled={!osNeedsAxis}
                            placeholder={osNeedsAxis ? 'e.g. 90' : 'Optional'}
                            className="ld-input"
                            value={osNeedsAxis ? manualRx.os_axis : ''}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_axis: e.target.value })
                            }
                          />
                        </div>

                        {selectedPkg.needsAddPower && (
                          <div className="ld-field">
                            <label className="ld-label">
                              <span>ADD</span>
                              <span className="ld-label-hint">Reading</span>
                            </label>
                            <select
                              className="ld-select"
                              value={manualRx.os_add}
                              onChange={(e) =>
                                onChangeManualRx?.({ ...manualRx, os_add: e.target.value })
                              }
                            >
                              {ADD_OPTIONS.map((v) => (
                                <option key={`os-add-${v}`} value={v}>
                                  {v || 'None'}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Compulsory Prescription Document Upload inside Manual Power Entry */}
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 12,
                      border: manualRxFile
                        ? '1.5px solid var(--accent)'
                        : rxError.toLowerCase().includes('upload')
                        ? '1.5px solid #dc2626'
                        : '1.5px dashed #94a3b8',
                      background: manualRxFile ? '#f0fdf9' : '#f8fafc',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                        Upload Prescription Document *
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          letterSpacing: '0.06em',
                          textTransform: 'uppercase',
                          padding: '2px 7px',
                          borderRadius: 999,
                          background: manualRxFile ? '#d1fae5' : '#fee2e2',
                          color: manualRxFile ? '#065f46' : '#b91c1c',
                        }}
                      >
                        {manualRxFile ? 'Attached' : 'Required'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#475569', lineHeight: 1.4 }}>
                      A photo or PDF of your prescription is required to verify your manual eye power before proceeding.
                    </div>
                    <label
                      className={manualRxFile ? 'btn btn-outline btn-sm' : 'btn btn-accent btn-sm'}
                      style={{ cursor: 'pointer', alignSelf: 'flex-start' }}
                    >
                      <Upload size={13} />
                      <span>
                        {manualRxFile
                          ? `Change File (${manualRxFile.name})`
                          : 'Upload Prescription (JPG, PNG, PDF) *'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          e.target.value = '';
                          if (file) {
                            setManualRxFile(file);
                            setRxError('');
                          }
                        }}
                      />
                    </label>
                    {manualRxFile && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>
                        <CheckCircle2 size={13} />
                        <span>{manualRxFile.name} ready for optician verification</span>
                      </div>
                    )}
                  </div>

                  {/* Clean Full-Width Responsive Action Buttons (ZERO overflow!) */}
                  <div className="ld-actions" style={{ marginTop: 2 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={rxUploadBusy || addingBusy}
                      onClick={() => handleSaveManualAndAdd(false)}
                    >
                      {rxUploadBusy ? 'Saving...' : 'Save & Preview'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={rxUploadBusy || addingBusy}
                      onClick={() => handleSaveManualAndAdd(true)}
                    >
                      <ShoppingBag size={14} />
                      {rxUploadBusy || addingBusy ? 'Saving...' : `Save & Add — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3B: Upload Prescription File */}
              {powerSubView === 'upload' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>
                    Upload a clear photo or PDF of your prescription. Stored privately for optician verification.
                  </div>
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: '28px 16px',
                      borderRadius: 14,
                      border: '2px dashed #cbd5e1',
                      background: '#f8fafc',
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    <Upload size={26} color="var(--accent)" />
                    <span style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                      {rxUploadBusy
                        ? 'Uploading prescription...'
                        : savedRx?.original_filename
                        ? `Uploaded: ${savedRx.original_filename}`
                        : 'Tap to Upload Prescription (JPG, PNG, or PDF)'}
                    </span>
                    <span style={{ fontSize: 11.5, color: '#64748b' }}>
                      Max 8 MB • Encrypted private storage
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleUploadRxFile}
                      style={{ display: 'none' }}
                    />
                  </label>

                  {savedRx?.original_filename && (
                    <div className="ld-actions">
                      <button type="button" className="btn btn-outline" onClick={onClose}>
                        Apply to Frame
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={addingBusy}
                        onClick={() => onAddConfigured?.({ overrideRxMode: 'upload' })}
                      >
                        <ShoppingBag size={14} />{' '}
                        {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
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
                    borderRadius: 14,
                    border: '1.5px solid #a7f3d0',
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
                    Your <strong>{product.name}</strong> with <strong>{selectedPkg.name}</strong> ({selectedPkg.indexLabel}) is ready. You can upload or share your prescription anytime after checkout.
                  </div>
                  <div className="ld-actions">
                    <button type="button" className="btn btn-outline" onClick={onClose}>
                      Apply to Frame
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingBusy}
                      onClick={() => handleChooseSubmitLater(true)}
                    >
                      <ShoppingBag size={14} />{' '}
                      {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3B: Zero Power Confirmation */}
              {powerSubView === 'zero_confirm' && (
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: '1.5px solid #bfdbfe',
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
                  <div className="ld-actions">
                    <button type="button" className="btn btn-outline" onClick={onClose}>
                      Apply to Frame
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={addingBusy}
                      onClick={() => onAddConfigured?.({ overrideRxMode: 'zero_power' })}
                    >
                      <ShoppingBag size={14} />{' '}
                      {addingBusy ? 'Adding...' : `Add to Bag — ${formatCAD(totalCad)}`}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Sticky Footer Bar */}
        <div className="lens-drawer-footer">
          <div>
            <div style={{ fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 600 }}>
              {selectedPkg ? `Frame + ${selectedPkg.shortName}` : 'Frame Only'}
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#0f172a' }}>
              {formatCAD(totalCad)}
            </div>
          </div>

          <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
            <ShieldCheck size={14} /> 100% UV400 &amp; 30-Day Fit
          </div>
        </div>
      </div>
    </div>
  );
}
