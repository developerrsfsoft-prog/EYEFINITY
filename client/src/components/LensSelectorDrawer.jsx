import React, { useEffect } from 'react';
import { Check, CheckCircle2, FileText, ShoppingBag, Sparkles, Sun, X } from 'lucide-react';
import { formatCAD } from '../api/client';
import VariantFrameImage from './VariantFrameImage';

export default function LensSelectorDrawer({
  open,
  onClose,
  product,
  selectedVariant,
  lensPackages = [],
  selectedPackageId, // 'frame-only' | package.id
  onSelectPackageId,
  powerMode, // 'rx_later' | 'zero_power'
  onChangePowerMode,
  photochromicDark,
  onTogglePhotochromic,
  activeLensPreview,
  onAddConfigured,
  onOpenFullRxWizard,
  addingBusy = false,
}) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Select Eyeglass Lenses"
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
          maxWidth: 520,
          height: '100%',
          background: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '-12px 0 40px rgba(10, 18, 28, 0.22)',
        }}
      >
        {/* Top Drawer Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <span className="eyebrow" style={{ marginBottom: 4, display: 'inline-flex', gap: 5 }}>
              <Sparkles size={12} /> LENS STUDIO • 5 OPTICAL VARIETIES
            </span>
            <h2 style={{ fontSize: 20, margin: 0, fontFamily: 'var(--font-serif)' }}>
              Choose Frame Only or Add Lenses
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
              <strong>{formatCAD(framePrice)}</strong>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <span
                className="badge badge-teal"
                style={{ fontSize: 10.5, padding: '2px 8px' }}
              >
                {selectedPkg ? `Previewing: ${selectedPkg.shortName}` : 'Previewing: Frame Only'}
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

        {/* Scrollable Options List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Option 0: Frame Only (Without Lenses) */}
          <button
            type="button"
            onClick={() => onSelectPackageId('frame-only')}
            style={{
              textAlign: 'left',
              padding: '14px 16px',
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
                  <div style={{ fontWeight: 600, fontSize: 14.5, color: 'var(--ink)' }}>
                    Frame Only (Without Lenses)
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                    Includes non-prescription clear demo lenses • Take to your optician or wear as-is
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--ink)' }}>
                  {formatCAD(framePrice)}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>No lens cost</div>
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
            Or Select From 5 Optical Lens Varieties
          </div>

          {/* 5 Curated Lens Varieties */}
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
                  padding: '15px 16px',
                  borderRadius: 8,
                  border: isActive ? '2px solid var(--accent)' : '1px solid var(--border)',
                  background: isActive ? '#f3faf8' : '#ffffff',
                  cursor: 'pointer',
                  transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
                  boxShadow: isActive ? '0 6px 18px rgba(14, 77, 69, 0.1)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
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
                      <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 3 }}>
                        {pkg.indexLabel}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-body)', marginTop: 4 }}>
                        {pkg.tagline}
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
                    padding: '10px 0 0 28px',
                    margin: 0,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
                    gap: '5px 12px',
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

          {/* Prescription / Power Mode selector when a Lens Variety is selected */}
          {selectedPkg && (
            <div
              style={{
                marginTop: 4,
                padding: '14px 16px',
                borderRadius: 8,
                background: 'var(--bg-ivory)',
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: 'var(--ink)',
                  marginBottom: 10,
                }}
              >
                Prescription &amp; Power Preference
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selectedPkg.supportsZeroPower && (
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="drawer_power_mode"
                      checked={powerMode === 'zero_power'}
                      onChange={() => onChangePowerMode('zero_power')}
                    />
                    <span>
                      <strong>Zero Power (Non-Prescription)</strong> — Ready immediately without Rx
                    </span>
                  </label>
                )}

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="drawer_power_mode"
                    checked={powerMode === 'rx_later'}
                    onChange={() => onChangePowerMode('rx_later')}
                  />
                  <span>
                    <strong>With Prescription — Submit After Checkout</strong> (Fastest)
                  </span>
                </label>

                <button
                  type="button"
                  onClick={onOpenFullRxWizard}
                  className="btn btn-outline btn-sm"
                  style={{ alignSelf: 'flex-start', marginTop: 4 }}
                >
                  <FileText size={13} /> Enter or Upload Prescription Now &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Total + Add to Bag */}
        <div
          style={{
            padding: '16px 22px',
            borderTop: '1px solid var(--border)',
            background: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              {selectedPkg ? `Frame + ${selectedPkg.shortName}` : 'Frame Only'}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--ink)' }}>
              {formatCAD(totalCad)}
            </div>
            <div style={{ fontSize: 11, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <CheckCircle2 size={12} /> 30-day fit &amp; clarity guarantee
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={addingBusy}
            onClick={onAddConfigured}
            style={{ minWidth: 205 }}
          >
            <ShoppingBag size={15} />
            {addingBusy
              ? 'Adding...'
              : selectedPkg
              ? 'Add Frame + Lens to Bag'
              : 'Add Frame Only to Bag'}
          </button>
        </div>
      </div>
    </div>
  );
}
