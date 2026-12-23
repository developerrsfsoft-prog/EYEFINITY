import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  FileText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { ADD_OPTIONS, CYL_OPTIONS, PD_OPTIONS, SPH_OPTIONS } from '../utils/lensPackages';
import VariantFrameImage from './VariantFrameImage';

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
  addingBusy = false,
}) {
  const [rxUploadBusy, setRxUploadBusy] = useState(false);
  const [rxError, setRxError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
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
  }, [open, onClose]);

  if (!open || !product) return null;

  const framePrice =
    Number(product.price_cad || 0) + Number(selectedVariant?.price_delta_cad || 0);
  const selectedPkg =
    selectedPackageId === 'frame-only'
      ? null
      : lensPackages.find((p) => p.id === selectedPackageId) || null;
  const lensAddon = selectedPkg ? Number(selectedPkg.addonPriceCad || 0) : 0;
  const totalCad = Number((framePrice + lensAddon).toFixed(2));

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
      fd.append('prescription_date', manualRx.prescription_date || new Date().toISOString().slice(0, 10));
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

  const handleSaveManualRx = async () => {
    setRxError('');
    if (!manualRx.patient_name?.trim() || manualRx.patient_name.trim().length < 2) {
      setRxError('Please enter the patient name for your prescription.');
      return;
    }
    if (Number(manualRx.od_cyl || 0) !== 0 && !manualRx.od_axis) {
      setRxError('Please enter Right Eye (OD) AXIS (1–180) when CYL is selected.');
      return;
    }
    if (Number(manualRx.os_cyl || 0) !== 0 && !manualRx.os_axis) {
      setRxError('Please enter Left Eye (OS) AXIS (1–180) when CYL is selected.');
      return;
    }
    setRxUploadBusy(true);
    try {
      const res = await apiRequest('/api/prescriptions/manual', {
        method: 'POST',
        body: {
          patient_name: manualRx.patient_name.trim(),
          od_sph: manualRx.od_sph || '0.00',
          od_cyl: manualRx.od_cyl || '0.00',
          od_axis: Number(manualRx.od_cyl || 0) !== 0 ? String(manualRx.od_axis || '') : '',
          od_add: selectedPkg?.needsAddPower ? manualRx.od_add || '+1.50' : '',
          os_sph: manualRx.os_sph || '0.00',
          os_cyl: manualRx.os_cyl || '0.00',
          os_axis: Number(manualRx.os_cyl || 0) !== 0 ? String(manualRx.os_axis || '') : '',
          os_add: selectedPkg?.needsAddPower ? manualRx.os_add || '+1.50' : '',
          pd_single: manualRx.pd_single || '63.0',
          prescription_date: manualRx.prescription_date || new Date().toISOString().slice(0, 10),
          notes: `Entered on Product Page (${selectedPkg?.name || 'Optical Lens'})`,
        },
      });
      onSavedRx?.(res.prescription);
    } catch (err) {
      setRxError(err.message || 'Please check your prescription values.');
    } finally {
      setRxUploadBusy(false);
    }
  };

  const handleConfirmAndAdd = async () => {
    setRxError('');
    if (selectedPkg && rxMode === 'manual' && savedRx?.submission_method !== 'manual') {
      // Auto-validate & save manual prescription points if user filled them out
      if (!manualRx.patient_name?.trim() || manualRx.patient_name.trim().length < 2) {
        setRxError('Please enter your name above to save your prescription points.');
        return;
      }
      if (Number(manualRx.od_cyl || 0) !== 0 && !manualRx.od_axis) {
        setRxError('Right Eye (OD) AXIS (1–180) is required when CYL is non-zero.');
        return;
      }
      if (Number(manualRx.os_cyl || 0) !== 0 && !manualRx.os_axis) {
        setRxError('Left Eye (OS) AXIS (1–180) is required when CYL is non-zero.');
        return;
      }
    }
    if (selectedPkg && rxMode === 'upload' && !savedRx?.id) {
      setRxError('Please upload your prescription image/PDF first, or choose "Submit Later".');
      return;
    }
    await onAddConfigured?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Lenses and Prescription"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 30, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 560,
          height: '100%',
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(10, 18, 28, 0.24)',
        }}
      >
        {/* Top Drawer Header */}
        <div
          style={{
            padding: '16px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <span className="eyebrow" style={{ marginBottom: 3, display: 'inline-flex', gap: 5 }}>
              <Sparkles size={12} /> SELECT LENSES &amp; PRESCRIPTION
            </span>
            <h2 style={{ fontSize: 19.5, margin: 0, fontFamily: 'var(--font-serif)' }}>
              Choose Frame Only or 5 Optical Lens Varieties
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

        {/* Live Frame + Selected Lens Preview Strip */}
        <div
          style={{
            padding: '12px 22px',
            background: 'var(--bg-ivory)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            style={{
              width: 112,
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
            <div style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--ink)' }}>
              {product.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
              Finish: <strong>{selectedVariant?.color_name || 'Default'}</strong> • Frame{' '}
              <strong>{formatCAD(framePrice)}</strong> • Size{' '}
              <strong>{product.measurement_code || 'Standard'}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <span className="badge badge-teal" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                {selectedPkg ? `Selected: ${selectedPkg.name}` : 'Selected: Frame Only'}
              </span>
              {selectedPkg?.isPhotochromic && (
                <button
                  type="button"
                  onClick={onTogglePhotochromic}
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 999,
                    border: '1px solid var(--border-strong)',
                    background: photochromicDark ? '#18242e' : '#ffffff',
                    color: photochromicDark ? '#ffffff' : 'var(--ink)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Sun size={11} />
                  {photochromicDark ? 'Outdoor UV Tint' : 'Indoor Clear'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Content: Frame Only + 5 Lenses + Prescription Points */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
          }}
        >
          {/* Option 0: Frame Only (Without Lenses) */}
          <button
            type="button"
            onClick={() => onSelectPackageId('frame-only')}
            style={{
              textAlign: 'left',
              padding: '13px 15px',
              borderRadius: 8,
              border:
                selectedPackageId === 'frame-only'
                  ? '2px solid var(--accent)'
                  : '1px solid var(--border)',
              background: selectedPackageId === 'frame-only' ? '#f3faf8' : '#ffffff',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    border:
                      selectedPackageId === 'frame-only'
                        ? '5px solid var(--accent)'
                        : '2px solid var(--border-strong)',
                    flexShrink: 0,
                  }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--ink)' }}>
                    Frame Only (Without Lenses)
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    Non-prescription demo clear lenses • Wear as fashion frame or fit lenses locally
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--ink)' }}>
                  {formatCAD(framePrice)}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>+C$ 0 lenses</div>
              </div>
            </div>
          </button>

          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--ink-muted)',
              marginTop: 4,
            }}
          >
            1. Select Your Lens Variety (Index, Power Points &amp; Pricing)
          </div>

          {/* 5 Curated Lens Varieties with Index, Power Points & Warranty */}
          {lensPackages.map((pkg) => {
            const isActive = selectedPackageId === pkg.id;
            const combined = framePrice + Number(pkg.addonPriceCad || 0);
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => onSelectPackageId(pkg.id)}
                style={{
                  textAlign: 'left',
                  padding: '14px 15px',
                  borderRadius: 8,
                  border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
                  background: isActive ? '#f3faf8' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
                  boxShadow: isActive ? '0 6px 18px rgba(14, 77, 69, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        marginTop: 2,
                        borderRadius: '50%',
                        border: isActive
                          ? '5px solid var(--accent)'
                          : '2px solid var(--border-strong)',
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            background: pkg.previewChipColor,
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--ink)' }}>
                          {pkg.name}
                        </span>
                        <span
                          className={`badge ${pkg.badge === 'MOST POPULAR' ? 'badge-teal' : ''}`}
                          style={{ fontSize: 9.5, padding: '2px 7px' }}
                        >
                          {pkg.badge}
                        </span>
                      </div>

                      {/* Exact Optical Index, Power Points Range & Warranty */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          marginTop: 5,
                          fontSize: 11.5,
                        }}
                      >
                        <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                          {pkg.indexLabel}
                        </span>
                        <span style={{ color: 'var(--ink-muted)' }}>•</span>
                        <span style={{ color: 'var(--ink-body)', fontWeight: 500 }}>
                          {pkg.powerRange}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                        <ShieldCheck size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                        {pkg.warranty}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)' }}>
                      +{formatCAD(pkg.addonPriceCad)}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      Total {formatCAD(combined)}
                    </div>
                  </div>
                </div>

                <ul
                  style={{
                    listStyle: 'none',
                    padding: '9px 0 0 28px',
                    margin: 0,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                    gap: '4px 10px',
                  }}
                >
                  {pkg.features.map((feat) => (
                    <li
                      key={feat}
                      style={{
                        fontSize: 11.5,
                        color: 'var(--ink-body)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <Check size={12} color="var(--accent)" style={{ flexShrink: 0 }} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}

          {/* 2. Prescription & Optical Power Points right inside the Product Page Drawer! */}
          {selectedPkg && (
            <div
              style={{
                marginTop: 6,
                padding: '15px 16px',
                borderRadius: 8,
                background: 'var(--bg-ivory)',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--ink)',
                  marginBottom: 10,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Eye size={13} color="var(--accent)" /> 2. Prescription / Power Points
              </div>

              {/* Rx Method Tabs */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {selectedPkg.supportsZeroPower && (
                  <button
                    type="button"
                    onClick={() => {
                      setRxError('');
                      onChangeRxMode?.('zero_power');
                    }}
                    className={`btn btn-sm ${rxMode === 'zero_power' ? 'btn-accent' : 'btn-outline'}`}
                    style={{ fontSize: 11.5, padding: '6px 10px' }}
                  >
                    Zero Power (No Rx)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRxError('');
                    onChangeRxMode?.('manual');
                  }}
                  className={`btn btn-sm ${rxMode === 'manual' ? 'btn-accent' : 'btn-outline'}`}
                  style={{ fontSize: 11.5, padding: '6px 10px' }}
                >
                  <FileText size={12} /> Enter Rx Points (SPH/CYL/PD)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRxError('');
                    onChangeRxMode?.('upload');
                  }}
                  className={`btn btn-sm ${rxMode === 'upload' ? 'btn-accent' : 'btn-outline'}`}
                  style={{ fontSize: 11.5, padding: '6px 10px' }}
                >
                  <Upload size={12} /> Upload Rx Photo/PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRxError('');
                    onChangeRxMode?.('rx_later');
                  }}
                  className={`btn btn-sm ${rxMode === 'rx_later' ? 'btn-accent' : 'btn-outline'}`}
                  style={{ fontSize: 11.5, padding: '6px 10px' }}
                >
                  Submit After Checkout
                </button>
              </div>

              {rxError && (
                <div
                  className="alert alert-error"
                  style={{
                    padding: '8px 10px',
                    fontSize: 12,
                    marginBottom: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <AlertCircle size={14} style={{ flexShrink: 0 }} />
                  <span>{rxError}</span>
                </div>
              )}

              {/* Tab: Zero Power */}
              {rxMode === 'zero_power' && selectedPkg.supportsZeroPower && (
                <div style={{ fontSize: 12.5, color: 'var(--ink-body)', lineHeight: 1.5 }}>
                  <strong>Zero Power (Plano 0.00):</strong> Your {selectedPkg.name} lenses will be
                  crafted without magnification — ready to ship immediately with full optical coating.
                </div>
              )}

              {/* Tab: Submit Later */}
              {rxMode === 'rx_later' && (
                <div style={{ fontSize: 12.5, color: 'var(--ink-body)', lineHeight: 1.5 }}>
                  <strong>Submit Prescription After Checkout:</strong> Complete your order now and
                  email or upload your prescription from your account — our Canadian opticians verify
                  every order before lens surfacing.
                </div>
              )}

              {/* Tab: Manual Rx Points right here! */}
              {rxMode === 'manual' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 8 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        Patient Full Name *
                      </label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="e.g. Sarah Khan"
                        value={manualRx.patient_name}
                        onChange={(e) =>
                          onChangeManualRx?.({ ...manualRx, patient_name: e.target.value })
                        }
                        style={{ padding: '7px 10px', fontSize: 12.5 }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, display: 'block', marginBottom: 4 }}>
                        PD (mm)
                      </label>
                      <select
                        className="form-select"
                        value={manualRx.pd_single}
                        onChange={(e) =>
                          onChangeManualRx?.({ ...manualRx, pd_single: e.target.value })
                        }
                        style={{ padding: '7px 8px', fontSize: 12.5 }}
                      >
                        {PD_OPTIONS.map((v) => (
                          <option key={v} value={v}>
                            {v} mm
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Right Eye (OD) */}
                  <div
                    style={{
                      background: '#ffffff',
                      padding: 10,
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--accent)' }}>
                      RIGHT EYE (OD)
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: selectedPkg.needsAddPower
                          ? 'repeat(4, minmax(0, 1fr))'
                          : 'repeat(3, minmax(0, 1fr))',
                        gap: 6,
                      }}
                    >
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>SPH</label>
                        <select
                          className="form-select"
                          value={manualRx.od_sph}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_sph: e.target.value })
                          }
                          style={{ padding: '6px', fontSize: 12 }}
                        >
                          {SPH_OPTIONS.map((v) => (
                            <option key={`od-sph-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>CYL</label>
                        <select
                          className="form-select"
                          value={manualRx.od_cyl}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, od_cyl: e.target.value })
                          }
                          style={{ padding: '6px', fontSize: 12 }}
                        >
                          {CYL_OPTIONS.map((v) => (
                            <option key={`od-cyl-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>AXIS</label>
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
                          style={{ padding: '6px', fontSize: 12 }}
                        />
                      </div>
                      {selectedPkg.needsAddPower && (
                        <div>
                          <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>ADD</label>
                          <select
                            className="form-select"
                            value={manualRx.od_add}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, od_add: e.target.value })
                            }
                            style={{ padding: '6px', fontSize: 12 }}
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

                  {/* Left Eye (OS) */}
                  <div
                    style={{
                      background: '#ffffff',
                      padding: 10,
                      borderRadius: 6,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, color: 'var(--accent)' }}>
                      LEFT EYE (OS)
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: selectedPkg.needsAddPower
                          ? 'repeat(4, minmax(0, 1fr))'
                          : 'repeat(3, minmax(0, 1fr))',
                        gap: 6,
                      }}
                    >
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>SPH</label>
                        <select
                          className="form-select"
                          value={manualRx.os_sph}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, os_sph: e.target.value })
                          }
                          style={{ padding: '6px', fontSize: 12 }}
                        >
                          {SPH_OPTIONS.map((v) => (
                            <option key={`os-sph-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>CYL</label>
                        <select
                          className="form-select"
                          value={manualRx.os_cyl}
                          onChange={(e) =>
                            onChangeManualRx?.({ ...manualRx, os_cyl: e.target.value })
                          }
                          style={{ padding: '6px', fontSize: 12 }}
                        >
                          {CYL_OPTIONS.map((v) => (
                            <option key={`os-cyl-${v}`} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>AXIS</label>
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
                          style={{ padding: '6px', fontSize: 12 }}
                        />
                      </div>
                      {selectedPkg.needsAddPower && (
                        <div>
                          <label style={{ fontSize: 10.5, color: 'var(--ink-muted)', display: 'block' }}>ADD</label>
                          <select
                            className="form-select"
                            value={manualRx.os_add}
                            onChange={(e) =>
                              onChangeManualRx?.({ ...manualRx, os_add: e.target.value })
                            }
                            style={{ padding: '6px', fontSize: 12 }}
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

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <button
                      type="button"
                      onClick={handleSaveManualRx}
                      disabled={rxUploadBusy}
                      className="btn btn-outline btn-sm"
                    >
                      {rxUploadBusy ? 'Saving...' : 'Save Prescription Points'}
                    </button>
                    {savedRx?.submission_method === 'manual' && (
                      <span style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>
                        <CheckCircle2 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        Saved (OD {savedRx.od_sph} / OS {savedRx.os_sph})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Tab: Upload Rx Photo / PDF right here! */}
              {rxMode === 'upload' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: '14px 12px',
                      borderRadius: 6,
                      border: '1.5px dashed var(--border-strong)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: 'var(--ink)',
                    }}
                  >
                    <Upload size={15} color="var(--accent)" />
                    {rxUploadBusy
                      ? 'Uploading securely...'
                      : savedRx?.original_filename
                      ? `Uploaded: ${savedRx.original_filename} (Click to replace)`
                      : 'Choose Prescription File (JPG, PNG, or PDF)'}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleUploadRxFile}
                      style={{ display: 'none' }}
                    />
                  </label>
                  {savedRx?.original_filename && (
                    <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600 }}>
                      <CheckCircle2 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                      Prescription attached securely to this frame configuration.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Footer Total + Apply / Add to Bag */}
        <div
          style={{
            padding: '14px 22px',
            borderTop: '1px solid var(--border)',
            background: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {selectedPkg ? `Frame + ${selectedPkg.shortName}` : 'Frame Only (No Lenses)'}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ink)' }}>
              {formatCAD(totalCad)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={12} /> Live preview applied on product page
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onClose}
              title="Close drawer and keep this lens active on the product page"
            >
              Apply &amp; Preview
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={addingBusy || rxUploadBusy}
              onClick={handleConfirmAndAdd}
            >
              <ShoppingBag size={14} />
              {addingBusy
                ? 'Adding...'
                : selectedPkg
                ? 'Add Frame + Lens'
                : 'Add Frame Only'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
