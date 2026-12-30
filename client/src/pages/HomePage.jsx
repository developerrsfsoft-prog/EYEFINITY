import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Glasses,
  Layers,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import '../styles/home.css';
import { apiRequest, getCachedApiResponse } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import { FrameShapeIcon, SizingDiagram } from '../components/ShapeIcons';

const TRYON_PREVIEW_FRAMES = [
  { slug: 'the-rowan-optical', label: 'RECTANGLE • ROWAN', spec: '52MM' },
  { slug: 'the-ellis-optical', label: 'SOFT SQUARE • ELLIS', spec: '50MM' },
  { slug: 'the-avery-optical', label: 'ROUND WIRE • AVERY', spec: '49MM' },
];

export default function HomePage() {
  const { notify } = useApp();
  const [data, setData] = useState(() => getCachedApiResponse('/api/catalog/homepage'));
  const [activeTryonFrame, setActiveTryonFrame] = useState(TRYON_PREVIEW_FRAMES[1]);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  useEffect(() => {
    apiRequest('/api/catalog/homepage')
      .then(setData)
      .catch((err) => console.error('Homepage load failed:', err));
  }, []);

  const sections = data?.sections || {};
  const hero = sections.hero || {};
  const heroContent = hero.content || {};
  const curatedSec = sections.curated_collections || {};
  const iconicSec = sections.iconic_silhouettes || {};
  const tryonSec = sections.virtual_tryon_promo || {};
  const sizingSec = sections.sizing_guide || {};
  const testSec = sections.testimonials || {};
  const newsSec = sections.newsletter || {};

  const collections = data?.categories || [];
  const featuredOptical = data?.featuredOptical || [];
  const luxuryOptical = data?.luxuryOptical || [];
  const shapes = data?.shapes || [];
  const testimonials = testSec.content?.items || [];
  const sizingMetrics = sizingSec.content?.metrics || [];

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterBusy(true);
    try {
      const res = await apiRequest('/api/public/newsletter', {
        method: 'POST',
        body: { email: newsletterEmail.trim(), source: 'homepage_dispatches' },
      });
      setNewsletterEmail('');
      notify(res.message);
    } catch (err) {
      notify(err.message);
    } finally {
      setNewsletterBusy(false);
    }
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'OpticalStore',
    name: 'EYEFINITY',
    description:
      "Canadian optical atelier offering Men's, Women's, Kids', and Luxury prescription eyeglasses with real-time 3D virtual try-on.",
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Toronto',
      addressRegion: 'ON',
      addressCountry: 'CA',
    },
  };

  return (
    <>
      <SeoHead
        title="Canadian Optical Atelier — Men's, Women's, Kids' & Luxury Eyeglasses"
        description="See yourself differently with EYEFINITY. Shop 60 official prescription eyeglasses across Men's, Women's, Kids', and Luxury tiers (Standard C$ 139, Premium C$ 215, Luxury C$ 269–369, Kids C$ 129) with live Virtual Try-On."
        canonicalPath="/"
        jsonLd={jsonLd}
      />

      {/* 1. HERO SECTION */}
      <section className="hero-band">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              {hero.eyebrow || 'CANADIAN DESIGNED • TAILORED OPTICAL CRAFT'}
            </span>
            <h1 className="h-display">
              {hero.title || 'SEE YOURSELF DIFFERENTLY.'}
            </h1>
            <p className="lead">
              {hero.subtitle ||
                "Architectural eyeglasses for Men, Women, Kids, and Luxury collectors — engineered for clarity, balance, and effortless daily wear."}
            </p>
            <div className="hero-cta-row">
              <Link to="/eyeglasses" className="btn btn-primary">
                SHOP EYEGLASSES
              </Link>
              <Link to="/eyeglasses?category=luxury-eyeglasses" className="btn btn-outline">
                EXPLORE LUXURY
              </Link>
            </div>
            <div>
              <Link to="/virtual-try-on" className="text-link">
                {heroContent.tryon_prompt || 'Not sure which frames suit you? Try them virtually'}
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <Award size={15} color="var(--accent)" /> Designed in Canada
              </span>
              <span className="hero-trust-item">
                <Shield size={15} color="var(--accent)" /> Anti-Reflective Included
              </span>
              <span className="hero-trust-item">
                <CheckCircle2 size={15} color="var(--accent)" /> 30-Day Fit Guarantee
              </span>
            </div>
          </div>

          <div className="hero-media-frame">
            <img
              src={heroContent.hero_image || '/assets/images/hero-portrait.jpg'}
              alt="EYEFINITY Canadian optical atelier portrait wearing sculpted tortoiseshell eyeglasses"
              width={1070}
              height={896}
              fetchPriority="high"
              decoding="async"
            />
            <div className="hero-overlay-top">
              {heroContent.badge_top || 'AUTUMN/WINTER OPTICAL • ATELIER ARCHIVE N° 04'}
            </div>
            <div className="hero-overlay-bottom">
              <div>
                <span>METRICS</span>
                <strong>{heroContent.spec_metrics || '51 □ 19 — 145mm'}</strong>
              </div>
              <div>
                <span>MATERIAL</span>
                <strong>{heroContent.spec_material || 'Italian Bio-Acetate'}</strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CURATED EYEGLASSES COLLECTIONS (MEN'S, WOMEN'S, KIDS', LUXURY) */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">{curatedSec.eyebrow || 'CURATED EYEGLASSES COLLECTIONS'}</span>
              <h2 className="h-section">{curatedSec.title || 'FIND YOUR FRAME.'}</h2>
            </div>
            <Link to="/eyeglasses" className="text-link">
              View All 60 Eyeglasses <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-4">
            {collections.map((c) => {
              const ctaMap = {
                'mens-eyeglasses': "Shop Men's",
                'womens-eyeglasses': "Shop Women's",
                'kids-eyeglasses': "Shop Kids'",
                'luxury-eyeglasses': 'Shop Luxury',
              };
              return (
                <Link
                  key={c.id}
                  to={`/eyeglasses?category=${c.slug}`}
                  className="collection-card"
                >
                  <img src={c.image_url} alt={c.name} loading="lazy" />
                  <span className="collection-card-badge">
                    {c.product_count ? `${c.product_count} STYLES` : c.badge_text}
                  </span>
                  <div className="collection-card-content">
                    <div
                      style={{
                        fontSize: 11,
                        letterSpacing: '0.12em',
                        color: '#5eead4',
                        marginBottom: 4,
                        fontWeight: 600,
                      }}
                    >
                      FROM C$ {Number(c.starting_price_cad || 0).toFixed(0)}+
                    </div>
                    <h3 className="h-card" style={{ color: '#fff', marginBottom: 6 }}>
                      {c.name}
                    </h3>
                    <p
                      style={{
                        fontSize: 13,
                        color: 'rgba(255,255,255,0.78)',
                        margin: '0 0 12px',
                        lineHeight: 1.5,
                      }}
                    >
                      {c.description}
                    </p>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        letterSpacing: '0.12em',
                        textTransform: 'uppercase',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {ctaMap[c.slug] || 'Explore'} <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. BESTSELLER EYEGLASSES */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">{iconicSec.eyebrow || 'BESTSELLER SILHOUETTES'}</span>
              <h2 className="h-section">{iconicSec.title || "THE FRAMES EVERYONE'S NOTICING."}</h2>
              <p className="lead">
                {iconicSec.subtitle ||
                  "Top-rated everyday eyeglasses across Men's, Women's, and Kids' — each with live colour switching and 1-to-1 Virtual Try-On."}
              </p>
            </div>
            <Link to="/eyeglasses" className="text-link">
              Shop All Eyeglasses <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-4">
            {featuredOptical.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 40 }}>
            <Link to="/eyeglasses" className="btn btn-outline">
              EXPLORE ALL EYEGLASSES <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. VIRTUAL TRY-ON PROMOTIONAL SECTION */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 48 }}>
            <div>
              <span className="eyebrow">{tryonSec.eyebrow || 'LIVE VIRTUAL TRY-ON'}</span>
              <h2 className="h-section">
                {tryonSec.title || 'YOUR NEXT FRAMES. BEFORE THEY ARRIVE.'}
              </h2>
              <p className="lead" style={{ marginBottom: 24 }}>
                {tryonSec.subtitle ||
                  'Preview exact 1-to-1 frame proportions in real time using on-device MediaPipe facial landmark tracking — directly on any product page or inside our full Virtual Try-On studio.'}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
                <Link to={`/virtual-try-on?frame=${activeTryonFrame.slug}`} className="btn btn-primary">
                  <Camera size={15} /> TRY FRAMES ON
                </Link>
                <Link to="/frame-size-guide" className="text-link">
                  How virtual try-on works <ArrowRight size={13} />
                </Link>
              </div>
              <p style={{ fontSize: 12, color: 'var(--ink-muted)', margin: 0 }}>
                Zero-lag on-device tracking works on mobile &amp; desktop cameras with no app download required.
              </p>
            </div>

            <div>
              <div className="tryon-promo-card">
                <div className="tryon-hud-top">
                  <span className="tryon-hud-pill">
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        background: '#2dd4bf',
                      }}
                    />
                    LANDMARK CALIBRATION: READY
                  </span>
                  <span className="tryon-hud-pill">PD: 63.0 mm • Temple: 142 mm</span>
                </div>
                <img
                  src={tryonSec.content?.preview_image || '/assets/images/tryon-split.jpg'}
                  alt="Split-screen virtual eyewear try-on preview comparing bare eyes and fitted optical frames"
                  style={{ width: '100%', aspectRatio: '1 / 0.88', objectFit: 'cover' }}
                  loading="lazy"
                />
                <div className="tryon-hud-bottom">
                  <span className="tryon-hud-pill">BARE EYES</span>
                  <span className="tryon-hud-pill">
                    {activeTryonFrame.label} ({activeTryonFrame.spec})
                  </span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
                {TRYON_PREVIEW_FRAMES.map((f) => {
                  const isActive = activeTryonFrame.slug === f.slug;
                  return (
                    <button
                      key={f.slug}
                      type="button"
                      onClick={() => setActiveTryonFrame(f)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 4,
                        border: isActive ? '1.5px solid var(--accent)' : '1px solid var(--border)',
                        background: isActive ? 'var(--accent-soft)' : '#fff',
                        fontSize: 10.5,
                        fontWeight: 600,
                        letterSpacing: '0.08em',
                        color: isActive ? 'var(--accent)' : 'var(--ink-body)',
                      }}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SHOP BY FRAME SHAPE */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">SHOP BY SHAPE</span>
            <h2 className="h-section">A SHAPE THAT FEELS LIKE YOU.</h2>
            <p className="lead">
              Select a silhouette to filter our eyeglasses catalogue by architectural geometry.
            </p>
          </div>

          <div className="grid-5">
            {shapes.map((shape) => (
              <Link
                key={shape.id}
                to={`/eyeglasses?shape=${shape.slug}`}
                className="shape-card"
              >
                <div style={{ color: 'var(--ink)', padding: '6px 0' }}>
                  <FrameShapeIcon shape={shape.slug} />
                </div>
                <h3 className="h-card" style={{ fontSize: '1.25rem' }}>{shape.name}</h3>
                <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', margin: 0, lineHeight: 1.5 }}>
                  {shape.description}
                </p>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    color: 'var(--accent)',
                    textTransform: 'uppercase',
                    marginTop: 'auto',
                  }}
                >
                  {shape.product_count} STYLES &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. LUXURY ATELIER EDITORIAL (DARK BAND) */}
      {luxuryOptical.length > 0 && (
        <section className="section section-dark">
          <div className="container">
            <div className="section-header" style={{ marginBottom: 32 }}>
              <div>
                <span className="eyebrow" style={{ color: '#5eead4' }}>LUXURY ATELIER EDIT</span>
                <h2 className="h-section" style={{ color: '#fff', marginBottom: 8 }}>
                  CRAFTED IN JAPANESE TITANIUM &amp; 8MM BIO-ACETATE.
                </h2>
                <p className="lead" style={{ margin: 0 }}>
                  Collector-grade rimless, browline, aviator, and crown-panto silhouettes crafted for uncompromising presence.
                </p>
              </div>
              <Link to="/eyeglasses?category=luxury-eyeglasses" className="btn btn-white">
                EXPLORE LUXURY <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid-4">
              {luxuryOptical.map((item) => (
                <ProductCard key={item.id} product={item} dark />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. EYEFINITY BRAND BENEFITS */}
      <section className="section section-white" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">THE EYEFINITY STANDARD</span>
            <h2 className="h-section">GOOD EYEWEAR IS PERSONAL.</h2>
          </div>

          <div className="grid-4">
            {[
              {
                icon: Glasses,
                title: 'Frame Craft',
                desc: 'Plant-derived bio-acetate, flexible TR90, and featherlight Japanese titanium engineered for balanced nose-bridge comfort.',
              },
              {
                icon: Layers,
                title: 'Custom Prescription',
                desc: 'Precision-edged prescription, blue-light, and progressive lenses verified by optical specialists before dispatch.',
              },
              {
                icon: Camera,
                title: '1-to-1 Virtual Fitting',
                desc: 'Private, on-device MediaPipe facial tracking renders the exact frame & colour live on your face.',
              },
              {
                icon: Sparkles,
                title: '30-Day Fit Support',
                desc: 'Transparent Canadian prescription verification and hassle-free fit adjustments across every collection.',
              },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="card-box" style={{ textAlign: 'center' }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      background: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 className="h-card" style={{ marginBottom: 8 }}>{b.title}</h3>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-body)', margin: 0 }}>{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. PRECISION SIZING GUIDE */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">{sizingSec.eyebrow || 'PRECISION SIZING'}</span>
            <h2 className="h-section">{sizingSec.title || 'YOUR FIT, FIGURED OUT.'}</h2>
            <p className="lead">
              {sizingSec.subtitle ||
                'Every frame is stamped with three millimeter measurements inside the temple arm. Here is how each dimension shapes your fit.'}
            </p>
          </div>

          <SizingDiagram />

          <div className="grid-3" style={{ marginTop: 28 }}>
            {(sizingMetrics.length
              ? sizingMetrics
              : [
                  {
                    code: '01 / TOTAL SPAN',
                    title: 'Frame Width',
                    range: '122mm – 145mm',
                    description: 'Horizontal width across the front frame from temple hinge to hinge.',
                  },
                  {
                    code: '02 / NOSE BRIDGE',
                    title: 'Bridge Distance',
                    range: '15mm – 22mm',
                    description: 'Distance between the two lenses where the frame rests across your bridge.',
                  },
                  {
                    code: '03 / ARM CONTOUR',
                    title: 'Temple Length',
                    range: '128mm – 148mm',
                    description: 'Full length of the side arms curving behind the ear for balanced grip.',
                  },
                ]
            ).map((m) => (
              <div key={m.code} className="card-box">
                <span className="eyebrow">{m.code}</span>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '6px 0 8px' }}>
                  <h3 className="h-card">{m.title}</h3>
                  <span className="mono-spec">{m.range}</span>
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--ink-body)', margin: 0 }}>{m.description}</p>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <Link to="/frame-size-guide" className="text-link">
              READ THE FULL OPTICAL FIT GUIDE <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. CUSTOMER TESTIMONIALS */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">CUSTOMER PERSPECTIVES</span>
            <h2 className="h-section">A CLEARER KIND OF CONFIDENCE.</h2>
          </div>

          <div className="grid-3">
            {testimonials.map((t, idx) => (
              <div key={idx} className="review-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge">{t.label || 'Verified Frame Fit'}</span>
                  <Sun size={15} color="var(--accent)" />
                </div>
                <p style={{ fontSize: 14.5, fontStyle: 'italic', color: 'var(--ink)', margin: 0, flex: 1 }}>
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                  <strong style={{ fontSize: 13.5 }}>{t.author}</strong>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {t.location} • {t.frame}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. NEWSLETTER SUBSCRIPTION */}
      <section className="section section-dark">
        <div className="container" style={{ maxWidth: 680, textAlign: 'center' }}>
          <span className="eyebrow">{newsSec.eyebrow || 'ATELIER DISPATCHES'}</span>
          <h2 className="h-section" style={{ color: '#fff' }}>
            {newsSec.title || 'GOOD THINGS ARE IN SIGHT.'}
          </h2>
          <p className="lead" style={{ margin: '0 auto 28px' }}>
            {newsSec.subtitle ||
              'Receive seasonal Canadian frame releases, optical care guides, and private preview invitations.'}
          </p>
          <form
            onSubmit={handleNewsletterSubmit}
            style={{
              display: 'flex',
              gap: 10,
              maxWidth: 480,
              margin: '0 auto',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="email"
              required
              className="input"
              style={{ flex: 1, minWidth: 220, background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
              placeholder="Enter your email address"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit" className="btn btn-white" disabled={newsletterBusy}>
              {newsletterBusy ? 'SUBSCRIBING...' : 'JOIN THE LIST'}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
