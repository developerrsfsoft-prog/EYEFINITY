import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ShieldCheck, Upload } from 'lucide-react';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';

export default function LensReplacementPage() {
  const [searchParams] = useSearchParams();
  const { user, notify } = useApp();
  const [lensTypes, setLensTypes] = useState([]);
  const [lensCoatings, setLensCoatings] = useState([]);
  const [rxFile, setRxFile] = useState(null);
  const [rxMethod, setRxMethod] = useState('upload');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const [form, setForm] = useState({
    customer_name: user?.customer ? `${user.customer.first_name} ${user.customer.last_name}` : '',
    customer_email: user?.email || '',
    customer_phone: user?.customer?.phone || '',
    frame_brand: '',
    frame_model: '',
    frame_material: 'acetate',
    frame_type: 'full_rim',
    frame_condition: 'excellent',
    frame_notes: '',
    lens_type_id: '',
    coating_codes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    acknowledged_inspection_policy: false,
  });

  useEffect(() => {
    apiRequest('/api/catalog/lenses').then((res) => {
      const types = res.lensTypes || [];
      setLensTypes(types);
      setLensCoatings(res.lensCoatings || []);
      const visionSlug = searchParams.get('vision');
      const matched = types.find((t) => t.code === visionSlug) || types[0];
      if (matched) {
        setForm((prev) => ({ ...prev, lens_type_id: matched.id }));
      }
    });
  }, [searchParams]);

  const activeLens = useMemo(
    () => lensTypes.find((t) => Number(t.id) === Number(form.lens_type_id)) || null,
    [lensTypes, form.lens_type_id]
  );

  const estimatedTotal = useMemo(() => {
    const lensPrice = Number(activeLens?.starting_price_cad || 0);
    const coatPrice = lensCoatings
      .filter((c) => form.coating_codes.includes(c.code))
      .reduce((sum, c) => sum + Number(c.price_cad || 0), 0);
    return lensPrice + coatPrice;
  }, [activeLens, lensCoatings, form.coating_codes]);

  const toggleCoating = (co) => {
    if (co.is_included_free) return;
    setForm((prev) => ({
      ...prev,
      coating_codes: prev.coating_codes.includes(co.code)
        ? prev.coating_codes.filter((c) => c !== co.code)
        : [...prev.coating_codes, co.code],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      let prescriptionId = null;
      if (rxMethod === 'upload') {
        if (!rxFile) {
          throw new Error('Please upload your prescription file (PDF, JPG, or PNG) or select Submit Later.');
        }
        const fd = new FormData();
        fd.append('file', rxFile);
        fd.append('patient_name', form.customer_name);
        const rxRes = await apiRequest('/api/prescriptions/upload', {
          method: 'POST',
          body: fd,
          isFormData: true,
        });
        prescriptionId = rxRes.prescription.id;
      } else {
        const rxRes = await apiRequest('/api/prescriptions/submit-later', {
          method: 'POST',
          body: { notes: 'Lens replacement customer opted to submit prescription after compatibility review.' },
        });
        prescriptionId = rxRes.prescription.id;
      }

      const res = await apiRequest('/api/lens-replacement', {
        method: 'POST',
        body: {
          ...form,
          lens_type_id: Number(form.lens_type_id),
          prescription_id: prescriptionId,
        },
      });
      setConfirmation(res);
      notify('Lens replacement request submitted for Toronto lab review.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Lens Replacement Service — Re-Lens Your Existing Frames"
        description="Submit your existing eyeglasses or sunglasses for Toronto optical lab compatibility inspection and custom Canadian prescription lens replacement."
        canonicalPath="/lens-replacement"
      />

      <section className="section-sm section-dark">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <span className="eyebrow">SUSTAINABLE OPTICAL PROGRAM</span>
              <h1 className="h-section" style={{ color: '#fff' }}>
                Love Your Frames? <em>Give Them New Lenses.</em>
              </h1>
              <p className="lead">
                Keep frames that already fit you effortlessly. Tell us about your frame and prescription — our
                Toronto optical lab will evaluate structural compatibility before cutting and fitting your new lenses.
              </p>
            </div>
            <img
              src="/assets/images/lab-bench.jpg"
              alt="Toronto optical lab precision lens replacement bench"
              style={{ borderRadius: 6, width: '100%', objectFit: 'cover', maxHeight: 300 }}
            />
          </div>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container" style={{ maxWidth: 960 }}>
          {confirmation ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 44 }}>
              <CheckCircle2 size={48} color="var(--accent)" style={{ margin: '0 auto 14px' }} />
              <span className="eyebrow">REQUEST LOGGED • PENDING LAB INSPECTION</span>
              <h2 className="h-section" style={{ fontSize: '2.1rem' }}>
                Reference: {confirmation.request.request_number}
              </h2>
              <p style={{ maxWidth: 580, margin: '0 auto 18px', color: 'var(--ink-body)' }}>
                {confirmation.compatibility_notice}
              </p>
              <div className="alert alert-warn" style={{ maxWidth: 620, margin: '0 auto 24px', textAlign: 'left' }}>
                <strong>Next Step:</strong> An EYEFINITY optical technician will review your frame submission
                (<strong>{confirmation.request.frame_brand} {confirmation.request.frame_model}</strong>) and email
                shipping instructions once initial screening is complete.
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/eyeglasses" className="btn btn-primary btn-sm">Explore New Frames</Link>
                <Link to="/account" className="btn btn-outline btn-sm">View My Account</Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="alert alert-warn" style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 24 }}>
                <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Important Compatibility Notice:</strong> Submitting this request does <em>not</em>{' '}
                  automatically guarantee frame compatibility. Every customer frame undergoes physical structural
                  inspection at our Toronto optical lab before any lens work begins.
                </div>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="grid-2" style={{ gap: 28, alignItems: 'start' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  {/* 1. Frame Details */}
                  <div className="card-box">
                    <span className="eyebrow">01 / EXISTING FRAME DETAILS</span>
                    <h2 className="h-card" style={{ margin: '6px 0 16px' }}>Tell Us About Your Frame</h2>
                    <div className="grid-2" style={{ gap: 12 }}>
                      <div className="field">
                        <label htmlFor="lr-brand">Frame Brand *</label>
                        <input
                          id="lr-brand"
                          className="input"
                          required
                          placeholder="e.g. EYEFINITY, Moscot, Garrett Leight"
                          value={form.frame_brand}
                          onChange={(e) => setForm({ ...form, frame_brand: e.target.value })}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="lr-model">Model / Stamp Code</label>
                        <input
                          id="lr-model"
                          className="input"
                          placeholder="e.g. 50 □ 20 - 145"
                          value={form.frame_model}
                          onChange={(e) => setForm({ ...form, frame_model: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="grid-2" style={{ gap: 12 }}>
                      <div className="field">
                        <label htmlFor="lr-mat">Frame Material *</label>
                        <select
                          id="lr-mat"
                          className="select"
                          value={form.frame_material}
                          onChange={(e) => setForm({ ...form, frame_material: e.target.value })}
                        >
                          <option value="acetate">Acetate / Plastic</option>
                          <option value="metal">Metal / Wire</option>
                          <option value="titanium">Titanium</option>
                          <option value="mixed">Mixed (Acetate + Metal)</option>
                          <option value="unsure">Unsure — Inspect in Lab</option>
                        </select>
                      </div>
                      <div className="field">
                        <label htmlFor="lr-rim">Rim Construction *</label>
                        <select
                          id="lr-rim"
                          className="select"
                          value={form.frame_type}
                          onChange={(e) => setForm({ ...form, frame_type: e.target.value })}
                        >
                          <option value="full_rim">Full-Rim</option>
                          <option value="semi_rimless">Semi-Rimless (Nylon Wire)</option>
                          <option value="rimless">Rimless (Drill-Mount)</option>
                        </select>
                      </div>
                    </div>
                    <div className="field">
                      <label htmlFor="lr-cond">Current Frame Condition *</label>
                      <select
                        id="lr-cond"
                        className="select"
                        value={form.frame_condition}
                        onChange={(e) => setForm({ ...form, frame_condition: e.target.value })}
                      >
                        <option value="excellent">Excellent — Structurally solid, no cracks or dry hinges</option>
                        <option value="good_minor_wear">Good — Light cosmetic wear, solid frame front</option>
                        <option value="aged_needs_inspection">Aged / Vintage — Needs careful optician assessment</option>
                      </select>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="lr-notes">Additional Frame Notes</label>
                      <textarea
                        id="lr-notes"
                        className="textarea"
                        placeholder="Mention any loose screws, vintage fragility, or sun tint preferences..."
                        value={form.frame_notes}
                        onChange={(e) => setForm({ ...form, frame_notes: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* 2. Lens & Coatings */}
                  <div className="card-box">
                    <span className="eyebrow">02 / NEW LENS SELECTION</span>
                    <h2 className="h-card" style={{ margin: '6px 0 16px' }}>Choose Replacement Lenses</h2>
                    <div className="field">
                      <label htmlFor="lr-lens">Vision Type *</label>
                      <select
                        id="lr-lens"
                        className="select"
                        value={form.lens_type_id}
                        onChange={(e) => setForm({ ...form, lens_type_id: e.target.value })}
                      >
                        {lensTypes.map((lt) => (
                          <option key={lt.id} value={lt.id}>
                            {lt.name} — Est. {formatCAD(lt.starting_price_cad)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {lensCoatings.map((co) => {
                        const checked = form.coating_codes.includes(co.code) || Boolean(co.is_included_free);
                        return (
                          <label
                            key={co.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '10px 12px',
                              border: '1px solid var(--border)',
                              borderRadius: 4,
                              background: checked ? 'var(--accent-soft)' : '#fff',
                              cursor: co.is_included_free ? 'default' : 'pointer',
                              fontSize: 13.5,
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={Boolean(co.is_included_free)}
                                onChange={() => toggleCoating(co)}
                              />
                              <strong>{co.name}</strong>
                            </span>
                            <span className="mono-spec">
                              {co.is_included_free ? 'FREE' : `+${formatCAD(co.price_cad)}`}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Prescription, Contact & Submission */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                  <div className="card-box">
                    <span className="eyebrow">03 / PRESCRIPTION</span>
                    <h2 className="h-card" style={{ margin: '6px 0 14px' }}>Attach Your Prescription</h2>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${rxMethod === 'upload' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setRxMethod('upload')}
                      >
                        <Upload size={13} /> Upload Now
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${rxMethod === 'submit_later' ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setRxMethod('submit_later')}
                      >
                        Submit After Inspection
                      </button>
                    </div>
                    {rxMethod === 'upload' ? (
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor="lr-rx">Prescription File (PDF, JPG, PNG)</label>
                        <input
                          id="lr-rx"
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="input"
                          onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                        />
                        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                          Stored privately outside public directories.
                        </span>
                      </div>
                    ) : (
                      <p style={{ fontSize: 13, color: 'var(--ink-body)', margin: 0 }}>
                        We will request your prescription once our optician confirms your frame is eligible for
                        re-lensing.
                      </p>
                    )}
                  </div>

                  <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                    <span className="eyebrow">04 / CONTACT &amp; SUBMISSION</span>
                    <h2 className="h-card" style={{ margin: '6px 0 14px' }}>Your Contact Details</h2>
                    <div className="field">
                      <label htmlFor="lr-name">Full Name *</label>
                      <input
                        id="lr-name"
                        className="input"
                        required
                        value={form.customer_name}
                        onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lr-email">Email Address *</label>
                      <input
                        id="lr-email"
                        type="email"
                        className="input"
                        required
                        value={form.customer_email}
                        onChange={(e) => setForm({ ...form, customer_email: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="lr-phone">Phone Number</label>
                      <input
                        id="lr-phone"
                        className="input"
                        value={form.customer_phone}
                        onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      />
                    </div>

                    <div
                      style={{
                        borderTop: '1px solid var(--border)',
                        borderBottom: '1px solid var(--border)',
                        padding: '12px 0',
                        marginBottom: 14,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em' }}>
                        ESTIMATED LENS COST (CAD)
                      </span>
                      <span style={{ fontSize: 20, fontWeight: 600 }}>{formatCAD(estimatedTotal)}</span>
                    </div>

                    <label
                      style={{
                        display: 'flex',
                        gap: 10,
                        alignItems: 'flex-start',
                        fontSize: 12.5,
                        color: 'var(--ink-body)',
                        marginBottom: 16,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        required
                        checked={form.acknowledged_inspection_policy}
                        onChange={(e) =>
                          setForm({ ...form, acknowledged_inspection_policy: e.target.checked })
                        }
                        style={{ marginTop: 3 }}
                      />
                      <span>
                        I understand that compatibility is not guaranteed until physical inspection at the
                        EYEFINITY Toronto optical lab, and that pricing shown is an estimate until approved.
                      </span>
                    </label>

                    <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                      <ShieldCheck size={15} /> {busy ? 'Submitting Request...' : 'Submit Lens Replacement Request'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </section>
    </>
  );
}
