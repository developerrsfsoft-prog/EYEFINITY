import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Eye, Layers, Shield, Sun } from 'lucide-react';
import SeoHead from '../components/SeoHead';
import { SizingDiagram } from '../components/ShapeIcons';

const GUIDE_CONTENT = {
  'single-vision': {
    eyebrow: 'LENS GUIDE 01',
    title: 'Single-Vision Lenses',
    subtitle: 'Uniform prescription power across the entire lens surface for crisp distance, driving, or reading vision.',
    whenToChoose: [
      'You need correction for nearsightedness (myopia), farsightedness (hyperopia), or astigmatism.',
      'You prefer dedicated reading glasses or clear all-day distance eyewear.',
      'Your prescription does not include an ADD value (or you want single-purpose reading lenses).',
    ],
    specs: [
      ['Recommended Index', '1.59 Polycarbonate (±0.25 to ±3.25) or 1.67 High-Index (±3.50 and stronger)'],
      ['Included Coatings', 'Multi-layer Anti-Reflective, Scratch-Resistant Hard Coat, 100% UV400'],
      ['Optional Upgrades', 'Blue-Light Filtering, Photochromic Light-Adaptive, Polarized Sun Tint'],
    ],
  },
  progressive: {
    eyebrow: 'LENS GUIDE 02',
    title: 'Progressive Lenses',
    subtitle: 'Seamless multifocal lenses integrating distance, intermediate screen, and near reading zones with no visible line.',
    whenToChoose: [
      'Your optometrist prescription includes an ADD value (typically +0.75 to +3.00).',
      'You want one pair of glasses for driving, computer work, and reading without switching pairs.',
      'You want wide digital freeform corridors that reduce peripheral swim.',
    ],
    specs: [
      ['Surfacing Method', 'Canadian Digital Freeform Wide-Corridor Progressive'],
      ['Frame Recommendation', 'Minimum 32mm lens height (The Ellis, The Morgan, or The Rowan are ideal)'],
      ['Verification', 'Dual-PD and prescription ADD manually verified before surfacing'],
    ],
  },
  'blue-light': {
    eyebrow: 'LENS GUIDE 03',
    title: 'Blue-Light Filtering Lenses',
    subtitle: 'Targeted HEV blue-violet light filtration engineered for studio monitors, tablets, and evening visual comfort.',
    whenToChoose: [
      'You spend 5+ hours daily working across laptops, dual monitors, or mobile screens.',
      'You want reduced screen glare and subtle evening visual comfort without heavy amber color distortion.',
      'Available both with prescription correction or as non-prescription (plano) studio eyewear.',
    ],
    specs: [
      ['Spectrum Filtered', 'Selective 400–455nm High-Energy Visible (HEV) wavelengths'],
      ['Color Fidelity', 'Ultra-low residual yellow cast suitable for designers & photographers'],
      ['Standard Finish', 'Paired with hydrophobic anti-reflective and scratch-resistant coatings'],
    ],
  },
  photochromic: {
    eyebrow: 'LENS GUIDE 04',
    title: 'Photochromic Light-Adaptive Lenses',
    subtitle: 'Intelligent UV-reactive lenses that remain crystal clear indoors and darken smoothly in outdoor sunlight.',
    whenToChoose: [
      'You frequently transition between bright Canadian outdoors and indoor spaces.',
      'You want 100% UV400 solar defence without carrying a separate pair of prescription sunglasses.',
      'You want seamless clarity across both single-vision and progressive prescriptions.',
    ],
    specs: [
      ['Activation Trigger', 'Direct outdoor UV radiation (clear indoors, charcoal tint outdoors)'],
      ['UV Protection', '100% UVA & UVB (UV400) protection in both clear and tinted states'],
      ['Note for Driving', 'Car windshields block UV light; for dedicated driving tint, consider polarized sunglasses'],
    ],
  },
};

export function LensGuidesHub() {
  return (
    <>
      <SeoHead
        title="Optical Lens Guides & Education"
        description="Understand single-vision, progressive, blue-light, and photochromic lenses, refractive index options, and how to read your optometrist prescription."
        canonicalPath="/lens-guides"
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">EYEFINITY OPTICAL EDUCATION</span>
          <h1 className="h-section">Understand Your Lenses. Choose With Confidence.</h1>
          <p className="lead">
            Explore how lens design, refractive index, coatings, and your prescription measurements work together
            for crisp, comfortable daily vision.
          </p>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <div className="grid-2" style={{ marginBottom: 52 }}>
            {[
              { slug: 'single-vision', icon: Eye, ...GUIDE_CONTENT['single-vision'] },
              { slug: 'progressive', icon: Layers, ...GUIDE_CONTENT.progressive },
              { slug: 'blue-light', icon: Shield, ...GUIDE_CONTENT['blue-light'] },
              { slug: 'photochromic', icon: Sun, ...GUIDE_CONTENT.photochromic },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.slug} className="card-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="eyebrow">{item.eyebrow}</span>
                    <Icon size={18} color="var(--accent)" />
                  </div>
                  <h2 className="h-card" style={{ fontSize: '1.6rem' }}>{item.title}</h2>
                  <p style={{ fontSize: 14, color: 'var(--ink-body)', margin: 0, flex: 1 }}>{item.subtitle}</p>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 8 }}>
                    <Link to={`/lens-guides/${item.slug}`} className="btn btn-outline btn-sm">
                      Read Full Guide
                    </Link>
                    <Link to={`/lenses?vision=${item.slug}`} className="text-link" style={{ fontSize: 11 }}>
                      Configure Now &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reading Your Prescription Reference */}
          <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
            <span className="eyebrow">PRESCRIPTION DECODER</span>
            <h2 className="h-section" style={{ fontSize: '2rem', marginBottom: 16 }}>
              How to Read Your Optometrist Prescription
            </h2>
            <div className="grid-3">
              {[
                ['OD & OS', 'OD (Oculus Dexter) refers to your Right Eye; OS (Oculus Sinister) refers to your Left Eye.'],
                ['SPH (Sphere)', 'Measures nearsightedness (minus, e.g. -2.25) or farsightedness (plus, e.g. +1.50).'],
                ['CYL & AXIS', 'Corrects astigmatism. CYL indicates strength; AXIS (1°–180°) defines orientation.'],
                ['ADD (Addition)', 'Magnifying power added to the lower lens for progressive or dedicated reading glasses.'],
                ['PD (Pupillary Distance)', 'Millimeter distance between your pupils (typically 58–68mm) so optical centers align with your eyes.'],
                ['Prescription Date', 'Optometrists recommend an eye exam within the past 2 years for accurate prescription eyewear.'],
              ].map(([term, def]) => (
                <div key={term} style={{ background: '#fff', padding: 16, borderRadius: 4, border: '1px solid var(--border)' }}>
                  <strong style={{ display: 'block', marginBottom: 6, color: 'var(--accent)', fontSize: 13 }}>{term}</strong>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-body)' }}>{def}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function SpecificLensGuidePage({ guideKey }) {
  const g = GUIDE_CONTENT[guideKey] || GUIDE_CONTENT['single-vision'];
  return (
    <>
      <SeoHead
        title={`${g.title} Guide`}
        description={g.subtitle}
        canonicalPath={`/lens-guides/${guideKey}`}
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <Link to="/lens-guides" className="text-link" style={{ marginBottom: 18 }}>
            &larr; All Lens Guides
          </Link>
          <div>
            <span className="eyebrow">{g.eyebrow}</span>
            <h1 className="h-section">{g.title}</h1>
            <p className="lead">{g.subtitle}</p>
          </div>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <div className="grid-2" style={{ gap: 36 }}>
            <div className="card-box">
              <span className="eyebrow">IDEAL FOR</span>
              <h2 className="h-card" style={{ margin: '8px 0 16px' }}>When to Choose {g.title}</h2>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {g.whenToChoose.map((pt) => (
                  <li key={pt} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14 }}>
                    <CheckCircle2 size={17} color="var(--accent)" style={{ flexShrink: 0, marginTop: 3 }} />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card-box" style={{ background: 'var(--bg-ivory)' }}>
              <span className="eyebrow">OPTICAL SPECIFICATIONS</span>
              <h2 className="h-card" style={{ margin: '8px 0 16px' }}>Atelier Technical Profile</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {g.specs.map(([k, v]) => (
                  <div key={k} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                    <div className="mono-spec" style={{ color: 'var(--accent)', fontWeight: 600 }}>{k}</div>
                    <div style={{ fontSize: 14, marginTop: 3 }}>{v}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link to={`/lenses?vision=${guideKey}`} className="btn btn-primary">
                  Configure {g.title} <ArrowRight size={14} />
                </Link>
                <Link to="/lens-replacement" className="btn btn-outline">
                  Use My Existing Frames
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function FrameSizeGuidePage() {
  return (
    <>
      <SeoHead
        title="Frame Size & Optical Fit Guide"
        description="Learn how to measure Frame Width, Lens Width, Bridge Distance, and Temple Length to find your exact EYEFINITY eyewear fit."
        canonicalPath="/frame-size-guide"
      />

      <section className="section-sm section-ivory" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <span className="eyebrow">PRECISION SIZING</span>
          <h1 className="h-section">Your Fit, Figured Out.</h1>
          <p className="lead">
            Look at the inside of your current glasses temple arm for three millimeter numbers (for example,
            <code> 52 □ 18 — 142</code>) to match your ideal EYEFINITY silhouette.
          </p>
        </div>
      </section>

      <section className="section-sm section-white">
        <div className="container">
          <SizingDiagram />

          <div className="grid-3" style={{ marginTop: 32, marginBottom: 40 }}>
            {[
              ['Narrow Fit', '126 – 132 mm Total Width', 'Lens widths 46–49mm. Best suited to slender temple profiles and narrower bridges.'],
              ['Medium Fit', '133 – 139 mm Total Width', 'Lens widths 50–52mm. Fits the majority of adult faces with balanced weight distribution.'],
              ['Wide Fit', '140 – 146 mm Total Width', 'Lens widths 53–56mm. Generous hinge-to-hinge span preventing temple pressure.'],
            ].map(([tier, range, desc]) => (
              <div key={tier} className="card-box">
                <span className="eyebrow">{range}</span>
                <h2 className="h-card" style={{ margin: '6px 0 8px' }}>{tier}</h2>
                <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-body)' }}>{desc}</p>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/virtual-try-on" className="btn btn-primary">
              Check Proportion Live with Virtual Try-On &rarr;
            </Link>
            <Link to="/eyeglasses" className="btn btn-outline">
              Browse Optical Frames
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
