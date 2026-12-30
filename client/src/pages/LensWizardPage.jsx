import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Info,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import VariantFrameImage from '../components/VariantFrameImage';

const STEP_TITLES = [
  { num: 1, title: 'Choose Frame' },
  { num: 2, title: 'Vision Type' },
  { num: 3, title: 'Enhancements' },
  { num: 4, title: 'Prescription' },
  { num: 5, title: 'Review' },
  { num: 6, title: 'Add to Bag' },
];

export default function LensWizardPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToCart, settings, user, notify } = useApp();

  const [step, setStep] = useState(1);
  const [frames, setFrames] = useState([]);
  const [lensTypes, setLensTypes] = useState([]);
  const [lensCoatings, setLensCoatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Persistent wizard state across all steps
  const [frameMode, setFrameMode] = useState(
    searchParams.get('source') === 'existing_frame' ? 'existing_frame' : 'new_frame'
  );
  const [selectedFrame, setSelectedFrame] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [existingFrameNote, setExistingFrameNote] = useState({ brand: '', model: '', material: 'acetate' });

  const [selectedLensCode, setSelectedLensCode] = useState(
    searchParams.get('vision') || 'sv-anti-glare-premium'
  );
  const [selectedCoatings, setSelectedCoatings] = useState(() => {
    const initial = ['anti-reflective', 'scratch-resistant', 'uv400'];
    const fromQuery = (searchParams.get('coatings') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set([...initial, ...fromQuery]));
  });

  // Step 4 Prescription state
  const [rxTab, setRxTab] = useState('upload'); // 'upload' | 'manual' | 'submit_later'
  const [rxFile, setRxFile] = useState(null);
  const [manualRxFile, setManualRxFile] = useState(null);
  const [savedPrescription, setSavedPrescription] = useState(null);
  const [rxBusy, setRxBusy] = useState(false);
  const [manualRx, setManualRx] = useState({
    patient_name: user?.customer ? `${user.customer.first_name} ${user.customer.last_name}` : '',
    od_sph: '-1.50',
    od_cyl: '0.00',
    od_axis: '',
    od_add: '',
    os_sph: '-1.25',
    os_cyl: '0.00',
    os_axis: '',
    os_add: '',
    pd_mode: 'single',
    pd_single: '63.0',
    pd_right: '31.5',
    pd_left: '31.5',
    prescription_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [uploadMeta, setUploadMeta] = useState({
    patient_name: user?.customer ? `${user.customer.first_name} ${user.customer.last_name}` : '',
    pd_single: '',
    prescription_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  useEffect(() => {
    Promise.all([apiRequest('/api/catalog/products'), apiRequest('/api/catalog/lenses')])
      .then(([pRes, lRes]) => {
        const eyewear = (pRes.products || []).filter(
          (p) => p.product_type === 'eyeglasses' || p.product_type === 'sunglasses'
        );
        setFrames(eyewear);
        setLensTypes(lRes.lensTypes || []);
        setLensCoatings(lRes.lensCoatings || []);

        const slugParam = searchParams.get('frame');
        const variantParam = Number(searchParams.get('variant'));
        const matched = eyewear.find((f) => f.slug === slugParam) || eyewear[0] || null;
        if (matched) {
          setSelectedFrame(matched);
          const vMatch =
            matched.variants?.find((v) => v.id === variantParam) || matched.variants?.[0] || null;
          setSelectedVariant(vMatch);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const activeLens = useMemo(
    () => lensTypes.find((l) => l.code === selectedLensCode) || lensTypes[0] || null,
    [lensTypes, selectedLensCode]
  );

  const compatibleCoatings = useMemo(() => {
    return lensCoatings.filter(
      (co) =>
        !co.compatible_lens_codes?.length || co.compatible_lens_codes.includes(selectedLensCode)
    );
  }, [lensCoatings, selectedLensCode]);

  // Keep only compatible coatings when lens type changes
  useEffect(() => {
    const allowed = new Set(compatibleCoatings.map((c) => c.code));
    const mandatoryFree = compatibleCoatings.filter((c) => c.is_included_free).map((c) => c.code);
    setSelectedCoatings((prev) =>
      Array.from(new Set([...mandatoryFree, ...prev.filter((c) => allowed.has(c))]))
    );
  }, [compatibleCoatings]);

  const pricing = useMemo(() => {
    const framePrice = frameMode === 'new_frame' ? Number(selectedFrame?.price_cad || 0) : 0;
    const lensPrice = Number(activeLens?.starting_price_cad || 0);
    const activeCoatingObjs = compatibleCoatings.filter((c) => selectedCoatings.includes(c.code));
    const coatingsPrice = activeCoatingObjs.reduce((sum, c) => sum + Number(c.price_cad || 0), 0);
    return {
      framePrice,
      lensPrice,
      coatingsPrice,
      activeCoatingObjs,
      total: framePrice + lensPrice + coatingsPrice,
    };
  }, [frameMode, selectedFrame, activeLens, compatibleCoatings, selectedCoatings]);

  const toggleCoating = (co) => {
    if (co.is_included_free) return;
    setSelectedCoatings((prev) =>
      prev.includes(co.code) ? prev.filter((c) => c !== co.code) : [...prev, co.code]
    );
  };

  const handleSavePrescription = async () => {
    setError('');
    setRxBusy(true);
    try {
      if (rxTab === 'upload') {
        if (!rxFile) {
          throw new Error('Please choose a PDF, JPG, or PNG prescription file to upload.');
        }
        const fd = new FormData();
        fd.append('file', rxFile);
        fd.append('patient_name', uploadMeta.patient_name);
        fd.append('pd_single', uploadMeta.pd_single);
        fd.append('prescription_date', uploadMeta.prescription_date);
        fd.append('notes', uploadMeta.notes);
        const res = await apiRequest('/api/prescriptions/upload', {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
        setSavedPrescription(res.prescription);
        notify('Prescription uploaded securely to private vault.');
        setStep(5);
      } else if (rxTab === 'manual') {
        if (!manualRxFile) {
          throw new Error(
            'Prescription upload is required: please upload a PDF, JPG, or PNG of your prescription before proceeding.'
          );
        }
        const fd = new FormData();
        fd.append('file', manualRxFile);
        fd.append('submission_method', 'manual');
        fd.append('patient_name', manualRx.patient_name || '');
        fd.append('od_sph', manualRx.od_sph || '');
        fd.append('od_cyl', manualRx.od_cyl || '');
        fd.append('od_axis', manualRx.od_axis || '');
        fd.append('od_add', manualRx.od_add || '');
        fd.append('os_sph', manualRx.os_sph || '');
        fd.append('os_cyl', manualRx.os_cyl || '');
        fd.append('os_axis', manualRx.os_axis || '');
        fd.append('os_add', manualRx.os_add || '');
        fd.append('pd_single', manualRx.pd_mode === 'single' ? manualRx.pd_single : '');
        fd.append('pd_right', manualRx.pd_mode === 'dual' ? manualRx.pd_right : '');
        fd.append('pd_left', manualRx.pd_mode === 'dual' ? manualRx.pd_left : '');
        fd.append('prescription_date', manualRx.prescription_date || '');
        fd.append('notes', manualRx.notes || '');
        const res = await apiRequest('/api/prescriptions/upload', {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
        setSavedPrescription(res.prescription);
        notify('Prescription measurements and document validated and saved.');
        setStep(5);
      } else {
        const res = await apiRequest('/api/prescriptions/submit-later', {
          method: 'POST',
          body: { notes: 'Customer will submit prescription after order confirmation.' },
        });
        setSavedPrescription(res.prescription);
        notify('Marked as Submit Prescription Later.');
        setStep(5);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setRxBusy(false);
    }
  };

  const handleNextStep = () => {
    setError('');
    if (step === 1) {
      if (frameMode === 'new_frame' && !selectedFrame) {
        setError('Please select a frame to continue.');
        return;
      }
      if (frameMode === 'existing_frame' && !existingFrameNote.brand.trim()) {
        setError('Please enter your existing frame brand (or use our dedicated Lens Replacement form).');
        return;
      }
    }
    if (step === 2 && !activeLens) {
      setError('Please select a vision type.');
      return;
    }
    if (step === 4) {
      if (savedPrescription) {
        setStep(5);
      } else {
        handleSavePrescription();
      }
      return;
    }
    setStep((s) => Math.min(6, s + 1));
  };

  const handleAddConfiguredToCart = async (goCheckout = false) => {
    setError('');
    setSubmitting(true);
    try {
      await addToCart(
        {
          product_id: frameMode === 'new_frame' ? selectedFrame.id : null,
          variant_id: frameMode === 'new_frame' ? selectedVariant?.id || null : null,
          item_type: frameMode === 'new_frame' ? 'configured_eyewear' : 'lens_replacement',
          quantity: 1,
          lens_type_id: activeLens?.id || null,
          coating_codes: selectedCoatings,
          prescription_id: savedPrescription?.id || null,
          configuration: {
            frame_mode: frameMode,
            existing_frame_brand: existingFrameNote.brand,
            existing_frame_model: existingFrameNote.model,
            existing_frame_material: existingFrameNote.material,
            vision_type: activeLens?.name,
            prescription_method: savedPrescription?.submission_method || 'none',
          },
        },
        { openDrawer: !goCheckout }
      );
      setStep(6);
      if (goCheckout) {
        navigate('/checkout');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container section" style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
        Loading EYEFINITY Optical Lens Studio...
      </div>
    );
  }

  return (
    <>
      <SeoHead
        title="Optical Lens Selection & Ordering Wizard"
        description="Configure your EYEFINITY eyewear step by step: choose your frame, vision type, optical enhancements, and securely upload or enter your prescription."
        canonicalPath="/lenses"
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">EYEFINITY OPTICAL LENS STUDIO</span>
          <h1 className="h-section">Custom Lens Configuration Wizard</h1>
          <p className="lead" style={{ marginBottom: 24 }}>
            Configure your frames, lenses, coatings, and prescription in six structured steps. Your selections
            are preserved automatically as you navigate back and forth.
          </p>

          {/* 6-Step Progress Bar */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8 }}>
            {STEP_TITLES.map((s) => {
              const active = step === s.num;
              const done = step > s.num;
              const clickable = s.num < step || (s.num === 5 && savedPrescription);
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!clickable && !active}
                  onClick={() => clickable && setStep(s.num)}
                  style={{
                    padding: '12px 8px',
                    borderRadius: 4,
                    border: active ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                    background: active ? '#fff' : done ? 'var(--accent-soft)' : 'rgba(255,255,255,0.55)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    color: active ? 'var(--ink)' : done ? 'var(--accent)' : 'var(--ink-muted)',
                    cursor: clickable ? 'pointer' : 'default',
                  }}
                >
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: active || done ? 'var(--accent)' : 'var(--border)',
                      color: active || done ? '#fff' : 'var(--ink-body)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                    }}
                  >
                    {done ? <Check size={11} /> : s.num}
                  </span>
                  <span className="step-label-text">{s.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          {error && (
            <div className="alert alert-error" role="alert" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(290px, 0.85fr)', gap: 32, alignItems: 'start' }} className="wizard-grid">
            {/* Main Step Column */}
            <div className="card-box">
              {/* STEP 1: CHOOSE FRAME */}
              {step === 1 && (
                <div>
                  <span className="eyebrow">STEP 1 OF 6</span>
                  <h2 className="h-card" style={{ fontSize: '1.7rem', margin: '6px 0 18px' }}>
                    Choose Your Frame or Existing Glasses
                  </h2>

                  <div style={{ display: 'flex', gap: 10, marginBottom: 22, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${frameMode === 'new_frame' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setFrameMode('new_frame')}
                    >
                      Select an EYEFINITY Frame
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${frameMode === 'existing_frame' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => setFrameMode('existing_frame')}
                    >
                      Lens Replacement for Existing Glasses
                    </button>
                  </div>

                  {frameMode === 'new_frame' ? (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
                        {frames.map((f) => {
                          const isSel = selectedFrame?.id === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                setSelectedFrame(f);
                                setSelectedVariant(f.variants?.[0] || null);
                              }}
                              style={{
                                textAlign: 'left',
                                padding: 12,
                                borderRadius: 4,
                                border: isSel ? '2px solid var(--accent)' : '1px solid var(--border)',
                                background: isSel ? 'var(--accent-soft)' : '#fff',
                              }}
                            >
                              <img
                                src={f.primary_image}
                                alt={f.name}
                                style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', borderRadius: 3, marginBottom: 8 }}
                              />
                              <strong style={{ display: 'block', fontSize: 13.5 }}>{f.name}</strong>
                              <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'block' }}>
                                {f.measurement_code}
                              </span>
                              <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)' }}>
                                {formatCAD(f.price_cad)}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {selectedFrame?.variants?.length > 0 && (
                        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                          <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
                            Selected Finish: {selectedVariant?.color_name}
                          </div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            {selectedFrame.variants.map((v) => (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setSelectedVariant(v)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '7px 12px',
                                  borderRadius: 4,
                                  border: selectedVariant?.id === v.id ? '1.5px solid var(--ink)' : '1px solid var(--border)',
                                  background: '#fff',
                                  fontSize: 12.5,
                                }}
                              >
                                <span
                                  style={{
                                    width: 14,
                                    height: 14,
                                    borderRadius: '50%',
                                    background: v.color_hex,
                                    border: '1px solid rgba(0,0,0,0.2)',
                                  }}
                                />
                                {v.color_name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <div className="alert alert-warn">
                        <strong>Compatibility Inspection Required:</strong> Physical compatibility of existing frames
                        is verified by our Toronto optical lab upon receipt. For full courier &amp; frame condition intake,
                        you can also use our{' '}
                        <Link to="/lens-replacement" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                          Dedicated Lens Replacement Journey
                        </Link>
                        .
                      </div>
                      <div className="grid-2" style={{ gap: 14 }}>
                        <div className="field">
                          <label htmlFor="ef-brand">Existing Frame Brand *</label>
                          <input
                            id="ef-brand"
                            className="input"
                            placeholder="e.g. Ray-Ban, Moscot, Persol"
                            value={existingFrameNote.brand}
                            onChange={(e) => setExistingFrameNote({ ...existingFrameNote, brand: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="ef-model">Frame Model / Code</label>
                          <input
                            id="ef-model"
                            className="input"
                            placeholder="e.g. RB5154"
                            value={existingFrameNote.model}
                            onChange={(e) => setExistingFrameNote({ ...existingFrameNote, model: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: VISION TYPE */}
              {step === 2 && (
                <div>
                  <span className="eyebrow">STEP 2 OF 6</span>
                  <h2 className="h-card" style={{ fontSize: '1.7rem', margin: '6px 0 18px' }}>
                    Choose Your Vision Type
                  </h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {lensTypes.map((lt) => {
                      const active = selectedLensCode === lt.code;
                      return (
                        <button
                          key={lt.id}
                          type="button"
                          onClick={() => setSelectedLensCode(lt.code)}
                          style={{
                            textAlign: 'left',
                            padding: 18,
                            borderRadius: 4,
                            border: active ? '2px solid var(--accent)' : '1px solid var(--border)',
                            background: active ? 'var(--accent-soft)' : '#fff',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                            <strong style={{ fontSize: 16 }}>{lt.name}</strong>
                            <span className="price-tag">{formatCAD(lt.starting_price_cad)}</span>
                          </div>
                          <p style={{ margin: '6px 0 10px', fontSize: 13.5, color: 'var(--ink-body)' }}>
                            {lt.detailed_description || lt.short_description}
                          </p>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {(lt.features || []).map((feat) => (
                              <span key={feat} className="badge">{feat}</span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 3: ENHANCEMENTS */}
              {step === 3 && (
                <div>
                  <span className="eyebrow">STEP 3 OF 6</span>
                  <h2 className="h-card" style={{ fontSize: '1.7rem', margin: '6px 0 8px' }}>
                    Select Compatible Optical Enhancements
                  </h2>
                  <p style={{ color: 'var(--ink-muted)', fontSize: 13.5, marginTop: 0, marginBottom: 18 }}>
                    Showing treatments compatible with <strong>{activeLens?.name}</strong>. Essential coatings are
                    included at no extra cost.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {compatibleCoatings.map((co) => {
                      const isChecked = selectedCoatings.includes(co.code) || Boolean(co.is_included_free);
                      return (
                        <button
                          key={co.id}
                          type="button"
                          onClick={() => toggleCoating(co)}
                          style={{
                            textAlign: 'left',
                            padding: 16,
                            borderRadius: 4,
                            border: isChecked ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                            background: isChecked ? 'var(--accent-soft)' : '#fff',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 14,
                          }}
                        >
                          <div>
                            <div className="eyebrow" style={{ fontSize: 10 }}>{co.eyebrow}</div>
                            <strong style={{ fontSize: 14.5, display: 'block', margin: '2px 0' }}>{co.name}</strong>
                            <span style={{ fontSize: 13, color: 'var(--ink-body)' }}>{co.description}</span>
                          </div>
                          <span
                            className={co.is_included_free ? 'badge badge-teal' : 'badge'}
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            {co.is_included_free ? 'INCLUDED FREE' : `+${formatCAD(co.price_cad)}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* STEP 4: PRESCRIPTION */}
              {step === 4 && (
                <div>
                  <span className="eyebrow">STEP 4 OF 6</span>
                  <h2 className="h-card" style={{ fontSize: '1.7rem', margin: '6px 0 14px' }}>
                    Provide Your Prescription
                  </h2>

                  {savedPrescription && (
                    <div className="alert alert-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span>
                        <strong>Saved Prescription (#{savedPrescription.id}):</strong>{' '}
                        {savedPrescription.submission_method.replace('_', ' ')} — Status:{' '}
                        {savedPrescription.status.replace('_', ' ')}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSavedPrescription(null)}
                      >
                        Change Prescription
                      </button>
                    </div>
                  )}

                  {/* Method Tabs */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${rxTab === 'upload' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => {
                        setRxTab('upload');
                        setSavedPrescription(null);
                      }}
                    >
                      <Upload size={14} /> A. Upload File (PDF/JPG/PNG)
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${rxTab === 'manual' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => {
                        setRxTab('manual');
                        setSavedPrescription(null);
                      }}
                    >
                      <FileText size={14} /> B. Enter Manually
                    </button>
                    {settings.submit_prescription_later_enabled !== false && (
                      <button
                        type="button"
                        className={`btn btn-sm ${rxTab === 'submit_later' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => {
                          setRxTab('submit_later');
                          setSavedPrescription(null);
                        }}
                      >
                        C. Submit Later
                      </button>
                    )}
                  </div>

                  {/* A: UPLOAD */}
                  {rxTab === 'upload' && (
                    <div>
                      <div className="alert alert-info" style={{ fontSize: 13 }}>
                        <ShieldCheck size={15} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 6 }} />
                        Files are validated by signature and stored inside a private non-public optical vault accessible
                        only to you and authorized EYEFINITY opticians.
                      </div>
                      <div className="field">
                        <label htmlFor="rx-file">Prescription Document (PDF, JPG, or PNG — Max 10 MB) *</label>
                        <input
                          id="rx-file"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="input"
                          onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                        />
                      </div>
                      <div className="grid-2" style={{ gap: 14 }}>
                        <div className="field">
                          <label htmlFor="up-patient">Patient Name</label>
                          <input
                            id="up-patient"
                            className="input"
                            value={uploadMeta.patient_name}
                            onChange={(e) => setUploadMeta({ ...uploadMeta, patient_name: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="up-pd">Pupillary Distance PD (mm, if known)</label>
                          <input
                            id="up-pd"
                            className="input"
                            placeholder="e.g. 63.0"
                            value={uploadMeta.pd_single}
                            onChange={(e) => setUploadMeta({ ...uploadMeta, pd_single: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="field">
                        <label htmlFor="up-date">Prescription Date</label>
                        <input
                          id="up-date"
                          type="date"
                          className="input"
                          value={uploadMeta.prescription_date}
                          onChange={(e) => setUploadMeta({ ...uploadMeta, prescription_date: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {/* B: MANUAL ENTRY */}
                  {rxTab === 'manual' && (
                    <div>
                      <div className="grid-2" style={{ gap: 14 }}>
                        <div className="field">
                          <label htmlFor="rx-patient">Patient Full Name *</label>
                          <input
                            id="rx-patient"
                            className="input"
                            required
                            value={manualRx.patient_name}
                            onChange={(e) => setManualRx({ ...manualRx, patient_name: e.target.value })}
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="rx-date">Prescription Date *</label>
                          <input
                            id="rx-date"
                            type="date"
                            className="input"
                            required
                            value={manualRx.prescription_date}
                            onChange={(e) => setManualRx({ ...manualRx, prescription_date: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="card-box" style={{ background: 'var(--bg-ivory)', padding: 16, marginBottom: 14 }}>
                        <strong style={{ display: 'block', marginBottom: 10, fontSize: 12.5, letterSpacing: '0.08em' }}>
                          RIGHT EYE (OD)
                        </strong>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                          {[
                            ['od_sph', 'SPH *', '-2.00'],
                            ['od_cyl', 'CYL', '-0.50'],
                            ['od_axis', 'AXIS (1-180)', '90'],
                            ['od_add', 'ADD', '+1.50'],
                          ].map(([key, label, ph]) => (
                            <div className="field" key={key} style={{ marginBottom: 0 }}>
                              <label htmlFor={key}>{label}</label>
                              <input
                                id={key}
                                className="input"
                                placeholder={ph}
                                value={manualRx[key]}
                                onChange={(e) => setManualRx({ ...manualRx, [key]: e.target.value })}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="card-box" style={{ background: 'var(--bg-ivory)', padding: 16, marginBottom: 14 }}>
                        <strong style={{ display: 'block', marginBottom: 10, fontSize: 12.5, letterSpacing: '0.08em' }}>
                          LEFT EYE (OS)
                        </strong>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                          {[
                            ['os_sph', 'SPH *', '-1.75'],
                            ['os_cyl', 'CYL', '-0.25'],
                            ['os_axis', 'AXIS (1-180)', '85'],
                            ['os_add', 'ADD', '+1.50'],
                          ].map(([key, label, ph]) => (
                            <div className="field" key={key} style={{ marginBottom: 0 }}>
                              <label htmlFor={key}>{label}</label>
                              <input
                                id={key}
                                className="input"
                                placeholder={ph}
                                value={manualRx[key]}
                                onChange={(e) => setManualRx({ ...manualRx, [key]: e.target.value })}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                          <input
                            type="radio"
                            checked={manualRx.pd_mode === 'single'}
                            onChange={() => setManualRx({ ...manualRx, pd_mode: 'single' })}
                          />
                          Single PD (e.g. 63.0 mm)
                        </label>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                          <input
                            type="radio"
                            checked={manualRx.pd_mode === 'dual'}
                            onChange={() => setManualRx({ ...manualRx, pd_mode: 'dual' })}
                          />
                          Dual PD (Right / Left)
                        </label>
                      </div>

                      {manualRx.pd_mode === 'single' ? (
                        <div className="field">
                          <label htmlFor="pd-single">Pupillary Distance (PD in mm, 48–80) *</label>
                          <input
                            id="pd-single"
                            className="input"
                            value={manualRx.pd_single}
                            onChange={(e) => setManualRx({ ...manualRx, pd_single: e.target.value })}
                          />
                        </div>
                      ) : (
                        <div className="grid-2" style={{ gap: 14 }}>
                          <div className="field">
                            <label htmlFor="pd-right">Right Eye PD (24–42 mm) *</label>
                            <input
                              id="pd-right"
                              className="input"
                              value={manualRx.pd_right}
                              onChange={(e) => setManualRx({ ...manualRx, pd_right: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <label htmlFor="pd-left">Left Eye PD (24–42 mm) *</label>
                            <input
                              id="pd-left"
                              className="input"
                              value={manualRx.pd_left}
                              onChange={(e) => setManualRx({ ...manualRx, pd_left: e.target.value })}
                            />
                          </div>
                        </div>
                      )}

                      <div
                        className="card-box"
                        style={{
                          marginTop: 14,
                          padding: 16,
                          background: manualRxFile ? '#f0fdf9' : '#fef2f2',
                          border: `1.5px ${manualRxFile ? 'solid var(--accent)' : 'dashed #dc2626'}`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <label htmlFor="manual-rx-file" style={{ fontWeight: 700, fontSize: 13 }}>
                            Upload Prescription Document (PDF, JPG, or PNG) *
                          </label>
                          <span className={manualRxFile ? 'badge badge-teal' : 'badge'}>
                            {manualRxFile ? 'Attached' : 'Compulsory'}
                          </span>
                        </div>
                        <p style={{ fontSize: 12.5, color: 'var(--ink-body)', margin: '0 0 10px' }}>
                          Uploading a copy of your eye prescription is required to verify manual measurements before proceeding.
                        </p>
                        <input
                          id="manual-rx-file"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="input"
                          required
                          onChange={(e) => setManualRxFile(e.target.files?.[0] || null)}
                        />
                      </div>
                    </div>
                  )}

                  {/* C: SUBMIT LATER */}
                  {rxTab === 'submit_later' && (
                    <div className="alert alert-warn">
                      <strong>Submit Prescription After Checkout:</strong> You can place your order now and submit
                      your prescription document afterward. Your order will remain in{' '}
                      <em>Awaiting Prescription</em> status until our optical team receives and verifies it.
                    </div>
                  )}
                </div>
              )}

              {/* STEP 5: REVIEW */}
              {step === 5 && (
                <div>
                  <span className="eyebrow">STEP 5 OF 6</span>
                  <h2 className="h-card" style={{ fontSize: '1.7rem', margin: '6px 0 18px' }}>
                    Review Your Complete Optical Configuration
                  </h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontSize: 14 }}>
                    <div style={{ padding: 14, background: 'var(--bg-ivory)', borderRadius: 4, border: '1px solid var(--border)' }}>
                      <div className="mono-spec">1. FRAME SELECTION</div>
                      <strong>
                        {frameMode === 'new_frame'
                          ? `${selectedFrame?.name} — ${selectedVariant?.color_name || 'Standard'} (${selectedFrame?.measurement_code})`
                          : `Existing Frame Lens Replacement (${existingFrameNote.brand} ${existingFrameNote.model})`}
                      </strong>
                    </div>

                    <div style={{ padding: 14, background: 'var(--bg-ivory)', borderRadius: 4, border: '1px solid var(--border)' }}>
                      <div className="mono-spec">2. VISION TYPE &amp; ENHANCEMENTS</div>
                      <strong>{activeLens?.name}</strong>
                      <div style={{ fontSize: 13, color: 'var(--ink-body)', marginTop: 4 }}>
                        Enhancements: {pricing.activeCoatingObjs.map((c) => c.name).join(', ')}
                      </div>
                    </div>

                    <div style={{ padding: 14, background: 'var(--bg-ivory)', borderRadius: 4, border: '1px solid var(--border)' }}>
                      <div className="mono-spec">3. PRESCRIPTION STATUS</div>
                      {savedPrescription ? (
                        <div>
                          <strong>
                            Method: {savedPrescription.submission_method.replace('_', ' ').toUpperCase()}
                          </strong>{' '}
                          • Status: <span style={{ color: 'var(--accent)' }}>{savedPrescription.status.replace('_', ' ')}</span>
                          {savedPrescription.original_filename && (
                            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                              Uploaded File: {savedPrescription.original_filename}
                            </div>
                          )}
                          {savedPrescription.od_sph && (
                            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                              OD SPH {savedPrescription.od_sph} | OS SPH {savedPrescription.os_sph} | PD{' '}
                              {savedPrescription.pd_single || `${savedPrescription.pd_right}/${savedPrescription.pd_left}`}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--danger)' }}>No prescription saved yet. Return to Step 4.</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 24 }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={submitting || !savedPrescription}
                      onClick={() => handleAddConfiguredToCart(true)}
                    >
                      {submitting ? 'Saving...' : 'Add to Bag & Proceed to Checkout'} <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={submitting || !savedPrescription}
                      onClick={() => handleAddConfiguredToCart(false)}
                    >
                      Add to Bag &amp; Continue Shopping
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 6: CONFIRMED IN BAG */}
              {step === 6 && (
                <div style={{ textAlign: 'center', padding: '32px 12px' }}>
                  <CheckCircle2 size={46} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
                  <span className="eyebrow">CONFIGURATION SAVED</span>
                  <h2 className="h-section" style={{ fontSize: '2.1rem' }}>
                    Added to Your EYEFINITY Bag
                  </h2>
                  <p style={{ color: 'var(--ink-body)', maxWidth: 480, margin: '0 auto 24px' }}>
                    Your frame, vision type, enhancements, and prescription record have been saved together in your
                    shopping bag.
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <Link to="/checkout" className="btn btn-primary">
                      Proceed to Checkout &rarr;
                    </Link>
                    <Link to="/cart" className="btn btn-outline">
                      View Shopping Bag
                    </Link>
                  </div>
                </div>
              )}

              {/* Footer Step Navigation */}
              {step < 5 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 28,
                    paddingTop: 18,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={step === 1}
                    onClick={() => {
                      setError('');
                      setStep((s) => Math.max(1, s - 1));
                    }}
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={rxBusy}
                    onClick={handleNextStep}
                  >
                    {step === 4
                      ? rxBusy
                        ? 'Validating & Saving...'
                        : savedPrescription
                        ? 'Continue to Review'
                        : 'Save Prescription & Review'
                      : 'Continue'}{' '}
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
              {step === 5 && (
                <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setStep(4)}>
                    <ArrowLeft size={14} /> Edit Prescription
                  </button>
                </div>
              )}
            </div>

            {/* Sticky Price & Build Summary */}
            <aside className="card-box" style={{ background: 'var(--bg-ivory)', position: 'sticky', top: 96 }}>
              <span className="eyebrow">LIVE BUILD SUMMARY</span>
              <h3 className="h-card" style={{ margin: '6px 0 16px' }}>Your Optical Order</h3>

              {frameMode === 'new_frame' && selectedFrame && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 76, height: 56, borderRadius: 4, overflow: 'hidden', flexShrink: 0 }}>
                    <VariantFrameImage
                      src={selectedFrame.primary_image}
                      variant={selectedVariant}
                      alt={selectedFrame.name}
                    />
                  </div>
                  <div>
                    <strong style={{ fontSize: 14 }}>{selectedFrame.name}</strong>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {selectedVariant?.color_name} • {selectedFrame.measurement_code}
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {frameMode === 'new_frame' ? 'Frame' : 'Existing Frame'}
                  </span>
                  <strong>{formatCAD(pricing.framePrice)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>{activeLens?.name || 'Lens Package'}</span>
                  <strong>{formatCAD(pricing.lensPrice)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--ink-muted)' }}>Enhancements</span>
                  <strong>
                    {pricing.coatingsPrice > 0 ? `+${formatCAD(pricing.coatingsPrice)}` : 'Included Free'}
                  </strong>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border-strong)',
                  paddingTop: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 14,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em' }}>ESTIMATED TOTAL</span>
                <span style={{ fontSize: 22, fontWeight: 600 }}>{formatCAD(pricing.total)}</span>
              </div>

              <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--ink-muted)' }}>
                <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{settings.placeholder_pricing_notice}</span>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
