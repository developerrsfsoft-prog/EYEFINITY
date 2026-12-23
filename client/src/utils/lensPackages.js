/**
 * Curated Lenskart-style Eyeglass Lens Packages mapped directly to Turso DB
 * `lens_types` and `lens_coatings` records, including refractive index,
 * supported power/diopter points, warranty, and live optical preview shaders
 * for both studio product images and MediaPipe Virtual Try-On.
 */

export const LENS_VARIETY_DEFINITIONS = [
  {
    id: 'anti-glare-basic',
    name: 'Anti-Glare Premium',
    shortName: 'Anti-Glare 1.50',
    badge: 'ESSENTIAL',
    indexLabel: '1.50 Standard Index',
    powerRange: 'SPH ±0.25 to ±3.00 • CYL up to ±2.00',
    warranty: '6-Month Coating Warranty',
    tagline: 'Crisp single-vision clarity with anti-reflective glare protection.',
    lensTypeCode: 'single-vision',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 59,
    previewKey: 'anti-glare',
    previewChipColor: '#2dd4bf',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      '1.50 Standard Index Single-Vision',
      'Anti-Reflective & Glare Reduction',
      'Scratch & Crack-Resistant Hard Coat',
      '100% UV400 Sun Protection Included',
    ],
  },
  {
    id: 'blu-screen-shield',
    name: 'BLU Screen & Digital Cut',
    shortName: 'BLU Blue-Cut 1.56',
    badge: 'MOST POPULAR',
    indexLabel: '1.56 Blue-Cut Index',
    powerRange: 'Zero Power or SPH ±0.25 to ±4.00',
    warranty: '1-Year Optical Warranty',
    tagline: 'Blocks 95% harmful digital blue light — Zero Power or Prescription.',
    lensTypeCode: 'blue-light',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 89,
    previewKey: 'blue-cut',
    previewChipColor: '#3b82f6',
    supportsZeroPower: true,
    needsAddPower: false,
    features: [
      'Filters 400–455nm Harmful Blue Light',
      'Available in Zero-Power or Prescription',
      'Anti-Glare, Dust & Smudge Repellent',
      'Built for Laptops, Phones & Office Work',
    ],
  },
  {
    id: 'high-index-thin',
    name: 'Ultra-Thin High-Index 1.67',
    shortName: 'Ultra-Thin 1.67',
    badge: '35% THINNER',
    indexLabel: '1.67 High-Index Aspheric',
    powerRange: 'SPH ±3.00 to ±8.00 • CYL up to ±4.00',
    warranty: '1-Year Optical Warranty',
    tagline: 'Featherlight 35% thinner slim-edge lenses built for higher powers.',
    lensTypeCode: 'single-vision',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400', 'high-index-167'],
    fallbackAddonCad: 114,
    previewKey: 'high-index',
    previewChipColor: '#8b5cf6',
    supportsZeroPower: false,
    needsAddPower: false,
    features: [
      'Up to 35% Thinner & Lighter Edges',
      'Ideal for High Powers (±3.00 to ±8.00)',
      'Hydrophobic Water & Oil Repellent',
      'Anti-Reflective, Scratch & UV400',
    ],
  },
  {
    id: 'photochromic-adaptive',
    name: 'Photochromic Day-to-Night',
    shortName: 'Photochromic 1.59',
    badge: 'INDOOR → OUTDOOR',
    indexLabel: '1.59 Light-Adaptive',
    powerRange: 'Zero Power or SPH ±0.25 to ±6.00',
    warranty: '1-Year Adaptive Warranty',
    tagline: 'Crystal clear indoors, automatically darkens into sunglasses outdoors.',
    lensTypeCode: 'photochromic',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 129,
    previewKey: 'photochromic-dark',
    previewChipColor: '#334155',
    supportsZeroPower: true,
    needsAddPower: false,
    isPhotochromic: true,
    features: [
      'Reacts Automatically to Outdoor UV',
      'Clear Indoors, Charcoal Tint Outdoors',
      'Impact-Resistant 1.59 Polycarbonate',
      'Premium Anti-Reflective & 100% UV400',
    ],
  },
  {
    id: 'progressive-multifocal',
    name: 'Progressive Multifocal',
    shortName: 'Progressive 1.59',
    badge: 'ALL-DISTANCE',
    indexLabel: '1.59 Digital Freeform',
    powerRange: 'SPH ±0.25 to ±6.00 • ADD +0.75 to +3.50',
    warranty: '1-Year Adaptation Warranty',
    tagline: 'Seamless no-line focus for distance, computer, and close reading.',
    lensTypeCode: 'progressive',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 149,
    previewKey: 'progressive',
    previewChipColor: '#d97706',
    supportsZeroPower: false,
    needsAddPower: true,
    features: [
      'Smooth Far, Computer & Reading Zones',
      'Zero Visible Bifocal Line',
      'Wide Distortion-Free Reading Corridor',
      'Anti-Reflective, Scratch & UV400',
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
 * Hydrates the 5 lens packages with live Turso DB IDs and real prices from `/api/catalog/lenses`.
 */
export function buildLiveLensPackages(lensTypes = [], lensCoatings = []) {
  const ltByCode = new Map(lensTypes.map((lt) => [lt.code, lt]));
  const coByCode = new Map(lensCoatings.map((c) => [c.code, c]));

  return LENS_VARIETY_DEFINITIONS.map((def) => {
    const lt = ltByCode.get(def.lensTypeCode) || null;
    const baseLensPrice = lt ? Number(lt.starting_price_cad || 0) : def.fallbackAddonCad;
    const coatingsExtra = lt
      ? def.coatingCodes.reduce((sum, code) => {
          const co = coByCode.get(code);
          return sum + Number(co?.price_cad || 0);
        }, 0)
      : 0;
    const addonPriceCad = Number((baseLensPrice + coatingsExtra).toFixed(2));

    return {
      ...def,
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
        label: 'Ultra-Thin 1.67',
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
        label: 'Progressive Multifocal',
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
