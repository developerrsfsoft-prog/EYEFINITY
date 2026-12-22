import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Heart, Mail, MapPin, MessageSquare, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';

export function OurStoryPage() {
  return (
    <>
      <SeoHead
        title="Our Story — Canadian Optical Atelier"
        description="Discover EYEFINITY's Canadian design philosophy, architectural bio-acetate craftsmanship, sustainable lens replacement, and precision optical standards."
        canonicalPath="/our-story"
      />
      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 48 }}>
            <div>
              <span className="eyebrow">OUR STORY • TORONTO ATELIER</span>
              <h1 className="h-section">
                Crafted in Canada for <em>Clarity Without Compromise.</em>
              </h1>
              <p className="lead">
                EYEFINITY was conceived to unite architectural eyewear design with genuine optical engineering —
                transparent specifications, precision-surfaced prescription lenses, and private on-device virtual
                fitting.
              </p>
            </div>
            <img
              src="/assets/images/lab-bench.jpg"
              alt="EYEFINITY Toronto optical lab workbench"
              style={{ borderRadius: 6, width: '100%', objectFit: 'cover', border: '1px solid var(--border)' }}
            />
          </div>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <div className="grid-3">
            {[
              [
                '01 / ARCHITECTURAL CRAFT',
                'Bio-Acetate & Titanium',
                'Each silhouette balances weight across the nasal bridge and temples using plant-derived Italian bio-acetate and brushed titanium.',
              ],
              [
                '02 / CLINICAL RIGOUR',
                'Verified Optical Standards',
                'Every prescription order is reviewed for clinical accuracy before surfacing, with anti-reflective and UV400 coatings built in as standard.',
              ],
              [
                '03 / SUSTAINABILITY',
                'Re-Lens Frames You Love',
                'Our Lens Replacement program extends the life of heirloom and favourite existing frames after careful Toronto lab compatibility inspection.',
              ],
            ].map(([eyebrow, title, body]) => (
              <div key={eyebrow} className="card-box">
                <span className="eyebrow">{eyebrow}</span>
                <h2 className="h-card" style={{ margin: '8px 0 10px' }}>{title}</h2>
                <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-body)' }}>{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function ContactPage() {
  const { settings, notify } = useApp();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', subject: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest('/api/public/contact', { method: 'POST', body: form });
      setSubmitted(true);
      setForm({ full_name: '', email: '', phone: '', subject: '', message: '' });
      notify(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact EYEFINITY Optical Concierge"
        description="Reach the EYEFINITY Canadian optical team for prescription guidance, frame sizing, lens replacement, or order assistance."
        canonicalPath="/contact"
      />
      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">OPTICAL CONCIERGE</span>
          <h1 className="h-section">How Can We Help You See Clearly?</h1>
          <p className="lead">
            Questions about your prescription, progressive corridors, frame sizing, or existing-frame lens replacement?
            Send a note to our team.
          </p>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <div className="grid-2" style={{ gap: 40, alignItems: 'start' }}>
            <div className="card-box">
              {submitted ? (
                <div style={{ textAlign: 'center', padding: '28px 12px' }}>
                  <CheckCircle2 size={40} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
                  <h2 className="h-card" style={{ marginBottom: 8 }}>Inquiry Received</h2>
                  <p style={{ color: 'var(--ink-body)', marginBottom: 20 }}>
                    Thank you for reaching out. Your message has been stored in our concierge queue and our
                    optical team will follow up shortly.
                  </p>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setSubmitted(false)}>
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  <h2 className="h-card" style={{ marginBottom: 18 }}>Send a Message</h2>
                  {error && <div className="alert alert-error">{error}</div>}
                  <div className="field">
                    <label htmlFor="c-name">Full Name *</label>
                    <input
                      id="c-name"
                      className="input"
                      required
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 14 }}>
                    <div className="field">
                      <label htmlFor="c-email">Email Address *</label>
                      <input
                        id="c-email"
                        type="email"
                        className="input"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="c-phone">Phone (Optional)</label>
                      <input
                        id="c-phone"
                        className="input"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="c-subject">Subject *</label>
                    <input
                      id="c-subject"
                      className="input"
                      required
                      placeholder="e.g. Prescription advice, Lens Replacement, Sizing"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="c-msg">Message *</label>
                    <textarea
                      id="c-msg"
                      className="textarea"
                      required
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy ? 'Sending...' : 'Submit Concierge Inquiry'}
                  </button>
                </form>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
                <span className="eyebrow">ATELIER DETAILS</span>
                <h3 className="h-card" style={{ margin: '6px 0 14px' }}>EYEFINITY Optical Studio</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <MapPin size={16} color="var(--accent)" />
                    <span>{settings.store_city || 'Toronto, ON, Canada'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <Mail size={16} color="var(--accent)" />
                    <span>{settings.support_email || 'concierge@eyefinity.ca'}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <MessageSquare size={16} color="var(--accent)" />
                    <span>
                      WhatsApp Support:{' '}
                      {settings.whatsapp_number
                        ? `+${settings.whatsapp_number}`
                        : 'Pending client number configuration in Admin Settings'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="card-box">
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <ShieldCheck size={20} color="var(--accent)" style={{ flexShrink: 0 }} />
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>Private Prescription Handling</strong>
                    <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-body)' }}>
                      Please upload prescription files securely inside our{' '}
                      <Link to="/lenses" style={{ textDecoration: 'underline', color: 'var(--accent)' }}>
                        Lens Ordering Wizard
                      </Link>{' '}
                      rather than sending sensitive health documents over plain contact messages.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function WishlistPage() {
  const { wishlist } = useApp();
  return (
    <>
      <SeoHead title="Saved Wishlist" description="Your saved EYEFINITY optical frames and sunglasses." canonicalPath="/wishlist" />
      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">SAVED SILHOUETTES</span>
          <h1 className="h-section">Your Wishlist ({wishlist.items.length})</h1>
        </div>
      </section>
      <section className="section-sm section-white">
        <div className="container">
          {wishlist.items.length === 0 ? (
            <div className="card-box" style={{ textAlign: 'center', padding: 56 }}>
              <Heart size={32} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
              <h2 className="h-card" style={{ marginBottom: 8 }}>No saved frames yet</h2>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>
                Tap the heart icon on any silhouette to save it here for quick comparison or try-on.
              </p>
              <Link to="/eyeglasses" className="btn btn-primary btn-sm">Explore Optical Frames</Link>
            </div>
          ) : (
            <div className="grid-4">
              {wishlist.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export function LegalPolicyPage({ type }) {
  const pages = {
    privacy: {
      title: 'Privacy Policy',
      canonical: '/privacy-policy',
      eyebrow: 'DATA PROTECTION & CAMERA PRIVACY',
      sections: [
        [
          '1. Virtual Try-On On-Device Processing',
          'EYEFINITY Virtual Try-On runs MediaPipe facial landmark detection exclusively on your device inside your web browser. Live camera frames and biometric facial geometry are NEVER uploaded, recorded, or stored on EYEFINITY servers.',
        ],
        [
          '2. Secure Prescription Storage',
          'Uploaded prescription documents (PDF, JPG, PNG) and manually entered optical values are stored in a restricted private vault outside public web folders and are accessible solely to the submitting customer and authorized EYEFINITY optical administrators.',
        ],
        [
          '3. Account & Order Information',
          'We collect only the contact, shipping, and configuration information required to fulfill eyewear orders, verify prescriptions, and deliver customer care.',
        ],
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      canonical: '/terms',
      eyebrow: 'TERMS OF SERVICE',
      sections: [
        [
          '1. Prescription Verification & Optical Accuracy',
          'Customers are responsible for providing a valid, current prescription issued by a licensed optometrist or ophthalmologist. All prescription builds undergo manual optician review prior to lens cutting.',
        ],
        [
          '2. Lens Replacement Compatibility Policy',
          'Submission of a Lens Replacement request does not guarantee frame compatibility. Physical structural integrity is assessed by our Toronto optical lab upon receipt; incompatible or brittle frames are returned safely without lens cutting.',
        ],
        [
          '3. Pricing & Payment Activation Notice',
          'Placeholder pricing displayed during pre-launch preview is subject to final commercial confirmation by EYEFINITY. Live payment processing is activated only once official merchant credentials are configured.',
        ],
      ],
    },
    shipping: {
      title: 'Shipping & Returns',
      canonical: '/shipping-returns',
      eyebrow: 'CANADIAN DELIVERY & FIT GUARANTEE',
      sections: [
        [
          '1. Canadian Shipping',
          'Orders meeting the complimentary shipping threshold ship free across Canada via tracked courier. Prescription eyewear typically requires optical lab surfacing and verification prior to dispatch.',
        ],
        [
          '2. 30-Day Fit & Prescription Support',
          'If your new frames feel slightly misaligned or your prescription requires verification, our Canadian optical specialists provide complimentary adjustment guidance and prescription re-check support within 30 days of delivery.',
        ],
        [
          '3. Lens Replacement Courier Guidance',
          'After submitting a Lens Replacement request, you will receive packing and shipping instructions once our optical team reviews your frame details.',
        ],
      ],
    },
  };

  const doc = pages[type] || pages.privacy;

  return (
    <>
      <SeoHead title={doc.title} description={`EYEFINITY ${doc.title}`} canonicalPath={doc.canonical} />
      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">{doc.eyebrow}</span>
          <h1 className="h-section">{doc.title}</h1>
        </div>
      </section>
      <section className="section-sm section-white">
        <div className="container" style={{ maxWidth: 840 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {doc.sections.map(([heading, text]) => (
              <div key={heading} className="card-box">
                <h2 className="h-card" style={{ marginBottom: 8 }}>{heading}</h2>
                <p style={{ margin: 0, color: 'var(--ink-body)' }}>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
