/**
 * EYEFINITY Official 60-Product Combined Eyewear Catalog
 * Mapped 1-to-1 with real Product IDs, studio imagery (/assets/products/<id>.*),
 * official CAD pricing tiers (Standard C$ 139, Premium C$ 215, Luxury C$ 269–369, Kids C$ 129),
 * 5 standard finishes per frame, and frame size categories (Small / Medium / Large).
 * Unisex (Men/Women) products carry gender_group = 'unisex' so they appear in BOTH Men's and Women's collections.
 */

export const EYEGLASSES_CATEGORIES = [
  {
    name: "Men's Eyeglasses",
    slug: 'mens-eyeglasses',
    description:
      'Architectural frames across Standard (C$ 139), Premium (C$ 215), and Luxury (C$ 269–369) editions.',
    badge_text: 'STANDARD • PREMIUM • LUXURY',
    starting_price_cad: 139,
    image_url: '/assets/images/collection-mens.jpg',
    sort_order: 1,
  },
  {
    name: "Women's Eyeglasses",
    slug: 'womens-eyeglasses',
    description:
      'Tailored silhouettes across Standard (C$ 139), Premium (C$ 215), and Luxury (C$ 269–369) collections.',
    badge_text: 'STANDARD • PREMIUM • LUXURY',
    starting_price_cad: 139,
    image_url: '/assets/images/collection-womens.jpg',
    sort_order: 2,
  },
  {
    name: "Kids' Eyeglasses",
    slug: 'kids-eyeglasses',
    description:
      'Impact-resistant, flexible optical frames sized for ages 5–12 at C$ 129 CAD all-inclusive.',
    badge_text: 'ALL KIDS C$ 129',
    starting_price_cad: 129,
    image_url: '/assets/images/collection-kids.jpg',
    sort_order: 3,
  },
  {
    name: 'Luxury Collection',
    slug: 'luxury-eyeglasses',
    description:
      'Flagship Fossil, John Jacobs, and Le Petit Lunetier luxury optical editions (C$ 269–369 CAD).',
    badge_text: 'LUXURY TIER',
    starting_price_cad: 269,
    image_url: '/assets/images/collection-luxury.jpg',
    sort_order: 4,
  },
];

export const PDF_LENS_OPTIONS = [
  // A. With Power (Single Vision Prescription)
  {
    code: 'sv-anti-glare-premium',
    name: 'Anti Glare Premium',
    slug: 'anti-glare-premium',
    category_number: 'A1',
    category_group: 'single_vision',
    short_description: 'Included single-vision prescription lenses with crisp anti-glare clarity.',
    detailed_description: 'Complimentary single-vision prescription lenses engineered with anti-reflective glare reduction, scratch resistance, and UV400 protection.',
    starting_price_cad: 0,
    requires_prescription: 1,
    features: ['Single Vision Prescription Included', 'Anti-Glare Multi-Coating', 'Scratch-Resistant & UV400'],
    sort_order: 1,
  },
  {
    code: 'sv-normal-blue-screen',
    name: 'Normal Blue Screen',
    slug: 'normal-blue-screen',
    category_number: 'A2',
    category_group: 'single_vision',
    short_description: 'Included blue-screen filtering lenses for everyday digital comfort.',
    detailed_description: 'Complimentary single-vision digital protection lenses designed to ease eye strain during laptop, phone, and office screen time.',
    starting_price_cad: 0,
    requires_prescription: 1,
    features: ['Blue Screen Digital Filter', 'Anti-Glare & UV400 Included', 'Everyday Screen Comfort'],
    sort_order: 2,
  },
  {
    code: 'sv-owndays-japan-blu-plus',
    name: 'Owndays Japan Blu+',
    slug: 'owndays-japan-blu-plus',
    category_number: 'A3',
    category_group: 'single_vision',
    short_description: 'Japanese optical blue-light shield with superior clarity and smudge resistance.',
    detailed_description: 'Precision Japanese Owndays Blu+ single-vision lenses filtering high-energy blue light while preserving true colour balance.',
    starting_price_cad: 25,
    requires_prescription: 1,
    features: ['Owndays Japan Optical Engineering', 'High-Efficiency Blu+ Digital Cut', 'Hydrophobic Anti-Smudge Layer'],
    sort_order: 3,
  },
  {
    code: 'sv-owndays-japan-blu-plus-thin',
    name: 'Owndays Japan Blu+ Thin',
    slug: 'owndays-japan-blu-plus-thin',
    category_number: 'A4',
    category_group: 'single_vision',
    short_description: 'Thinner, lighter Japanese high-index profile with Blu+ digital protection.',
    detailed_description: 'Slim-edge Japanese high-index Blu+ lenses crafted for lighter weight and cleaner frame aesthetics on moderate to higher powers.',
    starting_price_cad: 45,
    requires_prescription: 1,
    features: ['Slim-Edge High-Index Profile', 'Owndays Japan Blu+ Blue Shield', 'Featherlight All-Day Balance'],
    sort_order: 4,
  },
  {
    code: 'sv-owndays-japan-blu-plus-ishield-thin',
    name: 'Owndays Japan Blu+ iShield Thin',
    slug: 'owndays-japan-blu-plus-ishield-thin',
    category_number: 'A5',
    category_group: 'single_vision',
    short_description: 'Ultra-thin iShield optical coating with advanced glare, scratch, and blue-light defense.',
    detailed_description: 'Flagship thin-profile Japanese Blu+ lenses upgraded with multi-layer iShield optical armor for maximum scratch and smudge resistance.',
    starting_price_cad: 75,
    requires_prescription: 1,
    features: ['Ultra-Thin High-Index Profile', 'iShield Multi-Layer Optical Armor', 'Japanese Blu+ Digital Protection'],
    sort_order: 5,
  },
  {
    code: 'sv-owndays-ishield-honeycomb',
    name: 'Owndays iShield HoneyComb',
    slug: 'owndays-ishield-honeycomb',
    category_number: 'A6',
    category_group: 'single_vision',
    short_description: 'Hexagonal HoneyComb anti-glare lattice engineered for night driving and crisp contrast.',
    detailed_description: 'Premium Owndays iShield HoneyComb lenses feature a micro-hexagonal anti-glare matrix that diffuses harsh headlight halos and screen glare.',
    starting_price_cad: 80,
    requires_prescription: 1,
    features: ['Micro-HoneyComb Anti-Glare Matrix', 'Enhanced Night-Driving Contrast', 'Ultra-Durable iShield Hard Coat'],
    sort_order: 6,
  },
  // B. Zero Power (Non-Prescription)
  {
    code: 'zp-blue-screen-blu-photochromatic',
    name: 'Blue Screen Lenses — Blu Photochromatic',
    slug: 'blue-screen-blu-photochromatic',
    category_number: 'B1',
    category_group: 'zero_power',
    short_description: 'Non-prescription blue-screen filter that automatically darkens in outdoor sunlight.',
    detailed_description: 'Zero-power Blu Photochromatic lenses protect against indoor screen glare and transition into UV400 tinted protection outdoors.',
    starting_price_cad: 25,
    requires_prescription: 0,
    features: ['Zero Power (No Rx Needed)', 'Indoor-to-Outdoor Light-Adaptive Tint', 'Blue Screen & 100% UV400 Shield'],
    sort_order: 7,
  },
  {
    code: 'zp-blue-screen-anti-fog',
    name: 'Blue Screen Lenses — Anti Fog',
    slug: 'blue-screen-anti-fog',
    category_number: 'B2',
    category_group: 'zero_power',
    short_description: 'Non-prescription blue-screen lenses treated with fog-resistant clarity.',
    detailed_description: 'Zero-power Blue Screen Anti-Fog lenses keep your view crystal clear through temperature shifts, cold Canadian winters, and active wear.',
    starting_price_cad: 25,
    requires_prescription: 0,
    features: ['Zero Power (No Rx Needed)', 'Anti-Fog Surface Treatment', 'Blue Screen Glare Reduction'],
    sort_order: 8,
  },
  {
    code: 'zp-all-tinted-colors',
    name: 'All Tinted Colors',
    slug: 'all-tinted-colors',
    category_number: 'B3',
    category_group: 'zero_power',
    short_description: 'Custom fashion or sun-ready tinted non-prescription lenses in your preferred shade.',
    detailed_description: 'Zero-power custom tinted lenses with full UV400 protection available across classic smoke, amber, green, and fashion gradient shades.',
    starting_price_cad: 15,
    requires_prescription: 0,
    features: ['Zero Power (No Rx Needed)', 'Choice of Custom Tint Shades', '100% UV400 Sun Protection'],
    sort_order: 9,
  },
  // D. Progressive or Bifocals
  {
    code: 'pb-regular-bifocal',
    name: 'Regular Bifocal',
    slug: 'regular-bifocal',
    category_number: 'D1',
    category_group: 'progressive_bifocal',
    short_description: 'Classic dual-focus bifocal lens for clear distance and near reading.',
    detailed_description: 'Reliable two-zone bifocal prescription lens separating crisp far-distance viewing and close-up reading comfort.',
    starting_price_cad: 15,
    requires_prescription: 1,
    features: ['Distance + Near Reading Zones', 'Anti-Glare & UV400 Included', 'Reading (+) Addition Supported'],
    sort_order: 10,
  },
  {
    code: 'pb-circular-bifocal-kt',
    name: 'Circular Bifocal KT',
    slug: 'circular-bifocal-kt',
    category_number: 'D2',
    category_group: 'progressive_bifocal',
    short_description: 'Kryptok circular-segment bifocal with softer visual transition.',
    detailed_description: 'Circular Bifocal KT prescription lenses feature a round near-vision segment designed for discreet appearance and comfortable reading.',
    starting_price_cad: 40,
    requires_prescription: 1,
    features: ['Discreet Circular KT Reading Segment', 'Smooth Distance & Close Focus', 'Anti-Glare & Scratch Protection'],
    sort_order: 11,
  },
  {
    code: 'pb-anti-glare-normal-view-progressive',
    name: 'Anti Glare Normal View Progressive',
    slug: 'anti-glare-normal-view-progressive',
    category_number: 'D3',
    category_group: 'progressive_bifocal',
    short_description: 'No-line all-distance progressive lens with anti-glare coating.',
    detailed_description: 'Seamless no-line multifocal progressive lenses for far, intermediate, and near focus with crisp anti-reflective glare control.',
    starting_price_cad: 25,
    requires_prescription: 1,
    features: ['Seamless No-Line Multifocal', 'Far, Computer & Reading Zones', 'Anti-Glare & UV400 Protection'],
    sort_order: 12,
  },
  {
    code: 'pb-blue-normal-view-progressive',
    name: 'Blue Normal View Progressive',
    slug: 'blue-normal-view-progressive',
    category_number: 'D4',
    category_group: 'progressive_bifocal',
    short_description: 'All-distance no-line progressive lens upgraded with digital blue-light protection.',
    detailed_description: 'No-line progressive multifocal lenses engineered with integrated blue-screen protection for comfortable computer and office focus.',
    starting_price_cad: 70,
    requires_prescription: 1,
    features: ['No-Line All-Distance Progressive', 'Integrated Blue-Screen Digital Filter', 'Anti-Glare & Smudge Resistant'],
    sort_order: 13,
  },
  {
    code: 'pb-photochromatic-blue-progressive',
    name: 'Photochromatic (with Blue Normal View Progressive)',
    slug: 'photochromatic-blue-normal-view-progressive',
    category_number: 'D5',
    category_group: 'progressive_bifocal',
    short_description: 'Light-adaptive indoor/outdoor progressive with blue-screen protection.',
    detailed_description: 'All-distance no-line progressive lenses combining indoor blue-light protection with outdoor photochromic sun darkening.',
    starting_price_cad: 45,
    requires_prescription: 1,
    features: ['Auto-Darkening Photochromic UV Tint', 'Blue Normal View Progressive Optics', 'Clear Indoors, Sunglass Tint Outdoors'],
    sort_order: 14,
  },
  {
    code: 'pb-blue-wide-view-progressive',
    name: 'Blue Wide View Progressive',
    slug: 'blue-wide-view-progressive',
    category_number: 'D6',
    category_group: 'progressive_bifocal',
    short_description: 'Flagship extra-wide corridor digital progressive with full blue-light defense.',
    detailed_description: 'Our widest distortion-free progressive viewing corridor for rapid adaptation across distance, desktop, and reading zones with blue-light filtering.',
    starting_price_cad: 110,
    requires_prescription: 1,
    features: ['Extra-Wide Viewing Corridor', 'Rapid Natural Adaptation', 'Premium Blue-Light & Anti-Glare Shield'],
    sort_order: 15,
  },
];

export const ALL_EYEGLASSES_PRODUCTS = [
  {
    "sku": "EF-207671",
    "product_code": "207671",
    "model_no": "LA E15417 W C10",
    "name": "EYEFINITY Hustlr Classic — Dark Night",
    "slug": "eyefinity-hustlr-classic-207671",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Dark Night • LA E15417 W C10",
    "description": "Dark Night Full Rim Square Air Essentials La E15417 W C10 (Product ID: 207671). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1B1E26",
    "sort_order": 1,
    "images": [
      "/assets/products/207671.webp"
    ],
    "variants": [
      {
        "color_name": "Dark Night",
        "color_hex": "#1B1E26",
        "sku_suffix": "DKN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-241186",
    "product_code": "241186",
    "model_no": "LA E19034",
    "name": "EYEFINITY Hustlr Z — Sky Blue",
    "slug": "eyefinity-hustlr-z-241186",
    "category": "mens-eyeglasses",
    "gender_group": "unisex",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Unisex (Men & Women) • Standard • Sky Blue • LA E19034",
    "description": "Ice Blue Full Rim Square EYEFINITY Hustlr Z La E19034 (Product ID: 241186). Part of the EYEFINITY Standard Unisex (Men & Women) collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "UNISEX • STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5B8FB9",
    "sort_order": 2,
    "images": [
      "/assets/products/241186.webp"
    ],
    "variants": [
      {
        "color_name": "Sky Blue",
        "color_hex": "#5B8FB9",
        "sku_suffix": "SBL",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-229034",
    "product_code": "229034",
    "model_no": "LA E17853",
    "name": "EYEFINITY Air POP — Slate Grey",
    "slug": "eyefinity-air-pop-229034",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Slate Grey • LA E17853",
    "description": "Grey Full Rim Rectangle EYEFINITY Air Pop La E17853 (Product ID: 229034). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#5E6670",
    "sort_order": 3,
    "images": [
      "/assets/products/229034.webp"
    ],
    "variants": [
      {
        "color_name": "Slate Grey",
        "color_hex": "#5E6670",
        "sku_suffix": "GRY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208504",
    "product_code": "208504",
    "model_no": "VC E15666 C2",
    "name": "Vincent Chase Ace Edit — Matte Black",
    "slug": "vincent-chase-ace-edit-208504",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Matte Black • VC E15666 C2",
    "description": "Black Full Rim Square Vincent Chase Acetate Vc E15666 C2 (Product ID: 208504). Part of the EYEFINITY Standard Men's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 4,
    "images": [
      "/assets/products/208504.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-217261",
    "product_code": "217261",
    "model_no": "LH E16985 W C5",
    "name": "EYEFINITY Hustlr ACE — Matte Black",
    "slug": "eyefinity-hustlr-ace-217261",
    "category": "mens-eyeglasses",
    "gender_group": "unisex",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Unisex (Men & Women) • Standard • Matte Black • LH E16985 W C5",
    "description": "EYEFINITY Hustlr Lh E16985 W C5 (Product ID: 217261). Part of the EYEFINITY Standard Unisex (Men & Women) collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "UNISEX • STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 5,
    "images": [
      "/assets/products/217261.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-134826",
    "product_code": "134826",
    "model_no": "VC E12422 C3",
    "name": "Vincent Chase Metal Edit — Brushed Silver",
    "slug": "vincent-chase-metal-edit-134826",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Brushed Silver • VC E12422 C3",
    "description": "Silver Black Full Rim Square Vincent Chase Sleek Steel Vc E12422 C3 (Product ID: 134826). Part of the EYEFINITY Standard Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#8F9AA6",
    "sort_order": 6,
    "images": [
      "/assets/products/134826.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Silver",
        "color_hex": "#8F9AA6",
        "sku_suffix": "SLV",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-231943",
    "product_code": "231943",
    "model_no": "LA E15417 XW",
    "name": "EYEFINITY Hustlr Classic — Frost Crystal",
    "slug": "eyefinity-hustlr-classic-231943",
    "category": "mens-eyeglasses",
    "gender_group": "unisex",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Unisex (Men & Women) • Standard • Frost Crystal • LA E15417 XW",
    "description": "Frost Full Rim Square EYEFINITY Hustlr Air La E15417 Xw (Product ID: 231943). Part of the EYEFINITY Standard Unisex (Men & Women) collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "UNISEX • STANDARD",
    "default_size": "Large",
    "fit_category": "Large",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 56,
    "bridge_width_mm": 18,
    "temple_length_mm": 146,
    "frame_width_mm": 144,
    "measurement_code": "56 □ 18 - 146",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#B8C4CE",
    "sort_order": 7,
    "images": [
      "/assets/products/231943.webp"
    ],
    "variants": [
      {
        "color_name": "Frost Crystal",
        "color_hex": "#B8C4CE",
        "sku_suffix": "FRS",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-241183",
    "product_code": "241183",
    "model_no": "LA E19034",
    "name": "EYEFINITY Hustlr Z — Forest Pine",
    "slug": "eyefinity-hustlr-z-241183",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Forest Pine • LA E19034",
    "description": "Pine Green Full Rim Square EYEFINITY Hustlr Z La E19034 (Product ID: 241183). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#234A3C",
    "sort_order": 8,
    "images": [
      "/assets/products/241183.webp"
    ],
    "variants": [
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-137974",
    "product_code": "137974",
    "model_no": "LA E13069 C1",
    "name": "EYEFINITY Air POP — Matte Black",
    "slug": "eyefinity-air-pop-137974",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Matte Black • LA E13069 C1",
    "description": "Black Full Rim Square EYEFINITY Air Pop La E13069 C1 (Product ID: 137974). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 9,
    "images": [
      "/assets/products/137974.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-225122",
    "product_code": "225122",
    "model_no": "VC E000273 C1",
    "name": "Vincent Chase Ace Edit — Brushed Gunmetal",
    "slug": "vincent-chase-ace-edit-225122",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Brushed Gunmetal • VC E000273 C1",
    "description": "Grey Transparent Gunmetal Full Rim Geometric Vincent Chase Blend Edit Vc E000273 C1 (Product ID: 225122). Part of the EYEFINITY Standard Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#4B5563",
    "sort_order": 10,
    "images": [
      "/assets/products/225122.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Gunmetal",
        "color_hex": "#4B5563",
        "sku_suffix": "GUN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-134745",
    "product_code": "134745",
    "model_no": "VC E12395 C1",
    "name": "Vincent Chase Metal Edit — Brushed Gold",
    "slug": "vincent-chase-metal-edit-134745",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Brushed Gold • VC E12395 C1",
    "description": "Black Gold Full Rim Rectangle Vincent Chase Sleek Steel Vc E12395 C1 (Product ID: 134745). Part of the EYEFINITY Standard Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#B58E4A",
    "sort_order": 11,
    "images": [
      "/assets/products/134745.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Gold",
        "color_hex": "#B58E4A",
        "sku_suffix": "GLD",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-217650",
    "product_code": "217650",
    "model_no": "LA E17017 C2",
    "name": "EYEFINITY Air POP — Brushed Silver",
    "slug": "eyefinity-air-pop-217650",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Brushed Silver • LA E17017 C2",
    "description": "Silver Grey Transparent Full Rim Square EYEFINITY Air Pop La E17017 C2 (Product ID: 217650). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#8F9AA6",
    "sort_order": 12,
    "images": [
      "/assets/products/217650.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Silver",
        "color_hex": "#8F9AA6",
        "sku_suffix": "SLV",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-217656",
    "product_code": "217656",
    "model_no": "LA E16641 C2",
    "name": "EYEFINITY Air POP — Brushed Silver",
    "slug": "eyefinity-air-pop-217656",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Brushed Silver • LA E16641 C2",
    "description": "Blue Transparent Silver Full Rim Rectangle EYEFINITY Air Pop La E16641 C2 (Product ID: 217656). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#8F9AA6",
    "sort_order": 13,
    "images": [
      "/assets/products/217656.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Silver",
        "color_hex": "#8F9AA6",
        "sku_suffix": "SLV",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-151701",
    "product_code": "151701",
    "model_no": "LA E14572 C2",
    "name": "EYEFINITY Air POP — Sky Blue",
    "slug": "eyefinity-air-pop-151701",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Sky Blue • LA E14572 C2",
    "description": "Sky Blue Gunmetal Black Grey Full Rim Rectangle EYEFINITY Air Air Classic La E14572 C2 (Product ID: 151701). Part of the EYEFINITY Standard Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#5B8FB9",
    "sort_order": 14,
    "images": [
      "/assets/products/151701.webp"
    ],
    "variants": [
      {
        "color_name": "Sky Blue",
        "color_hex": "#5B8FB9",
        "sku_suffix": "SBL",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-151702",
    "product_code": "151702",
    "model_no": "LA E14572",
    "name": "EYEFINITY Air POP — Slate Grey",
    "slug": "eyefinity-air-pop-151702",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Standard • Slate Grey • LA E14572",
    "description": "Grey Black Full Rim Rectangle EYEFINITY Air Classics La E14572 (Product ID: 151702). Part of the EYEFINITY Standard Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#5E6670",
    "sort_order": 15,
    "images": [
      "/assets/products/151702.webp"
    ],
    "variants": [
      {
        "color_name": "Slate Grey",
        "color_hex": "#5E6670",
        "sku_suffix": "GRY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-240023",
    "product_code": "240023",
    "model_no": "JJ E70292",
    "name": "John Jacobs JJ E70292 Havana Tortoise",
    "slug": "john-jacobs-icons-slim-240023",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Havana Tortoise • JJ E70292",
    "description": "Black Brown Horn Full Rim Square John Jacobs Rich Acetate Jj E70292 (Product ID: 240023). Part of the EYEFINITY Premium Men's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#6E4224",
    "sort_order": 16,
    "images": [
      "/assets/products/240023.webp"
    ],
    "variants": [
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-216622",
    "product_code": "216622",
    "model_no": "LA E15319 C5",
    "name": "EYEFINITY Air Switch — Slate Grey",
    "slug": "eyefinity-air-switch-216622",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Slate Grey • LA E15319 C5",
    "description": "Grey Black Full Rim Square EYEFINITY Air Switch La E15319 C5 Clip On (Product ID: 216622). Part of the EYEFINITY Premium Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5E6670",
    "sort_order": 17,
    "images": [
      "/assets/products/216622.webp"
    ],
    "variants": [
      {
        "color_name": "Slate Grey",
        "color_hex": "#5E6670",
        "sku_suffix": "GRY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-232712",
    "product_code": "232712",
    "model_no": "LK E18000",
    "name": "EYEFINITY X Harry Potter — Matte Black",
    "slug": "eyefinity-x-harry-potter-232712",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Matte Black • LK E18000",
    "description": "Black Full Rim Square EYEFINITY Harry Potter Lk E18000 (Product ID: 232712). Part of the EYEFINITY Premium Men's collection, crafted in sculpted bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Sculpted Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 18,
    "images": [
      "/assets/products/232712.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-240016",
    "product_code": "240016",
    "model_no": "JJ E70288",
    "name": "John Jacobs JJ E70288 Chestnut Brown",
    "slug": "john-jacobs-icons-slim-240016",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Chestnut Brown • JJ E70288",
    "description": "Brown Transparent Full Rim Square John Jacobs Rich Acetate Jj E70288 (Product ID: 240016). Part of the EYEFINITY Premium Men's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5C3A24",
    "sort_order": 19,
    "images": [
      "/assets/products/240016.webp"
    ],
    "variants": [
      {
        "color_name": "Chestnut Brown",
        "color_hex": "#5C3A24",
        "sku_suffix": "BRN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-220238",
    "product_code": "220238",
    "model_no": "LA E17334 C1",
    "name": "EYEFINITY Air Switch — Matte Black",
    "slug": "eyefinity-air-switch-220238",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Matte Black • LA E17334 C1",
    "description": "EYEFINITY Air La E17334 C1 (Product ID: 220238). Part of the EYEFINITY Premium Men's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 20,
    "images": [
      "/assets/products/220238.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-238998",
    "product_code": "238998",
    "model_no": "JJ E70232",
    "name": "John Jacobs JJ E70232 Chestnut Brown",
    "slug": "john-jacobs-icons-slim-238998",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Chestnut Brown • JJ E70232",
    "description": "Brown Light Brown Full Rim Square John Jacobs Tr Flex Jj E70232 (Product ID: 238998). Part of the EYEFINITY Premium Men's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5C3A24",
    "sort_order": 21,
    "images": [
      "/assets/products/238998.webp"
    ],
    "variants": [
      {
        "color_name": "Chestnut Brown",
        "color_hex": "#5C3A24",
        "sku_suffix": "BRN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-221600",
    "product_code": "221600",
    "model_no": "LA E14398 C2",
    "name": "EYEFINITY Air Switch — Brushed Gunmetal",
    "slug": "eyefinity-air-switch-221600",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Premium",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Premium • Brushed Gunmetal • LA E14398 C2",
    "description": "Gunmetal Black Full Rim Round EYEFINITY Air Clip On La E14398 C2 (Product ID: 221600). Part of the EYEFINITY Premium Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 50,
    "bridge_width_mm": 19,
    "temple_length_mm": 142,
    "frame_width_mm": 136,
    "measurement_code": "50 □ 19 - 142",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#4B5563",
    "sort_order": 22,
    "images": [
      "/assets/products/221600.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Gunmetal",
        "color_hex": "#4B5563",
        "sku_suffix": "GUN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-135440",
    "product_code": "135440",
    "model_no": "JJ E12610 C3",
    "name": "John Jacobs JJ E12610 C3 Brushed Gunmetal",
    "slug": "john-jacobs-icons-slim-135440",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Luxury",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Luxury • Brushed Gunmetal • JJ E12610 C3",
    "description": "Gunmetal Black Rimless Rectangle John Jacobs Supreme Steel Jj E12610 C3 (Product ID: 135440). Part of the EYEFINITY Luxury Men's collection, crafted in japanese stainless steel for precision prescription lenses and live virtual try-on.",
    "material": "Japanese Stainless Steel",
    "price_cad": 269,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#4B5563",
    "sort_order": 23,
    "images": [
      "/assets/products/135440.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Gunmetal",
        "color_hex": "#4B5563",
        "sku_suffix": "GUN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-134224",
    "product_code": "134224",
    "model_no": "JJ E10232",
    "name": "John Jacobs JJ E10232 Matte Black",
    "slug": "john-jacobs-icons-slim-134224",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Luxury",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Luxury • Matte Black • JJ E10232",
    "description": "Black Full Rim Square John Jacobs Rich Acetate Jj E10232 (Product ID: 134224). Part of the EYEFINITY Luxury Men's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 269,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 24,
    "images": [
      "/assets/products/134224.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-148826",
    "product_code": "148826",
    "model_no": "FOS 7089 900",
    "name": "Fossil FOS 7089 900 Crystal Clear",
    "slug": "fossil-148826",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Luxury",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Luxury • Crystal Clear • FOS 7089 900",
    "description": "Transparent Full Rim Square Fossil Fos 7089 900 (Product ID: 148826). Part of the EYEFINITY Luxury Men's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#C5CFD8",
    "sort_order": 25,
    "images": [
      "/assets/products/148826.webp"
    ],
    "variants": [
      {
        "color_name": "Crystal Clear",
        "color_hex": "#C5CFD8",
        "sku_suffix": "CLR",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-201232",
    "product_code": "201232",
    "model_no": "FOS 7136 63M",
    "name": "Fossil FOS 7136 63M Crystal Clear",
    "slug": "fossil-201232",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Luxury",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Luxury • Crystal Clear • FOS 7136 63M",
    "description": "Transparent Full Rim Rectangle Fossil Vintage Fos 7136 63M (Product ID: 201232). Part of the EYEFINITY Luxury Men's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#C5CFD8",
    "sort_order": 26,
    "images": [
      "/assets/products/201232.webp"
    ],
    "variants": [
      {
        "color_name": "Crystal Clear",
        "color_hex": "#C5CFD8",
        "sku_suffix": "CLR",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Slate Grey",
        "color_hex": "#5B636E",
        "sku_suffix": "GRY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-148833",
    "product_code": "148833",
    "model_no": "FOS 6091 63M",
    "name": "Fossil FOS 6091 63M Slate Grey",
    "slug": "fossil-148833",
    "category": "mens-eyeglasses",
    "gender_group": "men",
    "price_tier": "Luxury",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Men's • Luxury • Slate Grey • FOS 6091 63M",
    "description": "Grey Transparent Full Rim Square Fossil Fos 6091 63M (Product ID: 148833). Part of the EYEFINITY Luxury Men's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5E6670",
    "sort_order": 27,
    "images": [
      "/assets/products/148833.webp"
    ],
    "variants": [
      {
        "color_name": "Slate Grey",
        "color_hex": "#5E6670",
        "sku_suffix": "GRY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-200563",
    "product_code": "200563",
    "model_no": "LA E14835",
    "name": "EYEFINITY Air Flex — Rose Blush",
    "slug": "eyefinity-air-flex-200563",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Rose Blush • LA E14835",
    "description": "Pink Transparent Full Rim Square EYEFINITY Air Classics La E14835 (Product ID: 200563). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#C27E8E",
    "sort_order": 28,
    "images": [
      "/assets/products/200563.webp"
    ],
    "variants": [
      {
        "color_name": "Rose Blush",
        "color_hex": "#C27E8E",
        "sku_suffix": "ROS",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-216523",
    "product_code": "216523",
    "model_no": "LA E15417 XW C30",
    "name": "EYEFINITY Hustlr CLASSICS — Midnight Navy",
    "slug": "eyefinity-hustlr-classics-216523",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Midnight Navy • LA E15417 XW C30",
    "description": "Ocean Blue Full Rim Square EYEFINITY Hustlr La E15417 Xw C30 (Product ID: 216523). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Large",
    "fit_category": "Large",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 56,
    "bridge_width_mm": 18,
    "temple_length_mm": 146,
    "frame_width_mm": 144,
    "measurement_code": "56 □ 18 - 146",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1E2E4A",
    "sort_order": 29,
    "images": [
      "/assets/products/216523.webp"
    ],
    "variants": [
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-217644",
    "product_code": "217644",
    "model_no": "LA E17014 C2",
    "name": "EYEFINITY Air POP — Brushed Silver",
    "slug": "eyefinity-air-pop-217644",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Brushed Silver • LA E17014 C2",
    "description": "Silver Grey Full Rim Rectangle EYEFINITY Air Pop La E17014 C2 (Product ID: 217644). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#8F9AA6",
    "sort_order": 30,
    "images": [
      "/assets/products/217644.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Silver",
        "color_hex": "#8F9AA6",
        "sku_suffix": "SLV",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-236971",
    "product_code": "236971",
    "model_no": "LH E17771 W",
    "name": "EYEFINITY Hustlr Switch — Frost Crystal",
    "slug": "eyefinity-hustlr-switch-236971",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Frost Crystal • LH E17771 W",
    "description": "Brown Frost EYEFINITY Hustlr Switch Lh E17771 W Clip On (Product ID: 236971). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#B8C4CE",
    "sort_order": 31,
    "images": [
      "/assets/products/236971.webp"
    ],
    "variants": [
      {
        "color_name": "Frost Crystal",
        "color_hex": "#B8C4CE",
        "sku_suffix": "FRS",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-224174",
    "product_code": "224174",
    "model_no": "LH E16985 W C7",
    "name": "EYEFINITY Hustlr ACE — Rose Blush",
    "slug": "eyefinity-hustlr-ace-224174",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Rose Blush • LH E16985 W C7",
    "description": "Rose Full Rim Square EYEFINITY Hustlr Ace Lh E16985 W C7 (Product ID: 224174). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#C27E8E",
    "sort_order": 32,
    "images": [
      "/assets/products/224174.webp"
    ],
    "variants": [
      {
        "color_name": "Rose Blush",
        "color_hex": "#C27E8E",
        "sku_suffix": "ROS",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-207481",
    "product_code": "207481",
    "model_no": "LA E15417 W C7",
    "name": "EYEFINITY Hustlr Classic — Sky Blue",
    "slug": "eyefinity-hustlr-classic-207481",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Sky Blue • LA E15417 W C7",
    "description": "Blue Sky Full Rim Square Air Essentials La E15417 W C7 (Product ID: 207481). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5B8FB9",
    "sort_order": 33,
    "images": [
      "/assets/products/207481.webp"
    ],
    "variants": [
      {
        "color_name": "Sky Blue",
        "color_hex": "#5B8FB9",
        "sku_suffix": "SBL",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-241187",
    "product_code": "241187",
    "model_no": "LA E19034",
    "name": "EYEFINITY Hustlr Z — Slate Grey",
    "slug": "eyefinity-hustlr-z-241187",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Slate Grey • LA E19034",
    "description": "Ash Grey Full Rim Square EYEFINITY Hustlr Z La E19034 (Product ID: 241187). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5E6670",
    "sort_order": 34,
    "images": [
      "/assets/products/241187.webp"
    ],
    "variants": [
      {
        "color_name": "Slate Grey",
        "color_hex": "#5E6670",
        "sku_suffix": "GRY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-217204",
    "product_code": "217204",
    "model_no": "LH E16985 W C4",
    "name": "EYEFINITY Hustlr ACE — Matte Black",
    "slug": "eyefinity-hustlr-ace-217204",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Matte Black • LH E16985 W C4",
    "description": "EYEFINITY Hustlr Lh E16985 W C4 (Product ID: 217204). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 35,
    "images": [
      "/assets/products/217204.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208951",
    "product_code": "208951",
    "model_no": "LA E15417 W C14",
    "name": "EYEFINITY Hustlr Classic — Midnight Navy",
    "slug": "eyefinity-hustlr-classic-208951",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Midnight Navy • LA E15417 W C14",
    "description": "Navy Full Rim Square Air Essentials La E15417 W C14 (Product ID: 208951). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 53,
    "bridge_width_mm": 17,
    "temple_length_mm": 144,
    "frame_width_mm": 139,
    "measurement_code": "53 □ 17 - 144",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1E2E4A",
    "sort_order": 36,
    "images": [
      "/assets/products/208951.webp"
    ],
    "variants": [
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-241185",
    "product_code": "241185",
    "model_no": "LA E19034",
    "name": "EYEFINITY Hustlr Z — Chestnut Brown",
    "slug": "eyefinity-hustlr-z-241185",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Standard",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Standard • Chestnut Brown • LA E19034",
    "description": "Earthy Brown Full Rim Square EYEFINITY Hustlr Z La E19034 (Product ID: 241185). Part of the EYEFINITY Standard Women's collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 139,
    "badge": "STANDARD",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5C3A24",
    "sort_order": 37,
    "images": [
      "/assets/products/241185.webp"
    ],
    "variants": [
      {
        "color_name": "Chestnut Brown",
        "color_hex": "#5C3A24",
        "sku_suffix": "BRN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-223057",
    "product_code": "223057",
    "model_no": "LPL INDIA 3K MICHAELA S C 30",
    "name": "Le Petit Lunetier Lpl India 3K Michaela S C 30",
    "slug": "le-petit-lunetier-223057",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Brushed Gold • LPL INDIA 3K MICHAELA S C 30",
    "description": "Golden Grey Full Rim Geometric Le Petit Lunetier Lpl India 3K Michaela S C 30 (Product ID: 223057). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#B58E4A",
    "sort_order": 38,
    "images": [
      "/assets/products/223057.jpg"
    ],
    "variants": [
      {
        "color_name": "Brushed Gold",
        "color_hex": "#B58E4A",
        "sku_suffix": "GLD",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-149493",
    "product_code": "149493",
    "model_no": "JJ E14196AF C4",
    "name": "John Jacobs JJ E14196AF C4 Brushed Gold",
    "slug": "john-jacobs-icons-slim-149493",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Brushed Gold • JJ E14196AF C4",
    "description": "Gold Transparent Full Rim Round John Jacobs Rich Acetate Jj E14196Af C4 (Product ID: 149493). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 50,
    "bridge_width_mm": 19,
    "temple_length_mm": 142,
    "frame_width_mm": 136,
    "measurement_code": "50 □ 19 - 142",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#B58E4A",
    "sort_order": 39,
    "images": [
      "/assets/products/149493.jpg"
    ],
    "variants": [
      {
        "color_name": "Brushed Gold",
        "color_hex": "#B58E4A",
        "sku_suffix": "GLD",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-218562",
    "product_code": "218562",
    "model_no": "FOS 7166 DLD",
    "name": "Fossil FOS 7166 DLD Matte Black",
    "slug": "fossil-218562",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Matte Black • FOS 7166 DLD",
    "description": "Fossil Fos 7166 Dld (Product ID: 218562). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 40,
    "images": [
      "/assets/products/218562.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-224139",
    "product_code": "224139",
    "model_no": "SUSAN C1",
    "name": "Le Petit Lunetier Susan C1",
    "slug": "le-petit-lunetier-224139",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Rose Blush • SUSAN C1",
    "description": "Transparent Pink Full Rim Square Le Petit Lunetier Susan C1 (Product ID: 224139). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#C27E8E",
    "sort_order": 41,
    "images": [
      "/assets/products/224139.jpg"
    ],
    "variants": [
      {
        "color_name": "Rose Blush",
        "color_hex": "#C27E8E",
        "sku_suffix": "ROS",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-150772",
    "product_code": "150772",
    "model_no": "JJ E14382AF C1",
    "name": "John Jacobs JJ E14382AF C1 Matte Black",
    "slug": "john-jacobs-icons-slim-150772",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Matte Black • JJ E14382AF C1",
    "description": "John Jacobs Jj E14382Af C1 (Product ID: 150772). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 42,
    "images": [
      "/assets/products/150772.jpg"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-216505",
    "product_code": "216505",
    "model_no": "FOS 7167 3",
    "name": "Fossil FOS 7167 3 Matte Black",
    "slug": "fossil-216505",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Matte Black • FOS 7167 3",
    "description": "Black Half Rim Rectangle Fossil Premium Fos 7167 3 (Product ID: 216505). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 43,
    "images": [
      "/assets/products/216505.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-216918",
    "product_code": "216918",
    "model_no": "SANSA S C2",
    "name": "Le Petit Lunetier Sansa S C2",
    "slug": "le-petit-lunetier-216918",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Premium",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Premium • Matte Black • SANSA S C2",
    "description": "Le Petit Lunetier Sansa S C2 (Product ID: 216918). Part of the EYEFINITY Premium Women's collection, crafted in rich bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Rich Bio-Acetate",
    "price_cad": 215,
    "badge": "PREMIUM",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 44,
    "images": [
      "/assets/products/216918.jpg"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208758",
    "product_code": "208758",
    "model_no": "FOS 7155 G",
    "name": "Fossil FOS 7155 G Matte Black",
    "slug": "fossil-208758",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "rectangle",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Matte Black • FOS 7155 G",
    "description": "Black Full Rim Rectangle Fossil Premium Fos 7155 G 3 (Product ID: 208758). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "rectangle",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 45,
    "images": [
      "/assets/products/208758.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-216916",
    "product_code": "216916",
    "model_no": "HANNA B C1",
    "name": "Le Petit Lunetier Hanna B C1",
    "slug": "le-petit-lunetier-216916",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Matte Black • HANNA B C1",
    "description": "Le Petit Lunetier Hanna B C1 (Product ID: 216916). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 299,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 46,
    "images": [
      "/assets/products/216916.jpg"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208742",
    "product_code": "208742",
    "model_no": "FOS 7149 G",
    "name": "Fossil FOS 7149 G Havana Tortoise",
    "slug": "fossil-208742",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Havana Tortoise • FOS 7149 G",
    "description": "Brown Purple Tortoise Full Rim Round Fossil Premium Fos 7149 G 4In (Product ID: 208742). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 50,
    "bridge_width_mm": 19,
    "temple_length_mm": 142,
    "frame_width_mm": 136,
    "measurement_code": "50 □ 19 - 142",
    "is_featured": 1,
    "tryon_style_key": "round",
    "tryon_color_hex": "#6E4224",
    "sort_order": 47,
    "images": [
      "/assets/products/208742.webp"
    ],
    "variants": [
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208744",
    "product_code": "208744",
    "model_no": "FOS 7149 G",
    "name": "Fossil FOS 7149 G Brushed Silver",
    "slug": "fossil-208744",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Brushed Silver • FOS 7149 G",
    "description": "Black Silver Full Rim Round Fossil Premium Fos 7149 G 3 (Product ID: 208744). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 50,
    "bridge_width_mm": 19,
    "temple_length_mm": 142,
    "frame_width_mm": 136,
    "measurement_code": "50 □ 19 - 142",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#8F9AA6",
    "sort_order": 48,
    "images": [
      "/assets/products/208744.webp"
    ],
    "variants": [
      {
        "color_name": "Brushed Silver",
        "color_hex": "#8F9AA6",
        "sku_suffix": "SLV",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-201715",
    "product_code": "201715",
    "model_no": "FOS7111 G",
    "name": "Fossil FOS 7111 G Forest Pine",
    "slug": "fossil-201715",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Forest Pine • FOS7111 G",
    "description": "Crystal Green Transparent Silver Full Rim Square Fossil Premium Fos7111 G 0Ox (Product ID: 201715). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 52,
    "bridge_width_mm": 17,
    "temple_length_mm": 142,
    "frame_width_mm": 138,
    "measurement_code": "52 □ 17 - 142",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#234A3C",
    "sort_order": 49,
    "images": [
      "/assets/products/201715.webp"
    ],
    "variants": [
      {
        "color_name": "Forest Pine",
        "color_hex": "#234A3C",
        "sku_suffix": "PIN",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-208750",
    "product_code": "208750",
    "model_no": "FOS 7151 S10",
    "name": "Fossil FOS 7151 S10 Havana Tortoise",
    "slug": "fossil-208750",
    "category": "womens-eyeglasses",
    "gender_group": "women",
    "price_tier": "Luxury",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Women's • Luxury • Havana Tortoise • FOS 7151 S10",
    "description": "Tortoise Purple Transparent Full Rim Round Fossil Premium Fos 7151 S10 (Product ID: 208750). Part of the EYEFINITY Luxury Women's collection, crafted in hand-polished italian bio-acetate for precision prescription lenses and live virtual try-on.",
    "material": "Hand-Polished Italian Bio-Acetate",
    "price_cad": 369,
    "badge": "LUXURY",
    "default_size": "Medium",
    "fit_category": "Medium",
    "available_sizes": [
      "Small",
      "Medium",
      "Large"
    ],
    "lens_width_mm": 50,
    "bridge_width_mm": 19,
    "temple_length_mm": 142,
    "frame_width_mm": 136,
    "measurement_code": "50 □ 19 - 142",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#6E4224",
    "sort_order": 50,
    "images": [
      "/assets/products/208750.webp"
    ],
    "variants": [
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-303051",
    "product_code": "303051",
    "model_no": "HP E10003",
    "name": "Hooper X Harry Potter (Matte Black)",
    "slug": "hooper-x-harry-potter-303051",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Matte Black • HP E10003",
    "description": "Hooper Hp E10003 Black Red (Product ID: 303051). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 1,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 51,
    "images": [
      "/assets/products/303051.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-301426",
    "product_code": "301426",
    "model_no": "HP E10003",
    "name": "Hooper X Mickey & Friends 5-8 yrs (Midnight Navy)",
    "slug": "hooper-x-mickey-friends-5-8-yrs-301426",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Midnight Navy • HP E10003",
    "description": "Navy Full Rim Round Hooper Ip Kids 5 To 8 Yrs Hp E10003 (Product ID: 301426). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 1,
    "tryon_style_key": "round",
    "tryon_color_hex": "#1E2E4A",
    "sort_order": 52,
    "images": [
      "/assets/products/301426.webp"
    ],
    "variants": [
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-301439",
    "product_code": "301439",
    "model_no": "HP E10003",
    "name": "Hooper X Mickey & Friends 8-12 yrs (Midnight Navy)",
    "slug": "hooper-x-mickey-friends-8-12-yrs-301439",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Midnight Navy • HP E10003",
    "description": "Navy Orange Full Rim Round Hooper Ip Kids 8 To 12 Yrs Hp E10003 (Product ID: 301439). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 46,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 126,
    "measurement_code": "46 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#1E2E4A",
    "sort_order": 53,
    "images": [
      "/assets/products/301439.webp"
    ],
    "variants": [
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-204141",
    "product_code": "204141",
    "model_no": "EF-204141",
    "name": "Hustlr for Kids - Dark Night",
    "slug": "hustlr-for-kids-dark-night-204141",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Matte Black • EF-204141",
    "description": "Signature Edition Extra Narrow Black Full Rim Hustlr (Product ID: 204141). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 54,
    "images": [
      "/assets/products/204141.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-207672",
    "product_code": "207672",
    "model_no": "EF-207672",
    "name": "Hustlr for Kids - Blue Sky",
    "slug": "hustlr-for-kids-blue-sky-207672",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Sky Blue • EF-207672",
    "description": "Signature Edition Extra Narrow Blue Sky Full Rim Hustlr (Product ID: 207672). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5B8FB9",
    "sort_order": 55,
    "images": [
      "/assets/products/207672.jpg"
    ],
    "variants": [
      {
        "color_name": "Sky Blue",
        "color_hex": "#5B8FB9",
        "sku_suffix": "SBL",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-149844",
    "product_code": "149844",
    "model_no": "HP E10003 C2",
    "name": "Hooper Kids Screen Glasses (Matte Black)",
    "slug": "hooper-kids-screen-glasses-149844",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Matte Black • HP E10003 C2",
    "description": "Hooper Hp E10003 C2 (Product ID: 149844). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 56,
    "images": [
      "/assets/products/149844.jpg"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-303052",
    "product_code": "303052",
    "model_no": "HP E10004",
    "name": "Hooper X Harry Potter (Matte Black)",
    "slug": "hooper-x-harry-potter-303052",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Matte Black • HP E10004",
    "description": "Hooper Hp E10004 Black1 (Product ID: 303052). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 57,
    "images": [
      "/assets/products/303052.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-301433",
    "product_code": "301433",
    "model_no": "HP E20316",
    "name": "Hooper X Mickey & Friends 5-8 yrs (Midnight Navy)",
    "slug": "hooper-x-mickey-friends-5-8-yrs-301433",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "round",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Midnight Navy • HP E20316",
    "description": "Navy Full Rim Round Hooper Ip Kids 5 To 8 Yrs Hp E20316 (Product ID: 301433). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "round",
    "tryon_color_hex": "#1E2E4A",
    "sort_order": 58,
    "images": [
      "/assets/products/301433.jpg"
    ],
    "variants": [
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-303062",
    "product_code": "303062",
    "model_no": "HP E10004",
    "name": "Hooper X Mickey & Friends 8-12 yrs (Matte Black)",
    "slug": "hooper-x-mickey-friends-8-12-yrs-303062",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Matte Black • HP E10004",
    "description": "Black Full Rim Square Hooper Ip Kids 8 To 12 Yrs Hp E10004 (Product ID: 303062). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 46,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 126,
    "measurement_code": "46 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#1A1A1A",
    "sort_order": 59,
    "images": [
      "/assets/products/303062.webp"
    ],
    "variants": [
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Midnight Navy",
        "color_hex": "#1E2E4A",
        "sku_suffix": "NVY",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  },
  {
    "sku": "EF-303053",
    "product_code": "303053",
    "model_no": "HP E10003",
    "name": "Hooper X Harry Potter (Sky Blue)",
    "slug": "hooper-x-harry-potter-303053",
    "category": "kids-eyeglasses",
    "gender_group": "kids",
    "price_tier": "Kids",
    "shape": "square",
    "product_type": "eyeglasses",
    "subtitle": "Kids' • Kids • Sky Blue • HP E10003",
    "description": "Hooper Hp E10003 Light Blue (Product ID: 303053). Part of the EYEFINITY Kids Kids' collection, crafted in ultralight flexible tr90 for precision prescription lenses and live virtual try-on.",
    "material": "Ultralight Flexible TR90",
    "price_cad": 129,
    "badge": "KIDS",
    "default_size": "Small",
    "fit_category": "Small",
    "available_sizes": [
      "Small",
      "Medium"
    ],
    "lens_width_mm": 44,
    "bridge_width_mm": 15,
    "temple_length_mm": 130,
    "frame_width_mm": 122,
    "measurement_code": "44 □ 15 - 130",
    "is_featured": 0,
    "tryon_style_key": "square",
    "tryon_color_hex": "#5B8FB9",
    "sort_order": 60,
    "images": [
      "/assets/products/303053.webp"
    ],
    "variants": [
      {
        "color_name": "Sky Blue",
        "color_hex": "#5B8FB9",
        "sku_suffix": "SBL",
        "is_default": 1,
        "is_visible": 1
      },
      {
        "color_name": "Matte Black",
        "color_hex": "#1A1A1A",
        "sku_suffix": "BLK",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Havana Tortoise",
        "color_hex": "#6E4224",
        "sku_suffix": "TOR",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Rose Blush",
        "color_hex": "#B87686",
        "sku_suffix": "ROS",
        "is_default": 0,
        "is_visible": 1
      },
      {
        "color_name": "Brushed Gold",
        "color_hex": "#A88246",
        "sku_suffix": "GLD",
        "is_default": 0,
        "is_visible": 1
      }
    ]
  }
];
