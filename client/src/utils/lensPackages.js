/**
 * Curated Lenskart-style Eyeglass Lens Packages mapped directly to Turso DB
 * `lens_types` and `lens_coatings` records, with live optical preview shaders
 * for both studio product images and MediaPipe Virtual Try-On.
 */

export const LENS_VARIETY_DEFINITIONS = [
  {
    id: 'anti-glare-basic',
    name: 'Anti-Glare Basic',
    shortName: 'Anti-Glare',
    badge: 'ESSENTIAL',
    indexLabel: '1.50 Standard Index',
    tagline: 'Crisp single-vision clarity with anti-reflective glare protection.',
    lensTypeCode: 'single-vision',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 59,
    previewKey: 'anti-glare',
    previewChipColor: '#2dd4bf',
    supportsZeroPower: false,
    features: [
      '1.50 Standard Optical Single-Vision',
      'Anti-Reflective Glare Reduction',
      'Scratch-Resistant Hard Coat',
      '100% UV400 Protection Included',
    ],
  },
  {
    id: 'blu-screen-shield',
    name: 'BLU Screen Shield',
    shortName: 'BLU Blue-Cut',
    badge: 'MOST POPULAR',
    indexLabel: '1.56 Blue-Cut Index',
    tagline: 'Blocks 95% harmful digital blue light — Zero Power or Prescription.',
    lensTypeCode: 'blue-light',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 89,
    previewKey: 'blue-cut',
    previewChipColor: '#3b82f6',
    supportsZeroPower: true,
    features: [
      'Filters 400–455nm Digital Blue Light',
      'Available in Zero-Power or Prescription',
      'Anti-Glare & Smudge-Resistant Finish',
      'Reduces Eye Strain on Screens & Phones',
    ],
  },
  {
    id: 'high-index-thin',
    name: 'Ultra-Thin High-Index 1.67',
    shortName: 'Ultra-Thin 1.67',
    badge: '35% THINNER',
    indexLabel: '1.67 High-Index',
    tagline: 'Featherlight slim-edge lenses built for stronger prescriptions.',
    lensTypeCode: 'single-vision',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400', 'high-index-167'],
    fallbackAddonCad: 114,
    previewKey: 'high-index',
    previewChipColor: '#8b5cf6',
    supportsZeroPower: false,
    features: [
      'Up to 35% Thinner & Lighter Profile',
      'Recommended for Powers ±3.50 & Above',
      'Hydrophobic Water & Dust Repellent',
      'Anti-Reflective, Scratch & UV400',
    ],
  },
  {
    id: 'photochromic-adaptive',
    name: 'Photochromic Day-to-Night',
    shortName: 'Photochromic',
    badge: 'INDOOR → OUTDOOR',
    indexLabel: '1.59 Light-Adaptive',
    tagline: 'Crystal clear indoors, automatically darkens into sunglasses outdoors.',
    lensTypeCode: 'photochromic',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 129,
    previewKey: 'photochromic-dark',
    previewChipColor: '#334155',
    supportsZeroPower: true,
    isPhotochromic: true,
    features: [
      'Adapts Automatically to Outdoor UV Sunlight',
      'Clear Indoors, Charcoal Sun Tint Outdoors',
      '2-in-1 Eyeglasses & Sunglasses Convenience',
      'Premium Anti-Reflective & 100% UV400',
    ],
  },
  {
    id: 'progressive-multifocal',
    name: 'Progressive Multifocal',
    shortName: 'Progressive',
    badge: 'ALL-DISTANCE',
    indexLabel: '1.59 Digital Freeform',
    tagline: 'Seamless no-line focus for distance, computer, and reading.',
    lensTypeCode: 'progressive',
    coatingCodes: ['anti-reflective', 'scratch-resistant', 'uv400'],
    fallbackAddonCad: 149,
    previewKey: 'progressive',
    previewChipColor: '#d97706',
    supportsZeroPower: false,
    features: [
      'Smooth Far, Mid & Reading Transitions',
      'Zero Visible Bifocal Lines',
      'Wide Distortion-Free Reading Corridor',
      'Anti-Reflective, Scratch & UV400',
    ],
  },
];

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
