/**
 * Complete 72-Product Real-ID EYEFINITY Eyewear Catalog
 * Exact sequence, Product IDs (product_code), Model Numbers (model_no), Names, Colors & Shapes:
 *  - Kids' Eyeglasses (kids-eyeglasses):          24 products (#1–#24) — 18 real downloaded studio photos linked
 *  - Men's / Unisex Eyeglasses (mens-eyeglasses): 34 products (#25–#58)
 *  - Women's Eyeglasses (womens-eyeglasses):      10 products (#59–#68)
 *  - Special & Polarized (luxury-eyeglasses):      4 products (#69–#72)
 */

export const EYEGLASSES_CATEGORIES = [
  {
    name: "Men's Eyeglasses",
    slug: 'mens-eyeglasses',
    description: 'Lenskart Air Classics, Air Comfort, Air Flex, and Studio frames engineered for everyday clarity.',
    badge_text: '34 STYLES',
    starting_price_cad: 39,
    image_url: '/assets/images/collection-mens.jpg',
    sort_order: 1,
  },
  {
    name: "Women's Eyeglasses",
    slug: 'womens-eyeglasses',
    description: 'Air POP, Air Comfort, and Studio Nuun frames in sculpted Cat-Eye, Oval, Round, and Geometric profiles.',
    badge_text: '10 STYLES',
    starting_price_cad: 59,
    image_url: '/assets/images/collection-womens.jpg',
    sort_order: 2,
  },
  {
    name: "Kids' Eyeglasses",
    slug: 'kids-eyeglasses',
    description: 'Hooper E-Lock, Flex, Comfort, Ultem, Skool & Twyst impact-resistant frames built for active kids.',
    badge_text: '24 STYLES',
    starting_price_cad: 29,
    image_url: '/assets/images/collection-kids.jpg',
    sort_order: 3,
  },
  {
    name: 'Special & Polarized',
    slug: 'luxury-eyeglasses',
    description: 'Special edition polarized sunglasses and Dark Knight, Studio, Trends & Parim UV400 editions.',
    badge_text: 'SPECIAL EDIT',
    starting_price_cad: 42,
    image_url: '/assets/images/collection-luxury.jpg',
    sort_order: 4,
  },
];

const DOWNLOADED_PRODUCT_IMAGES = {
  '149844': '/assets/products/149844.jpg',
  '149876': '/assets/products/149876.jpg',
  '149878': '/assets/products/149878.jpg',
  '149971': '/assets/products/149971.jpg',
  '149974': '/assets/products/149974.jpg',
  '149977': '/assets/products/149977.jpg',
  '150028': '/assets/products/150028.jpg',
  '150562': '/assets/products/150562.webp',
  '150573': '/assets/products/150573.webp',
  '150581': '/assets/products/150581.webp',
  '151705': '/assets/products/151705.webp',
  '200981': '/assets/products/200981.jpg',
  '201543': '/assets/products/201543.webp',
  '206047': '/assets/products/206047.webp',
  '209756': '/assets/products/209756.webp',
  '210083': '/assets/products/210083.webp',
  '210481': '/assets/products/210481.jpg',
  '217644': '/assets/products/217644.webp',
  '217660': '/assets/products/217660.webp',
  '219737': '/assets/products/219737.jpg',
  '219810': '/assets/products/219810.webp',
  '220032': '/assets/products/220032.jpg',
  '220154': '/assets/products/220154.jpg',
  '220156': '/assets/products/220156.jpg',
  '220161': '/assets/products/220161.jpg',
  '220166': '/assets/products/220166.jpg',
  '227099': '/assets/products/227099.jpg',
  '229626': '/assets/products/229626.jpg',
  '235241': '/assets/products/235241.webp',
  '236636': '/assets/products/236636.jpeg',
  '237161': '/assets/products/237161.jpg',
  '239044': '/assets/products/239044.webp',
  '239131': '/assets/products/239131.jpg',
  '239135': '/assets/products/239135.webp',
  '239146': '/assets/products/239146.webp',
  '239153': '/assets/products/239153.jpg',
  '239156': '/assets/products/239156.jpg',
  '239808': '/assets/products/239808.jpg',
  '240423': '/assets/products/240423.jpg',
  '242174': '/assets/products/242174.webp',
  '242293': '/assets/products/242293.webp',
  '242822': '/assets/products/242822.webp',
  '242824': '/assets/products/242824.jpg',
  '242826': '/assets/products/242826.webp',
  '243159': '/assets/products/243159.webp',
  '243165': '/assets/products/243165.jpg',
  '243170': '/assets/products/243170.webp',
  '247205': '/assets/products/247205.webp',
  '248115': '/assets/products/248115.jpg',
  '248122': '/assets/products/248122.jpg',
  '256494': '/assets/products/256494.jpg',
  '256496': '/assets/products/256496.jpg',
  '256508': '/assets/products/256508.webp',
  '256681': '/assets/products/256681.jpg',
  '256867': '/assets/products/256867.jpg',
  '257101': '/assets/products/257101.jpg',
  '257300': '/assets/products/257300.jpg',
  '280638': '/assets/products/280638.jpg',
  '302193': '/assets/products/302193.jpg',
  '302194': '/assets/products/302194.jpg',
  '302198': '/assets/products/302198.jpg',
  '302202': '/assets/products/302202.jpg',
  '302207': '/assets/products/302207.webp',
  '303587': '/assets/products/303587.jpg',
};

const STYLE_TO_IMAGE = {
  rectangle: '/assets/tryon/front-rectangle.jpg',
  square: '/assets/tryon/front-square.jpg',
  round: '/assets/tryon/front-round.jpg',
  oval: '/assets/tryon/front-oval.jpg',
  'cat-eye': '/assets/tryon/front-cateye.jpg',
  geometric: '/assets/tryon/front-geometric.jpg',
  browline: '/assets/tryon/front-browline.jpg',
  aviator: '/assets/tryon/front-aviator.jpg',
  wayfarer: '/assets/tryon/front-wayfarer.jpg',
  rimless: '/assets/tryon/front-rimless.jpg',
  kids: '/assets/tryon/front-kids.jpg',
  'sun-square': '/assets/tryon/front-sun-square.jpg',
  'sun-round': '/assets/tryon/front-sun-round.jpg',
  'sun-cateye': '/assets/tryon/front-sun-cateye.jpg',
};

const SHAPE_INFO = {
  Rectangle: { slug: 'rectangle', styleKey: 'rectangle' },
  Round: { slug: 'round', styleKey: 'round' },
  Square: { slug: 'square', styleKey: 'square' },
  Oval: { slug: 'oval', styleKey: 'oval' },
  'Cat Eye': { slug: 'cat-eye', styleKey: 'cat-eye' },
  Geometric: { slug: 'square', styleKey: 'geometric' },
  Aviator: { slug: 'oval', styleKey: 'aviator' },
  'Full Rim': { slug: 'rectangle', styleKey: 'rectangle' },
};

const COLOR_HEX = {
  Blue: '#1D4ED8',
  Navy: '#1B2A4A',
  'Light Blue': '#5B9BD5',
  Black: '#191C1F',
  'Black-Gold': '#2A251D',
  Pink: '#D95384',
  'Grey-Pink': '#B87B93',
  Red: '#C82829',
  Grey: '#6B7280',
  'Dark Grey': '#374151',
  Silver: '#94A3B8',
  Transparent: '#CBD5E1',
  Lavender: '#9F8FEF',
  Purple: '#7C3AED',
  White: '#E2E8F0',
  Tortoise: '#6B3F1D',
  'Brown Gradient': '#5C3A21',
};

const INR_TO_CAD = {
  500: 29,
  600: 32,
  800: 39,
  899: 42,
  1200: 59,
  1500: 69,
  1600: 75,
  2000: 89,
};

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildVariants(primaryColorName) {
  const mainHex = COLOR_HEX[primaryColorName] || '#191C1F';
  const alternates = [
    { color_name: 'Matte Black', color_hex: '#191C1F', sku_suffix: 'BLK' },
    { color_name: 'Midnight Navy', color_hex: '#1B2A4A', sku_suffix: 'NVY' },
    { color_name: 'Warm Tortoise', color_hex: '#6B3F1D', sku_suffix: 'TOR' },
  ].filter((a) => a.color_hex.toLowerCase() !== mainHex.toLowerCase());

  return [
    {
      color_name: primaryColorName,
      color_hex: mainHex,
      sku_suffix: primaryColorName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X'),
      is_default: 1,
    },
    { ...alternates[0], is_default: 0 },
    { ...alternates[1], is_default: 0 },
  ];
}

function makeItem({
  seq,
  productId,
  name,
  modelNo,
  priceInr,
  color,
  shapeLabel,
  category,
  isSpecialSun = false,
  featured = 0,
  badge,
}) {
  const idStr = String(productId);
  const shapeMeta = SHAPE_INFO[shapeLabel] || SHAPE_INFO.Rectangle;
  const styleKey = isSpecialSun
    ? shapeLabel === 'Aviator'
      ? 'aviator'
      : 'sun-square'
    : shapeMeta.styleKey;

  const primaryImage =
    DOWNLOADED_PRODUCT_IMAGES[idStr] || STYLE_TO_IMAGE[styleKey] || STYLE_TO_IMAGE.rectangle;

  const isKids = category === 'kids-eyeglasses';
  const lens = isKids ? 46 : shapeLabel === 'Round' ? 49 : 53;
  const bridge = isKids ? 15 : 17;
  const temple = isKids ? 130 : 142;
  const frameWidth = isKids ? 124 : shapeLabel === 'Round' ? 134 : 138;
  const fit = isKids ? 'Kids Narrow' : 'Medium';
  const material = isKids
    ? 'Flexible TR90 Unbreakable'
    : isSpecialSun
    ? 'Polarized UV400 Composite'
    : name.includes('Studio') || name.includes('STUDIO')
    ? 'Premium Acetate & Alloy'
    : 'Ultralight TR90 / Air';

  const priceCad = INR_TO_CAD[priceInr] || Math.max(29, Math.round((priceInr / 20) * 1));
  const colorHex = COLOR_HEX[color] || '#191C1F';

  return {
    product_code: idStr,
    model_no: modelNo,
    sku: `LK-${idStr}`,
    name,
    slug: `${slugify(name)}-${idStr}`,
    category,
    shape: shapeMeta.slug,
    // Keep product_type='eyeglasses' so all 72 items appear cleanly across /eyeglasses & /shop while Special items still use polarized sun try-on
    product_type: 'eyeglasses',
    subtitle: `${color} • ${shapeLabel} • ${modelNo}`,
    description: `${name} (${modelNo} • Product ID ${idStr}) in ${color} ${shapeLabel.toLowerCase()} silhouette. Crafted in ${material.toLowerCase()} for everyday comfort${
      isSpecialSun ? ' with polarized UV400 glare protection' : ' and prescription lens compatibility'
    }. Reference list price: ₹${priceInr.toLocaleString('en-IN')}.`,
    material,
    price_cad: priceCad,
    badge:
      badge ||
      (isSpecialSun
        ? 'POLARIZED'
        : isKids
        ? 'KIDS FLEX'
        : priceInr >= 2000
        ? 'STUDIO EDITION'
        : 'BESTSELLER'),
    lens_width_mm: lens,
    bridge_width_mm: bridge,
    temple_length_mm: temple,
    frame_width_mm: frameWidth,
    measurement_code: `${lens} □ ${bridge} - ${temple}`,
    fit_category: fit,
    is_featured: featured,
    tryon_supported: 1,
    tryon_style_key: styleKey,
    tryon_color_hex: colorHex,
    sort_order: seq,
    images: [primaryImage],
    variants: buildVariants(color),
  };
}

// 1. Kids Glasses — 24 products (#1–#24)
const KIDS_RAW = [
  [1, '200981', 'Hooper E-Lock', 'HP E14909S', 800, 'Blue', 'Round', 1, 'BESTSELLER'],
  [2, '229626', 'Hooper Flex', 'HP E10003M', 800, 'Blue', 'Round', 1, 'KIDS FLEX'],
  [3, '140308', 'Hooper Junior', 'VC E13290', 500, 'Black', 'Rectangle', 0, 'VALUE PICK'],
  [4, '220032', 'Hooper Creatr', 'HP E17311M', 800, 'Pink', 'Rectangle', 0, 'KIDS FLEX'],
  [5, '149977', 'Hooper Comfort', 'HP E10090', 800, 'Red', 'Cat Eye', 1, 'BESTSELLER'],
  [6, '219810', 'Hooper Ultem', 'HP E17242L', 800, 'Grey', 'Square', 0, 'ULTEM FLEX'],
  [7, '150028', 'Hooper TR Essentials', 'HP E10016', 800, 'Black', 'Rectangle', 0, 'ESSENTIAL'],
  [8, '149971', 'Hooper Comfort Blue', 'HP E10088', 800, 'Blue', 'Rectangle', 0, 'KIDS FLEX'],
  [9, '149974', 'Hooper Comfort', 'HP E10089L', 800, 'Blue', 'Rectangle', 0, 'KIDS FLEX'],
  [10, '220161', 'Hooper Comfort', 'HP E17322/L', 800, 'Transparent', 'Round', 0, 'CRYSTAL'],
  [11, '149878', 'Hooper Flex', 'HP E10084', 800, 'Blue', 'Cat Eye', 0, 'KIDS FLEX'],
  [12, '149844', 'Hooper Flex', 'HP E10003L', 800, 'Blue', 'Round', 0, 'KIDS FLEX'],
  [13, '220156', 'Hooper Comfort', 'HP E17321/L', 800, 'Transparent', 'Cat Eye', 0, 'CRYSTAL'],
  [14, '219737', 'Hooper Flex', 'HP E15084M', 800, 'Blue', 'Rectangle', 0, 'KIDS FLEX'],
  [15, '210083', 'Hooper Flex', 'HP E10003M', 800, 'Black', 'Round', 0, 'BESTSELLER'],
  [16, '242822', 'Hooper Skool', 'HP E10014L', 800, 'Blue', 'Rectangle', 1, 'SKOOL EDIT'],
  [17, '240423', 'Hooper Hello Kitty', 'HP E10003M', 1500, 'Lavender', 'Round', 1, 'LIMITED'],
  [18, '242824', 'Hooper Skool', 'HP E10016L', 800, 'Pink', 'Rectangle', 0, 'SKOOL EDIT'],
  [19, '242826', 'Hooper Skool', 'HP E10016L', 800, 'Purple', 'Rectangle', 0, 'SKOOL EDIT'],
  [20, '220166', 'Hooper Comfort', 'HP E17323/M', 800, 'Blue', 'Rectangle', 1, 'UNBREAKABLE'],
  [21, '210481', 'Hooper Comfort', 'HP E15012M', 800, 'White', 'Round', 0, 'KIDS FLEX'],
  [22, '149876', 'Hooper Flex', 'HP E10082L', 800, 'Black', 'Rectangle', 0, 'KIDS FLEX'],
  [23, '220154', 'Hooper Comfort', 'HP E17320/M', 600, 'Grey', 'Rectangle', 0, 'VALUE PICK'],
  [24, '227099', 'Hooper Twyst', 'HP E17748', 800, 'Black', 'Rectangle', 0, 'TWYST FLEX'],
];

// 2. Men's / Unisex Glasses — 34 products (#25–#58)
const MENS_RAW = [
  [25, '19473', 'Lenskart P2003', 'LKP2003', 800, 'Navy', 'Rectangle', 0, 'BESTSELLER'],
  [26, '19472', 'Lenskart 8004', 'LK8004', 800, 'Navy', 'Rectangle', 0, 'ESSENTIAL'],
  [27, '43382', 'Bloom 8145', '8145', 800, 'Grey', 'Full Rim', 0, 'CLASSIC'],
  [28, '206047', 'Lenskart Air Classics', 'LA E15308', 1200, 'Blue', 'Square', 1, 'AIR CLASSICS'],
  [29, '256496', 'Lenskart Air POP', 'LA E15308', 1200, 'Blue', 'Square', 0, 'AIR POP'],
  [30, '26983', 'Lenskart I Factor', 'LK8009', 800, 'Tortoise', 'Rectangle', 0, 'TORTOISE'],
  [31, '19452', 'Lenskart 9027', 'LK9027', 800, 'Pink', 'Rectangle', 0, 'ESSENTIAL'],
  [32, '237161', 'Lenskart Air Flex', 'LA E14736-M', 800, 'Black', 'Rectangle', 0, 'AIR FLEX'],
  [33, '239131', 'Lenskart Air Comfort', 'LA E18804', 1200, 'Black', 'Square', 1, 'AIR COMFORT'],
  [34, '239146', 'Lenskart Air Comfort', 'LA E18810', 1200, 'Black', 'Round', 0, 'AIR COMFORT'],
  [35, '150573', 'Lenskart Air Classics', 'LA E14360', 1200, 'Grey', 'Round', 0, 'AIR CLASSICS'],
  [36, '243170', 'Lenskart Air Comfort', 'LA E14363-N', 1200, 'Black', 'Rectangle', 0, 'AIR COMFORT'],
  [37, '150581', 'Lenskart Air Classics', 'LA E14362', 1200, 'Grey', 'Rectangle', 0, 'AIR CLASSICS'],
  [38, '151705', 'Lenskart Air POP', 'LA E14573', 1200, 'Grey', 'Round', 0, 'AIR POP'],
  [39, '236636', 'Lenskart Air Flex', 'LA E18557', 800, 'Grey', 'Round', 0, 'AIR FLEX'],
  [40, '239153', 'Lenskart Air Comfort', 'LA E18812', 1200, 'Grey', 'Square', 0, 'AIR COMFORT'],
  [41, '256867', 'Lenskart Air Comfort', 'LA E17915', 1200, 'Blue', 'Square', 0, 'AIR COMFORT'],
  [42, '248115', 'Lenskart Air Comfort', 'LA E19878', 1200, 'Black', 'Rectangle', 0, 'AIR COMFORT'],
  [43, '303587', 'Lenskart Air Pro-Fit', 'LA E20588', 2000, 'Black', 'Square', 1, 'PRO-FIT'],
  [44, '302207', 'Lenskart Air Flex', 'LA E19964', 1200, 'Black', 'Square', 0, 'AIR FLEX'],
  [45, '150562', 'Lenskart Air Comfort', 'LA E12489', 1200, 'Black', 'Rectangle', 0, 'AIR COMFORT'],
  [46, '209756', 'Lenskart Air Comfort', 'LA E15846', 1200, 'Black', 'Rectangle', 0, 'AIR COMFORT'],
  [47, '239135', 'Lenskart Air Comfort', 'LA E18805', 1200, 'Grey', 'Square', 0, 'AIR COMFORT'],
  [48, '242293', 'Lenskart Air Comfort', 'LA E19212', 1200, 'Black', 'Square', 0, 'AIR COMFORT'],
  [49, '256508', 'Lenskart Air Comfort', 'LA E12489', 1200, 'Grey', 'Rectangle', 0, 'AIR COMFORT'],
  [50, '256494', 'Lenskart Air Comfort', 'LA E15844', 1200, 'Grey', 'Round', 0, 'AIR COMFORT'],
  [51, '239044', 'Lenskart Air Comfort', 'LA E18778', 1200, 'Black', 'Square', 0, 'AIR COMFORT'],
  [52, '256681', 'Lenskart Air Comfort', 'LA E18783', 1200, 'Black', 'Square', 0, 'AIR COMFORT'],
  [53, '302193', 'Lenskart Air Comfort', 'LA E19957', 1200, 'Grey', 'Square', 0, 'AIR COMFORT'],
  [54, '302202', 'Lenskart Air Comfort', 'LA E19961', 1200, 'Dark Grey', 'Square', 0, 'AIR COMFORT'],
  [55, '248122', 'Lenskart Air Comfort', 'LA E19881', 1200, 'Light Blue', 'Rectangle', 0, 'AIR COMFORT'],
  [56, '302194', 'Lenskart Air Comfort', 'LA E19957', 1200, 'Dark Grey', 'Square', 0, 'AIR COMFORT'],
  [57, '280638', 'Lenskart Studio', 'LK E20256', 2000, 'Black-Gold', 'Rectangle', 1, 'STUDIO EDITION'],
  [58, '217660', 'Lenskart Air POP', 'LA E17022', 1200, 'Silver', 'Rectangle', 0, 'AIR POP'],
];

// 3. Women's Glasses — 10 products (#59–#68)
const WOMENS_RAW = [
  [59, '243159', 'Lenskart Air POP', 'LA E17014', 1200, 'Pink', 'Rectangle', 1, 'AIR POP'],
  [60, '243165', 'Lenskart Air Comfort', 'LA E14360', 1200, 'Grey-Pink', 'Round', 0, 'AIR COMFORT'],
  [61, '257300', 'Lenskart Air Comfort', 'LA E20235', 1200, 'Pink', 'Cat Eye', 1, 'CAT-EYE'],
  [62, '201543', 'Lenskart Air Flex', 'LA E11484', 1200, 'Grey', 'Cat Eye', 0, 'AIR FLEX'],
  [63, '239156', 'Lenskart Air Comfort', 'LA E18813', 1200, 'Pink', 'Oval', 0, 'AIR COMFORT'],
  [64, '235241', 'Lenskart Air POP', 'LA E18170', 1200, 'Pink', 'Square', 0, 'AIR POP'],
  [65, '239808', 'Lenskart STUDIO Nuun', 'LK E18888', 2000, 'Silver', 'Rectangle', 1, 'STUDIO NUUN'],
  [66, '257101', 'Lenskart Air POP', 'LA E20196', 1200, 'Grey', 'Square', 0, 'AIR POP'],
  [67, '302198', 'Lenskart Air Comfort', 'LA E19959', 1200, 'Grey', 'Geometric', 0, 'GEOMETRIC'],
  [68, '217644', 'Lenskart Air POP', 'LA E17014', 1200, 'Silver', 'Rectangle', 0, 'AIR POP'],
];

// 4. Special Glasses / Polarized Sunglasses — 4 products (#69–#72)
const SPECIAL_RAW = [
  [69, '242174', 'Lenskart X Dark Knight Polarized', 'LK S17253', 2000, 'Brown Gradient', 'Square', 1, 'DARK KNIGHT'],
  [70, '247205', 'Lenskart STUDIO Polarized', 'LK S19796', 2000, 'Grey', 'Geometric', 1, 'STUDIO POLARIZED'],
  [71, '73021', 'Trends Polarized', '6752', 1600, 'Black', 'Aviator', 0, 'POLARIZED'],
  [72, '83783', 'Parim Polarized', '3109', 899, 'Black', 'Rectangle', 0, 'POLARIZED'],
];

export const KIDS_EYEGLASSES = KIDS_RAW.map(
  ([seq, productId, name, modelNo, priceInr, color, shapeLabel, featured, badge]) =>
    makeItem({
      seq,
      productId,
      name,
      modelNo,
      priceInr,
      color,
      shapeLabel,
      category: 'kids-eyeglasses',
      featured,
      badge,
    })
);

export const MENS_EYEGLASSES = MENS_RAW.map(
  ([seq, productId, name, modelNo, priceInr, color, shapeLabel, featured, badge]) =>
    makeItem({
      seq,
      productId,
      name,
      modelNo,
      priceInr,
      color,
      shapeLabel,
      category: 'mens-eyeglasses',
      featured,
      badge,
    })
);

export const WOMENS_EYEGLASSES = WOMENS_RAW.map(
  ([seq, productId, name, modelNo, priceInr, color, shapeLabel, featured, badge]) =>
    makeItem({
      seq,
      productId,
      name,
      modelNo,
      priceInr,
      color,
      shapeLabel,
      category: 'womens-eyeglasses',
      featured,
      badge,
    })
);

export const LUXURY_EYEGLASSES = SPECIAL_RAW.map(
  ([seq, productId, name, modelNo, priceInr, color, shapeLabel, featured, badge]) =>
    makeItem({
      seq,
      productId,
      name,
      modelNo,
      priceInr,
      color,
      shapeLabel,
      category: 'luxury-eyeglasses',
      isSpecialSun: true,
      featured,
      badge,
    })
);

export const ALL_EYEGLASSES_PRODUCTS = [
  ...KIDS_EYEGLASSES,
  ...MENS_EYEGLASSES,
  ...WOMENS_EYEGLASSES,
  ...LUXURY_EYEGLASSES,
];
