import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Info } from 'lucide-react';
import { formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';

export default function GuidedLensRecommender({ lensTypes = [], lensCoatings = [] }) {
  const { settings } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [visionCode, setVisionCode] = useState('single-vision');
  const [frameSource, setFrameSource] = useState('new_frame');
  const [selectedCoatings, setSelectedCoatings] = useState([
    'anti-reflective',
    'scratch-resistant',
    'uv400',
  ]);

  const activeLens = useMemo(
    () => lensTypes.find((l) => l.code === visionCode) || lensTypes[0] || null,
    [lensTypes, visionCode]
  );

  const toggleCoating = (code, isFree) => {
    if (isFree) return; // Included free standard coatings remain active
    setSelectedCoatings((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const compatibleCoatings = useMemo(() => {
    return lensCoatings.filter(
      (c) =>
        !c.compatible_lens_codes?.length ||
        c.compatible_lens_codes.includes(visionCode)
    );
  }, [lensCoatings, visionCode]);

  const estimatedBreakdown = useMemo(() => {
    const frameEst = frameSource === 'new_frame' ? 129 : 0;
    const lensEst = Number(activeLens?.starting_price_cad || 59);
    const coatingsEst = compatibleCoatings
      .filter((c) => selectedCoatings.includes(c.code))
      .reduce((sum, c) => sum + Number(c.price_cad || 0), 0);
    return {
      frameEst,
      lensEst,
      coatingsEst,
      total: frameEst + lensEst + coatingsEst,
    };
  }, [frameSource, activeLens, compatibleCoatings, selectedCoatings]);

  const proceedToWizard = () => {
    const params = new URLSearchParams({
      vision: visionCode,
      source: frameSource,
      coatings: selectedCoatings.join(','),
    });
    if (frameSource === 'existing_frame') {
      navigate(`/lens-replacement?${params.toString()}`);
    } else {
      navigate(`/lenses?${params.toString()}`);
    }
  };

  const steps = [
    { num: 1, label: 'VISION NEED' },
    { num: 2, label: 'FRAME SOURCE' },
    { num: 3, label: 'FEATURES' },
    { num: 4, label: 'SUMMARY' },
  ];

  return (
    <div
      style={{
        background: 'var(--bg-white)',
        border: '1px solid var(--border)',
        borderRadius: 6,
        overflow: 'hidden',
      }}
    >
      {/* Top 4-Step Progress Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg-ivory)',
        }}
      >
        {steps.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              style={{
                padding: '15px 12px',
                border: 'none',
                borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                background: active ? '#fff' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.12em',
                color: active ? 'var(--ink)' : done ? 'var(--accent)' : 'var(--ink-muted)',
              }}
            >
              <span
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  background: active || done ? 'var(--accent)' : 'var(--border)',
                  color: active || done ? '#fff' : 'var(--ink-body)',
                }}
              >
                {done ? <Check size={12} /> : s.num}
              </span>
              <span className="step-label-text">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid-2" style={{ padding: 28, gap: 28, alignItems: 'start' }}>
        <div>
          {step === 1 && (
            <div>
              <span className="eyebrow">STEP 1 OF 4</span>
              <h3 className="h-card" style={{ margin: '6px 0 16px' }}>
                What is your primary vision need?
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {lensTypes.map((lt) => {
                  const selected = visionCode === lt.code;
                  return (
                    <button
                      key={lt.id}
                      type="button"
                      onClick={() => setVisionCode(lt.code)}
                      style={{
                        textAlign: 'left',
                        padding: 16,
                        borderRadius: 4,
                        border: selected ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                        background: selected ? 'var(--accent-soft)' : '#fff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 14.5, display: 'block', marginBottom: 4 }}>
                          {lt.name}
                        </strong>
                        <span style={{ fontSize: 13, color: 'var(--ink-body)' }}>
                          {lt.short_description}
                        </span>
                      </div>
                      <span className="price-tag" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>
                        From {formatCAD(lt.starting_price_cad)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <span className="eyebrow">STEP 2 OF 4</span>
              <h3 className="h-card" style={{ margin: '6px 0 16px' }}>
                Choose your frame source
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[
                  {
                    key: 'new_frame',
                    title: 'Pair with a New EYEFINITY Frame',
                    desc: 'Select from our Canadian architectural optical or sunglass silhouettes (starting at C$ 129.00 placeholder estimate).',
                    price: 'Est. C$ 129.00+',
                  },
                  {
                    key: 'existing_frame',
                    title: 'Lens Replacement for My Existing Frames',
                    desc: 'Keep frames you already love. Our Toronto optical lab inspects compatibility before surfacing new lenses.',
                    price: 'Lenses Only',
                  },
                ].map((opt) => {
                  const selected = frameSource === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFrameSource(opt.key)}
                      style={{
                        textAlign: 'left',
                        padding: 18,
                        borderRadius: 4,
                        border: selected ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                        background: selected ? 'var(--accent-soft)' : '#fff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 14.5, display: 'block', marginBottom: 4 }}>
                          {opt.title}
                        </strong>
                        <span style={{ fontSize: 13, color: 'var(--ink-body)' }}>{opt.desc}</span>
                      </div>
                      <span className="mono-spec" style={{ whiteSpace: 'nowrap', color: 'var(--accent)', fontWeight: 600 }}>
                        {opt.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <span className="eyebrow">STEP 3 OF 4</span>
              <h3 className="h-card" style={{ margin: '6px 0 16px' }}>
                Select optical performance enhancements
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {compatibleCoatings.map((c) => {
                  const active = selectedCoatings.includes(c.code) || Boolean(c.is_included_free);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCoating(c.code, Boolean(c.is_included_free))}
                      style={{
                        textAlign: 'left',
                        padding: 14,
                        borderRadius: 4,
                        border: active ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                        background: active ? 'var(--accent-soft)' : '#fff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 14, display: 'block' }}>{c.name}</strong>
                        <span style={{ fontSize: 12.5, color: 'var(--ink-body)' }}>
                          {c.description}
                        </span>
                      </div>
                      <span
                        className={c.is_included_free ? 'badge badge-teal' : 'mono-spec'}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        {c.is_included_free ? 'INCLUDED FREE' : `+${formatCAD(c.price_cad)}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <span className="eyebrow">STEP 4 OF 4</span>
              <h3 className="h-card" style={{ margin: '6px 0 14px' }}>
                Your Recommended Optical Build
              </h3>
              <p style={{ fontSize: 14, color: 'var(--ink-body)', marginBottom: 18 }}>
                Your guided build is configured for <strong>{activeLens?.name}</strong> with{' '}
                <strong>
                  {frameSource === 'new_frame' ? 'a new EYEFINITY frame' : 'your existing frame (Lens Replacement)'}
                </strong>
                . Proceed to select your exact frame and upload or enter your prescription.
              </p>
              <button type="button" className="btn btn-primary" onClick={proceedToWizard}>
                Proceed to Full Lens Configuration <ArrowRight size={15} />
              </button>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              &larr; Back
            </button>
            {step < 4 ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
              >
                Continue &rarr;
              </button>
            ) : null}
          </div>
        </div>

        {/* Sticky Live Estimate Preview Box */}
        <div
          style={{
            background: 'var(--bg-ivory)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            padding: 24,
          }}
        >
          <span className="eyebrow">LIVE ESTIMATE PREVIEW</span>
          <h4 className="h-card" style={{ margin: '6px 0 16px' }}>
            Configuration Summary
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Vision Type</span>
              <strong>{activeLens?.name || 'Single-Vision Lenses'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Frame Source</span>
              <strong>
                {frameSource === 'new_frame' ? 'New Frame (Est. C$ 129.00)' : 'Existing Frame (C$ 0.00)'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Lens Package</span>
              <strong>{formatCAD(estimatedBreakdown.lensEst)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Selected Upgrades</span>
              <strong>
                {estimatedBreakdown.coatingsEst > 0
                  ? `+${formatCAD(estimatedBreakdown.coatingsEst)}`
                  : 'Included Standard'}
              </strong>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-strong)',
              paddingTop: 14,
              marginBottom: 16,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Estimated Total (CAD)
            </span>
            <span style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
              {formatCAD(estimatedBreakdown.total)}
            </span>
          </div>

          <button type="button" className="btn btn-primary btn-full" onClick={proceedToWizard}>
            Proceed to Prescription Upload <ArrowRight size={14} />
          </button>

          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'flex-start',
              marginTop: 14,
              fontSize: 11.5,
              color: 'var(--ink-muted)',
              lineHeight: 1.5,
            }}
          >
            <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              {settings.placeholder_pricing_notice ||
                'Configurable placeholder estimate shown for preview until final commercial pricing is approved.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
