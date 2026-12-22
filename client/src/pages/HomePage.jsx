import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Eye,
  Glasses,
  Layers,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
} from 'lucide-react';
import '../styles/home.css';
import { apiRequest, formatCAD } from '../api/client';
import { useApp } from '../context/AppContext';
import SeoHead from '../components/SeoHead';
import ProductCard from '../components/ProductCard';
import { FrameShapeIcon, SizingDiagram } from '../components/ShapeIcons';
import GuidedLensRecommender from '../components/GuidedLensRecommender';

const TRYON_PREVIEW_FRAMES = [
  { slug: 'the-rowan-optical', label: 'RECTANGLE • ROWAN', spec: '52MM' },
  { slug: 'the-ellis-optical', label: 'SOFT SQUARE • ELLIS', spec: '50MM' },
  { slug: 'the-avery-optical', label: 'ROUND WIRE • AVERY', spec: '49MM' },
];

const LENS_PACKAGES = [
  {
    tag: 'MOST POPULAR',
    title: 'Everyday Single-Vision',
    code: 'single-vision',
    price: 59,
    specs: [
      '1.59 Polycarbonate optical lens',
      'Anti-reflective & scratch-resistant',
      '100% UV400 protection included',
    ],
  },
  {
    tag: 'THIN & LIGHT',
    title: 'Slim High-Index Lenses',
    code: 'single-vision',
    coating: 'high-index-167',
    price: 99,
    specs: [
      '1.67 ultra-slim lens profile',
      'Up to 35% thinner edge profile',
      'Recommended for ±3.50 SPH and above',
    ],
  },
  {
    tag: 'SCREEN READY',
    title: 'Blue-Light & Anti-Glare',
    code: 'blue-light',
    price: 89,
    specs: [
      'Selective 400–455nm HEV blue filter',
      'Neutral low-tint digital clarity',
      'Multi-layer hydrophobic AR coat',
    ],
  },
  {
    tag: 'LIGHT-ADAPTIVE',
    title: 'Photochromic Adaptive',
    code: 'photochromic',
    price: 129,
    specs: [
      'Clear indoors, sun-tinted outdoors',
      'Fast UV-activated transition matrix',
      'Full UVA/UVB & AR surface finish',
    ],
  },
];

export default function HomePage() {
  const { addToCart, notify } = useApp();
  const [data, setData] = useState(null);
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
  const lensStudioSec = sections.lens_studio || {};
  const lensRepSec = sections.lens_replacement_banner || {};
  const solarSec = sections.solar_editorial || {};
  const sizingSec = sections.sizing_guide || {};
  const testSec = sections.testimonials || {};
  const newsSec = sections.newsletter || {};
  const collections = data?.categories || [];
  const featuredOptical = data?.featuredOptical || [];
  const featuredSunglasses = data?.featuredSunglasses || [];
  const accessories = data?.accessories || [];
  const shapes = data?.shapes || [];
  const lensTypes = data?.lensTypes || [];
  const lensCoatings = data?.lensCoatings || [];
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
      'Canadian optical atelier offering architectural eyeglasses, polarized sunglasses, prescription lenses, lens replacement, and live virtual try-on.',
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
        title="Canadian Optical Atelier — Eyeglasses, Sunglasses & Lenses"
        description="See yourself differently with EYEFINITY. Architectural eyeglasses, polarized sunglasses, custom Canadian prescription lenses, lens replacement, and real-time virtual try-on."
        canonicalPath="/"
        jsonLd={jsonLd}
      />

      {/* SECTION 3: HERO SECTION */}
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
                'Architectural frames and precision-cut Canadian prescription lenses crafted for clarity, balance, and effortless daily wear.'}
            </p>
            <div className="hero-cta-row">
              <Link to={heroContent.primary_cta_url || '/eyeglasses'} className="btn btn-primary">
                {heroContent.primary_cta_label || 'SHOP EYEGLASSES'}
              </Link>
              <Link to={heroContent.secondary_cta_url || '/sunglasses'} className="btn btn-outline">
                {heroContent.secondary_cta_label || 'EXPLORE SUNGLASSES'}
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
              alt="EYEFINITY Canadian optical atelier portrait wearing sculpted tortoiseshell frames"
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

      {/* SECTION 4: CURATED COLLECTIONS */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">{curatedSec.eyebrow || 'CURATED COLLECTIONS'}</span>
              <h2 className="h-section">{curatedSec.title || 'FIND YOUR FRAME.'}</h2>
            </div>
            <Link to="/shop" className="text-link">
              View Full Catalogue <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-4">
            {collections.map((c) => {
              const linkMap = {
                'optical-frames': '/eyeglasses',
                sunglasses: '/sunglasses',
                'prescription-lenses': '/lenses',
                'lens-upgrades': '/lens-guides',
              };
              const ctaMap = {
                'optical-frames': 'Shop Optical',
                sunglasses: 'Shop Sun',
                'prescription-lenses': 'Explore Lenses',
                'lens-upgrades': 'View Coatings',
              };
              return (
                <Link
                  key={c.id}
                  to={linkMap[c.slug] || `/shop?category=${c.slug}`}
                  className="collection-card"
                >
                  <img src={c.image_url} alt={c.name} loading="lazy" />
                  <span className="collection-card-badge">{c.badge_text}</span>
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
                      FROM C$ {Number(c.starting_price_cad || 0).toFixed(0)}+ (EST.)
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

      {/* SECTION 5: ICONIC SILHOUETTES */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">{iconicSec.eyebrow || 'ICONIC SILHOUETTES'}</span>
              <h2 className="h-section">{iconicSec.title || "THE FRAMES EVERYONE'S NOTICING."}</h2>
              <p className="lead">
                {iconicSec.subtitle ||
                  'Our signature Canadian optical frames — customizable with prescription, blue-light, or photochromic lenses.'}
              </p>
            </div>
            <Link to="/eyeglasses" className="text-link">
              Shop All Optical <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-4">
            {featuredOptical.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 40 }}>
            <Link to="/eyeglasses" className="btn btn-outline">
              EXPLORE ALL OPTICAL FRAMES <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 6: VIRTUAL TRY-ON PROMOTIONAL SECTION */}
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
                  'Preview frame proportions in real time using on-device MediaPipe facial landmark tracking. Check nose-bridge alignment, head rotation fit, and side-by-side frame comparisons directly from your front camera — with zero camera footage ever uploaded.'}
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

      {/* SECTION 7: SHOP BY FRAME SHAPE */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">SHOP BY SHAPE</span>
            <h2 className="h-section">A SHAPE THAT FEELS LIKE YOU.</h2>
            <p className="lead">
              Select a silhouette to filter our catalogue by architectural geometry.
            </p>
          </div>

          <div className="grid-5">
            {shapes.map((shape) => (
              <Link
                key={shape.id}
                to={`/shop?shape=${shape.slug}`}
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

      {/* SECTION 8: OPTICAL LENS STUDIO */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 48 }}>
            <div>
              <span className="eyebrow">{lensStudioSec.eyebrow || 'EYEFINITY OPTICAL LENS STUDIO'}</span>
              <h2 className="h-section">
                {lensStudioSec.title || 'THE RIGHT LENSES. A CLEARER EVERYDAY.'}
              </h2>
              <p className="lead" style={{ marginBottom: 24 }}>
                {lensStudioSec.subtitle ||
                  'Every prescription lens is digitally freeform-surfaced in Canada to within 0.01 diopter tolerance and individually verified before mounting in your chosen frame.'}
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
                <Link to="/lenses" className="btn btn-primary">
                  EXPLORE LENSES <ArrowRight size={14} />
                </Link>
                <Link to="/lens-guides" className="btn btn-outline">
                  HOW TO CHOOSE YOUR LENSES
                </Link>
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                <span className="badge badge-teal">CANADIAN DIGITAL LAB SURFACING</span>
                <span className="badge">100% UV400 AS STANDARD</span>
              </div>
            </div>

            <div style={{ position: 'relative', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <img
                src={lensStudioSec.content?.image_url || '/assets/images/lens-studio.jpg'}
                alt="EYEFINITY precision optical lens laboratory macro"
                style={{ width: '100%', aspectRatio: '16 / 10.5', objectFit: 'cover' }}
                loading="lazy"
              />
              <div
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  bottom: 16,
                  background: 'rgba(16, 24, 32, 0.86)',
                  backdropFilter: 'blur(8px)',
                  color: '#fff',
                  padding: '14px 18px',
                  borderRadius: 4,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: 10, letterSpacing: '0.14em', color: '#5eead4', fontWeight: 600 }}>
                    PERSONALIZED SELECTION
                  </div>
                  <div style={{ fontSize: 13 }}>
                    Surfaced to within 0.01 diopter optometrist tolerances
                  </div>
                </div>
                <span className="badge badge-dark">ABBE 58 CLARITY</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: SHOP LENSES BY TYPE */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">SHOP LENSES BY TYPE</span>
              <h2 className="h-section">LENSES FOR YOUR WAY OF SEEING.</h2>
            </div>
            <Link to="/lenses" className="text-link">
              Configure Your Lenses <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-4">
            {lensTypes.map((lt) => (
              <div key={lt.id} className="card-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono-spec" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                    CATEGORY {lt.category_number}
                  </span>
                  <Eye size={18} color="var(--accent)" />
                </div>
                <h3 className="h-card">{lt.name}</h3>
                <p style={{ fontSize: 13.5, color: 'var(--ink-body)', margin: 0, flex: 1 }}>
                  {lt.short_description}
                </p>
                <div style={{ paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono-spec">From {formatCAD(lt.starting_price_cad)}</span>
                  <Link to={`/lens-guides/${lt.slug}`} className="text-link" style={{ fontSize: 11 }}>
                    Learn More &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: ENHANCED OPTICAL PERFORMANCE */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">ENHANCED OPTICAL PERFORMANCE</span>
            <h2 className="h-section">MAKE YOUR LENSES YOURS.</h2>
            <p className="lead">
              Every EYEFINITY prescription lens includes essential optical coatings as standard, with optional
              upgrades for thinner profiles and screen defence.
            </p>
          </div>

          <div className="grid-4">
            {lensCoatings.slice(0, 4).map((co) => (
              <div key={co.id} className="card-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="eyebrow">{co.eyebrow}</span>
                <h3 className="h-card" style={{ fontSize: '1.3rem' }}>{co.name}</h3>
                <p style={{ fontSize: 13, color: 'var(--ink-body)', margin: 0, flex: 1 }}>
                  {co.description}
                </p>
                <div style={{ paddingTop: 10 }}>
                  <span className={co.is_included_free ? 'badge badge-teal' : 'badge'}>
                    {co.price_label}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 28,
              padding: '16px 22px',
              background: 'var(--bg-ivory)',
              border: '1px solid var(--border)',
              borderRadius: 4,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
              <CheckCircle2 size={18} color="var(--accent)" />
              <strong>OPTOMETRIST VERIFIED:</strong> Every prescription is manually audited prior to lens cutting.
            </div>
            <Link to="/lenses" className="text-link">
              Start Lens Builder <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 11: LENS PRICING & PACKAGES */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">TRANSPARENT PLACEHOLDER PRICING</span>
              <h2 className="h-section">EXPLORE OUR LENS OPTIONS.</h2>
              <p className="lead">
                Configurable placeholder optical packages shown in CAD — editable anytime via Admin Dashboard.
              </p>
            </div>
          </div>

          <div className="grid-4">
            {LENS_PACKAGES.map((pkg) => (
              <div key={pkg.title} className="package-card">
                <span className="badge badge-teal" style={{ alignSelf: 'flex-start' }}>{pkg.tag}</span>
                <h3 className="h-card">{pkg.title}</h3>
                <ul className="package-spec-list">
                  {pkg.specs.map((sp) => (
                    <li key={sp} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      <CheckCircle2 size={14} color="var(--accent)" style={{ flexShrink: 0, marginTop: 3 }} />
                      <span>{sp}</span>
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: 'auto' }}>
                  <div className="mono-spec" style={{ marginBottom: 4 }}>STARTING AT (EST.)</div>
                  <div style={{ fontSize: 22, fontWeight: 600, marginBottom: 14 }}>
                    {formatCAD(pkg.price)}
                  </div>
                  <Link
                    to={`/lenses?vision=${pkg.code}${pkg.coating ? `&coatings=${pkg.coating}` : ''}`}
                    className="btn btn-outline btn-sm btn-full"
                  >
                    VIEW LENS DETAILS
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 12 & 13: SUSTAINABLE OPTICAL PROGRAM / LENS REPLACEMENT */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="dark-banner-card">
            <div className="dark-banner-copy">
              <span className="eyebrow" style={{ color: '#5eead4' }}>
                {lensRepSec.eyebrow || 'SUSTAINABLE OPTICAL PROGRAM • LENS REPLACEMENT'}
              </span>
              <h2 className="h-section" style={{ color: '#fff' }}>
                {lensRepSec.title || 'LOVE YOUR FRAMES? GIVE THEM NEW LENSES.'}
              </h2>
              <p className="lead" style={{ color: 'rgba(255,255,255,0.78)', marginBottom: 24 }}>
                {lensRepSec.subtitle ||
                  'Keep the frames you already treasure. Submit your frame details and prescription for physical compatibility inspection at our Toronto optical lab, followed by custom lens fitting.'}
              </p>
              <div style={{ marginBottom: 16 }}>
                <Link to="/lens-replacement" className="btn btn-white">
                  {lensRepSec.content?.cta_label || 'EXPLORE LENS REPLACEMENT'} <ArrowRight size={14} />
                </Link>
              </div>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', margin: 0 }}>
                Note: Final frame compatibility is confirmed only after physical inspection by our optical lab.
              </p>
            </div>
            <div className="dark-banner-media">
              <img
                src={lensRepSec.content?.image_url || '/assets/images/lab-bench.jpg'}
                alt="EYEFINITY Toronto optical lab bench with handcrafted frame and precision uncut lens"
                loading="lazy"
              />
              <span
                className="badge badge-dark"
                style={{ position: 'absolute', bottom: 16, right: 16 }}
              >
                PRECISION LAB BENCH • TORONTO ATELIER
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 14: FOUR-STEP GUIDED LENS RECOMMENDATION */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">FOUR-STEP GUIDED RECOMMENDATION</span>
            <h2 className="h-section">LET&apos;S FIND YOUR LENSES.</h2>
            <p className="lead">
              Answer four quick questions to preview a tailored optical recommendation and live estimated CAD breakdown.
            </p>
          </div>
          <GuidedLensRecommender lensTypes={lensTypes} lensCoatings={lensCoatings} />
        </div>
      </section>

      {/* SECTION 15: OPTICAL KNOWLEDGE & EDUCATION */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">OPTICAL KNOWLEDGE</span>
              <h2 className="h-section">UNDERSTAND YOUR LENSES. CHOOSE WITH CONFIDENCE.</h2>
            </div>
            <Link to="/lens-guides" className="text-link">
              Explore Complete Lens Guide <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-3">
            {[
              {
                to: '/lens-guides/single-vision',
                eyebrow: 'GUIDE 01',
                title: 'Lens Materials & Refractive Index',
                desc: 'Compare 1.59 Polycarbonate vs 1.67 High-Index thickness, Abbe clarity, and weight for your SPH strength.',
              },
              {
                to: '/lens-guides/blue-light',
                eyebrow: 'GUIDE 02',
                title: 'Advanced Coatings & Durability',
                desc: 'Understand how hydrophobic anti-reflective layers, hard coats, and HEV blue-light filters protect vision.',
              },
              {
                to: '/lens-guides/progressive',
                eyebrow: 'GUIDE 03',
                title: 'Reading Your Prescription',
                desc: 'Decode OD, OS, SPH, CYL, AXIS, ADD, and Pupillary Distance (PD) so you order with total certainty.',
              },
            ].map((g) => (
              <Link key={g.title} to={g.to} className="card-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span className="eyebrow">{g.eyebrow}</span>
                <h3 className="h-card">{g.title}</h3>
                <p style={{ fontSize: 13.5, color: 'var(--ink-body)', margin: 0, flex: 1 }}>{g.desc}</p>
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Read Optical Guide &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 16: SUNGLASSES EDITORIAL (DARK BAND) */}
      <section className="section section-dark">
        <div className="container">
          <div className="grid-2" style={{ alignItems: 'center', gap: 40 }}>
            <div>
              <span className="eyebrow">{solarSec.eyebrow || 'SOLAR EDITORIAL'}</span>
              <h2 className="h-section" style={{ color: '#fff' }}>
                {solarSec.title || 'MAKE EVERY LOOK A LITTLE BOLDER.'}
              </h2>
              <p className="lead" style={{ marginBottom: 28 }}>
                {solarSec.subtitle ||
                  'Polarized UV400 optics paired with sculpted Italian bio-acetate. Built for bright Canadian summers and crisp winter glare — available plano or custom prescription.'}
              </p>
              <Link to="/sunglasses" className="btn btn-white">
                {solarSec.content?.cta_label || 'SHOP SUNGLASSES'} <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid-2" style={{ gap: 18 }}>
              {featuredSunglasses.map((sun) => (
                <ProductCard key={sun.id} product={sun} dark />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 17: EYEFINITY BRAND BENEFITS */}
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
                desc: 'Plant-derived bio-acetate and featherlight titanium engineered for balanced nose-bridge comfort.',
              },
              {
                icon: Layers,
                title: 'Custom Cut',
                desc: 'Precision-edged prescription lenses verified by optical specialists before dispatch.',
              },
              {
                icon: Camera,
                title: 'Virtual Fitting',
                desc: 'Private, on-device MediaPipe facial tracking lets you compare silhouettes live in your browser.',
              },
              {
                icon: Sparkles,
                title: 'Lens Guarantee',
                desc: '30-day Canadian fit and prescription accuracy support with transparent guidance.',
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

      {/* SECTION 18: OPTICAL CARE ACCESSORIES */}
      <section className="section section-ivory">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">OPTICAL CARE</span>
              <h2 className="h-section">THE DETAILS MAKE THE DIFFERENCE.</h2>
            </div>
            <Link to="/shop?category=optical-care" className="text-link">
              View All Accessories <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid-3">
            {accessories.map((acc) => (
              <div key={acc.id} className="product-card">
                <div className="product-card-media">
                  <img src={acc.primary_image} alt={acc.name} loading="lazy" />
                </div>
                <div className="product-card-body">
                  <h3 className="h-card">{acc.name}</h3>
                  <p style={{ fontSize: 13, color: 'var(--ink-muted)', margin: 0 }}>{acc.subtitle}</p>
                  <div className="product-card-footer">
                    <span className="price-tag">{formatCAD(acc.price_cad)}</span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        addToCart({
                          product_id: acc.id,
                          variant_id: acc.variants?.[0]?.id || null,
                          item_type: 'product',
                          quantity: 1,
                        })
                      }
                    >
                      <ShoppingBag size={13} /> ADD TO BAG
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 19: PRECISION SIZING GUIDE */}
      <section className="section section-white" style={{ borderTop: '1px solid var(--border)' }}>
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
                    range: '128mm – 145mm',
                    description: 'Horizontal width across the front frame from temple hinge to hinge.',
                  },
                  {
                    code: '02 / NOSE BRIDGE',
                    title: 'Bridge Distance',
                    range: '16mm – 22mm',
                    description: 'Distance between the two lenses where the frame rests across your bridge.',
                  },
                  {
                    code: '03 / ARM CONTOUR',
                    title: 'Temple Length',
                    range: '138mm – 148mm',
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

      {/* SECTION 20: CUSTOMER TESTIMONIALS (CLEARLY LABELED PLACEHOLDER LAYOUT) */}
      <section className="section section-ivory" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header-center">
            <span className="eyebrow">CUSTOMER PERSPECTIVES • DEMO PLACEHOLDER LAYOUT</span>
            <h2 className="h-section">A CLEARER KIND OF CONFIDENCE.</h2>
            <p className="lead">
              Illustrative testimonial layout matching the approved design — replace with verified client
              reviews in Admin CMS upon commercial launch.
            </p>
          </div>

          <div className="grid-3">
            {testimonials.map((t, idx) => (
              <div key={idx} className="review-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge">{t.label || 'Placeholder Demo Review'}</span>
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

      {/* SECTION 21: NEWSLETTER SUBSCRIPTION (ATELIER DISPATCHES) */}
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
