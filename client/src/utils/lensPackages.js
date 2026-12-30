/**
 * Official EYEFINITY Lens Options & Pricing Schedule (CAD)
 * Exact names and CAD add-on rates per Eye Finity — Website Rates & Pricing Guide.
 * Hydrated dynamically from `/api/catalog/lenses` so Admin price/name updates reflect live.
 */

export const FRAME_SIZE_SPECS = [
  { key: 'Small', label: 'Small', range: 'Below 48 mm', desc: 'Narrow / Kids & petite fit' },
  { key: 'Medium', label: 'Medium', range: '48 to 55 mm', desc: 'Standard balanced everyday fit' },
  { key: 'Large', label: 'Large', range: 'Above 55 mm', desc: 'Wide relaxed fit' },
  { key: 'XL', label: 'XL', range: 'Above 58 mm', desc: 'Extra-wide comfort fit' },
];

export const FRAME_SIZE_MAP = Object.fromEntries(FRAME_SIZE_SPECS.map((s) => [s.key, s]));

export const LENS_VARIETY_DEFINITIONS = [
  // ================= A. WITH POWER (SINGLE VISION PRESCRIPTION) =================
  {
    id: 'sv-anti-glare-premium',
    lensTypeCode: 'sv-anti-glare-premium',
    categoryGroup: 'single_vision',
    name: 'Anti Glare Premium',
    shortName: 'Anti Glare Premium',
    badge: 'FREE INCLUDED',
    indexLabel: 'Single Vision Prescription',
    powerRange: 'SPH ±0.25 to ±6.00 • CYL up to ±3.00',
    warranty: 'Anti-Glare & UV400 Included',
    tagline: 'Crisp single-vision prescription clarity with anti-reflective glare protection.',
    coatingCodes: [],
    fallbackAddonCad: 0,
    previewKey: 'anti-glare',
    previewChipColor: '#2dd4bf',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Included Free with Frame (0 CAD Add-On)',
      'Anti-Reflective & Glare Reduction',
      'Scratch-Resistant & 100% UV400 Protection',
    ],
  },
  {
    id: 'sv-normal-blue-screen',
    lensTypeCode: 'sv-normal-blue-screen',
    categoryGroup: 'single_vision',
    name: 'Normal Blue Screen',
    shortName: 'Normal Blue Screen',
    badge: 'FREE INCLUDED',
    indexLabel: 'Single Vision • Blue Filter',
    powerRange: 'SPH ±0.25 to ±6.00 • CYL up to ±3.00',
    warranty: 'Blue-Screen Filter Included',
    tagline: 'Everyday blue-screen digital protection included at no extra add-on charge.',
    coatingCodes: [],
    fallbackAddonCad: 0,
    previewKey: 'blue-cut',
    previewChipColor: '#3b82f6',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Included Free with Frame (0 CAD Add-On)',
      'Filters Everyday Laptop & Phone Blue Light',
      'Anti-Glare & 100% UV400 Protection',
    ],
  },
  {
    id: 'sv-owndays-japan-blu-plus',
    lensTypeCode: 'sv-owndays-japan-blu-plus',
    categoryGroup: 'single_vision',
    name: 'Owndays Japan Blu+',
    shortName: 'Owndays Japan Blu+',
    badge: 'MOST POPULAR',
    indexLabel: 'Japanese Blu+ Optical Series',
    powerRange: 'SPH ±0.25 to ±6.00 • CYL up to ±4.00',
    warranty: '1-Year Optical Warranty',
    tagline: 'Japanese optical blue-light shield with superior clarity and smudge resistance.',
    coatingCodes: [],
    fallbackAddonCad: 25,
    previewKey: 'blue-cut',
    previewChipColor: '#2563eb',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Owndays Japan Blu+ Digital Shield',
      'Hydrophobic Water & Smudge Repellent',
      'True-Colour Anti-Glare & UV400',
    ],
  },
  {
    id: 'sv-owndays-japan-blu-plus-thin',
    lensTypeCode: 'sv-owndays-japan-blu-plus-thin',
    categoryGroup: 'single_vision',
    name: 'Owndays Japan Blu+ Thin',
    shortName: 'Owndays Blu+ Thin',
    badge: 'SLIM PROFILE',
    indexLabel: 'Japanese High-Index Thin',
    powerRange: 'SPH ±2.00 to ±8.00 • CYL up to ±4.00',
    warranty: '1-Year Optical Warranty',
    tagline: 'Thinner, lighter Japanese high-index profile with Blu+ digital protection.',
    coatingCodes: [],
    fallbackAddonCad: 45,
    previewKey: 'high-index',
    previewChipColor: '#7c3aed',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Thinner, Lighter High-Index Edges',
      'Owndays Japan Blu+ Blue-Light Shield',
      'Anti-Glare, Scratch & UV400 Protection',
    ],
  },
  {
    id: 'sv-owndays-japan-blu-plus-ishield-thin',
    lensTypeCode: 'sv-owndays-japan-blu-plus-ishield-thin',
    categoryGroup: 'single_vision',
    name: 'Owndays Japan Blu+ iShield Thin',
    shortName: 'Blu+ iShield Thin',
    badge: 'ISHIELD ARMOR',
    indexLabel: 'Japanese Ultra-Thin iShield',
    powerRange: 'SPH ±2.00 to ±8.00 • CYL up to ±4.00',
    warranty: '1-Year iShield Warranty',
    tagline: 'Ultra-thin iShield optical coating with advanced glare, scratch, and blue-light defense.',
    coatingCodes: [],
    fallbackAddonCad: 75,
    previewKey: 'high-index',
    previewChipColor: '#6d28d9',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Ultra-Thin Japanese High-Index Profile',
      'Multi-Layer iShield Scratch & Smudge Armor',
      'Maximum Blu+ Screen & Glare Defense',
    ],
  },
  {
    id: 'sv-owndays-ishield-honeycomb',
    lensTypeCode: 'sv-owndays-ishield-honeycomb',
    categoryGroup: 'single_vision',
    name: 'Owndays iShield HoneyComb',
    shortName: 'iShield HoneyComb',
    badge: 'FLAGSHIP',
    indexLabel: 'HoneyComb Anti-Glare Matrix',
    powerRange: 'SPH ±0.25 to ±8.00 • CYL up to ±4.00',
    warranty: '1-Year Flagship Warranty',
    tagline: 'Micro-hexagonal HoneyComb anti-glare lattice built for night driving and crisp contrast.',
    coatingCodes: [],
    fallbackAddonCad: 80,
    previewKey: 'high-index',
    previewChipColor: '#0e4d45',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Micro-HoneyComb Anti-Glare Diffusion Matrix',
      'Superior Night-Driving & Headlight Contrast',
      'Ultra-Durable iShield Hard Coat & UV400',
    ],
  },

  // ================= B. ZERO POWER (NON-PRESCRIPTION) =================
  {
    id: 'zp-blue-screen-blu-photochromatic',
    lensTypeCode: 'zp-blue-screen-blu-photochromatic',
    categoryGroup: 'zero_power',
    name: 'Blue Screen Lenses — Blu Photochromatic',
    shortName: 'Blu Photochromatic',
    badge: 'INDOOR → OUTDOOR',
    indexLabel: 'Zero Power • Light-Adaptive',
    powerRange: 'Zero Power (Non-Prescription)',
    warranty: '1-Year Adaptive Warranty',
    tagline: 'Non-prescription blue-screen lenses that automatically darken outdoors in sunlight.',
    coatingCodes: [],
    fallbackAddonCad: 25,
    previewKey: 'photochromic-dark',
    previewChipColor: '#334155',
    supportsZeroPower: true,
    needsAddPower: false,
    isPhotochromic: true,
    features: [
      'No Prescription Needed (Zero Power)',
      'Clear Indoors, Tinted Outdoors in UV',
      'Blue Screen Digital Shield & UV400',
    ],
  },
  {
    id: 'zp-blue-screen-anti-fog',
    lensTypeCode: 'zp-blue-screen-anti-fog',
    categoryGroup: 'zero_power',
    name: 'Blue Screen Lenses — Anti Fog',
    shortName: 'Blue Screen Anti-Fog',
    badge: 'ANTI-FOG',
    indexLabel: 'Zero Power • Anti-Fog Blue Cut',
    powerRange: 'Zero Power (Non-Prescription)',
    warranty: '1-Year Optical Warranty',
    tagline: 'Fog-resistant blue-screen lenses built for temperature changes and all-day screen wear.',
    coatingCodes: [],
    fallbackAddonCad: 25,
    previewKey: 'blue-cut',
    previewChipColor: '#0ea5e9',
    supportsZeroPower: true,
    needsAddPower: false,
    features: [
      'No Prescription Needed (Zero Power)',
      'Anti-Fog Coating for Canadian Winters',
      'Digital Blue-Light & Glare Reduction',
    ],
  },
  {
    id: 'zp-all-tinted-colors',
    lensTypeCode: 'zp-all-tinted-colors',
    categoryGroup: 'zero_power',
    name: 'All Tinted Colors',
    shortName: 'All Tinted Colors',
    badge: 'CUSTOM TINT',
    indexLabel: 'Zero Power • UV400 Tinted',
    powerRange: 'Zero Power (Non-Prescription)',
    warranty: '100% UV400 Sun Protection',
    tagline: 'Custom non-prescription tinted lenses available across smoke, amber, and fashion shades.',
    coatingCodes: [],
    fallbackAddonCad: 15,
    previewKey: 'photochromic-dark',
    previewChipColor: '#b45309',
    supportsZeroPower: true,
    needsAddPower: false,
    features: [
      'No Prescription Needed (Zero Power)',
      'Custom Fashion & Sun Tint Options',
      '100% UV400 & Scratch-Resistant Coat',
    ],
  },

  // ================= D. PROGRESSIVE OR BIFOCALS =================
  {
    id: 'pb-regular-bifocal',
    lensTypeCode: 'pb-regular-bifocal',
    categoryGroup: 'progressive_bifocal',
    name: 'Regular Bifocal',
    shortName: 'Regular Bifocal',
    badge: 'DUAL FOCUS',
    indexLabel: 'Classic Bifocal (Far + Near)',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Optical Warranty',
    tagline: 'Classic two-zone bifocal lens for clear distance viewing and close reading.',
    coatingCodes: [],
    fallbackAddonCad: 15,
    previewKey: 'progressive',
    previewChipColor: '#d97706',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Distinct Far & Near Reading Zones',
      'Reading (+) Addition Included',
      'Anti-Glare, Scratch & UV400',
    ],
  },
  {
    id: 'pb-circular-bifocal-kt',
    lensTypeCode: 'pb-circular-bifocal-kt',
    categoryGroup: 'progressive_bifocal',
    name: 'Circular Bifocal KT',
    shortName: 'Circular Bifocal KT',
    badge: 'KRYPTOK KT',
    indexLabel: 'Circular-Segment Bifocal',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Optical Warranty',
    tagline: 'Discreet circular Kryptok reading segment with smooth everyday dual-focus clarity.',
    coatingCodes: [],
    fallbackAddonCad: 40,
    previewKey: 'progressive',
    previewChipColor: '#b45309',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Discreet Circular KT Near Segment',
      'Comfortable Distance & Reading Focus',
      'Anti-Glare & UV400 Included',
    ],
  },
  {
    id: 'pb-anti-glare-normal-view-progressive',
    lensTypeCode: 'pb-anti-glare-normal-view-progressive',
    categoryGroup: 'progressive_bifocal',
    name: 'Anti Glare Normal View Progressive',
    shortName: 'Anti Glare Progressive',
    badge: 'NO-LINE',
    indexLabel: 'No-Line All-Distance Progressive',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Adaptation Warranty',
    tagline: 'Seamless no-line multifocal progressive lens for distance, computer, and reading.',
    coatingCodes: [],
    fallbackAddonCad: 25,
    previewKey: 'progressive',
    previewChipColor: '#0f766e',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Zero Visible Bifocal Line',
      'Smooth Far, Intermediate & Near Focus',
      'Anti-Glare, Scratch & UV400 Included',
    ],
  },
  {
    id: 'pb-blue-normal-view-progressive',
    lensTypeCode: 'pb-blue-normal-view-progressive',
    categoryGroup: 'progressive_bifocal',
    name: 'Blue Normal View Progressive',
    shortName: 'Blue Normal Progressive',
    badge: 'MOST POPULAR',
    indexLabel: 'No-Line Progressive + Blue Filter',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Adaptation Warranty',
    tagline: 'All-distance no-line progressive lens upgraded with digital blue-screen protection.',
    coatingCodes: [],
    fallbackAddonCad: 70,
    previewKey: 'blue-cut',
    previewChipColor: '#2563eb',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Seamless All-Distance No-Line Vision',
      'Integrated Blue-Screen Digital Filter',
      'Ideal for Office, Screens & Reading',
    ],
  },
  {
    id: 'pb-photochromatic-blue-progressive',
    lensTypeCode: 'pb-photochromatic-blue-progressive',
    categoryGroup: 'progressive_bifocal',
    name: 'Photochromatic (with Blue Normal View Progressive)',
    shortName: 'Photochromatic Blue Progressive',
    badge: 'INDOOR → OUTDOOR',
    indexLabel: 'Adaptive Progressive + Blue Cut',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Adaptive Warranty',
    tagline: 'Light-adaptive indoor/outdoor progressive with integrated blue-light screen defense.',
    coatingCodes: [],
    fallbackAddonCad: 45,
    previewKey: 'photochromic-dark',
    previewChipColor: '#334155',
    supportsZeroPower: false,
    needsAddPower: true,
    isPhotochromic: true,
    features: [
      'Auto-Darkening Photochromic UV Tint',
      'Blue Normal View No-Line Progressive',
      'Clear Indoors, Sunglass Tint Outdoors',
    ],
  },
  {
    id: 'pb-blue-wide-view-progressive',
    lensTypeCode: 'pb-blue-wide-view-progressive',
    categoryGroup: 'progressive_bifocal',
    name: 'Blue Wide View Progressive',
    shortName: 'Blue Wide View Progressive',
    badge: 'WIDE CORRIDOR',
    indexLabel: 'Flagship Digital Wide Progressive',
    powerRange: 'SPH ±0.25 to ±8.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Flagship Warranty',
    tagline: 'Extra-wide distortion-free progressive corridor with full blue-screen defense.',
    coatingCodes: [],
    fallbackAddonCad: 110,
    previewKey: 'progressive',
    previewChipColor: '#0e4d45',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Extra-Wide Distortion-Free Corridor',
      'Fastest Natural All-Distance Adaptation',
      'Premium Blue-Light & Anti-Glare Shield',
    ],
  },
];

// Standard 0.25 diopter step arrays for quick in-drawer Rx entry
export const SPH_OPTIONS = (() => {
  const vals = ['0.00'];
  for (let v = -0.25; v >= -8.0; v -= 0.25) vals.push(v.toFixed(2));
  for (let v = 0.25; v <= 6.0; v += 0.25) vals.push(`+${v.toFixed(2)}`);
  return vals;
})();

export const CYL_OPTIONS = (() => {
  const vals = ['0.00'];
  for (let v = -0.25; v >= -4.0; v -= 0.25) vals.push(v.toFixed(2));
  for (let v = 0.25; v <= 4.0; v += 0.25) vals.push(`+${v.toFixed(2)}`);
  return vals;
})();

export const ADD_OPTIONS = (() => {
  const vals = [''];
  for (let v = 0.75; v <= 3.5; v += 0.25) vals.push(`+${v.toFixed(2)}`);
  return vals;
})();

export const PD_OPTIONS = (() => {
  const vals = [];
  for (let v = 54; v <= 74; v += 0.5) vals.push(v.toFixed(1));
  return vals;
})();

/**
 * Hydrates all 15 official PDF lens options with live DB IDs & prices from `/api/catalog/lenses`.
 */
export function buildLiveLensPackages(lensTypes = []) {
  const ltByCode = new Map(lensTypes.map((lt) => [lt.code, lt]));

  return LENS_VARIETY_DEFINITIONS.map((def) => {
    const lt = ltByCode.get(def.lensTypeCode) || null;
    const addonPriceCad = lt
      ? Number(Number(lt.starting_price_cad || 0).toFixed(2))
      : Number(def.fallbackAddonCad);

    return {
      ...def,
      name: lt?.name || def.name,
      lensTypeId: lt?.id || null,
      addonPriceCad,
      lensTypeName: lt?.name || def.name,
    };
  });
}

/**
 * Returns RGBA lens tint parameters for realistic optical coating & photochromic rendering.
 * Used identically in VariantFrameImage (studio product photo) and eyewearOverlay (face AR).
 */
export function getLensPreviewStyle(previewKey) {
  switch (previewKey) {
    case 'anti-glare':
      return {
        label: 'Anti-Glare AR',
        r: 120,
        g: 224,
        b: 196,
        studioAlpha: 0.14,
        arAlpha: 34,
        sheenR: 175,
        sheenG: 255,
        sheenB: 230,
        sheenStrength: 0.22,
      };
    case 'blue-cut':
      return {
        label: 'BLU Screen Shield',
        r: 96,
        g: 165,
        b: 250,
        studioAlpha: 0.18,
        arAlpha: 44,
        sheenR: 165,
        sheenG: 215,
        sheenB: 255,
        sheenStrength: 0.28,
      };
    case 'high-index':
      return {
        label: 'Japanese Thin iShield',
        r: 196,
        g: 186,
        b: 252,
        studioAlpha: 0.12,
        arAlpha: 30,
        sheenR: 238,
        sheenG: 232,
        sheenB: 255,
        sheenStrength: 0.24,
      };
    case 'photochromic-dark':
      return {
        label: 'Photochromic (Outdoor UV)',
        r: 34,
        g: 40,
        b: 48,
        studioAlpha: 0.68,
        arAlpha: 178,
        sheenR: 190,
        sheenG: 205,
        sheenB: 220,
        sheenStrength: 0.18,
        isDarkTint: true,
      };
    case 'photochromic-clear':
      return {
        label: 'Photochromic (Indoor Clear)',
        r: 185,
        g: 205,
        b: 215,
        studioAlpha: 0.08,
        arAlpha: 22,
        sheenR: 220,
        sheenG: 235,
        sheenB: 245,
        sheenStrength: 0.16,
      };
    case 'progressive':
      return {
        label: 'Progressive / Bifocal',
        r: 218,
        g: 192,
        b: 148,
        studioAlpha: 0.14,
        arAlpha: 36,
        sheenR: 248,
        sheenG: 234,
        sheenB: 205,
        sheenStrength: 0.22,
      };
    default:
      return null;
  }
}
