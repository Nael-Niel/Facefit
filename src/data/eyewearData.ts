// src/data/eyewearData.ts

export type FaceShapeType =
  | 'Oval'
  | 'Round'
  | 'Square'
  | 'Triangle'
  | 'Heart'
  | 'Diamond'
  | 'Oblong';

export type SuitabilityLevel = 'Very Suitable' | 'Suitable' | 'Moderately Suitable' | 'Not Suitable';

export interface FrameColorOption {
  id: string;
  name: string;
  hex: string;
}

export interface LensTintOption {
  id: string;
  name: string;
  hex: string;
  alpha: number;
}

export const FRAME_COLOR_OPTIONS: FrameColorOption[] = [
  { id: 'classic-black', name: 'Classic Black', hex: '#1E1E1E' },
  { id: 'rose-gold', name: 'Rose Gold', hex: '#B76E79' },
  { id: 'metallic-gold', name: 'Metallic Gold', hex: '#D4AF37' },
  { id: 'silver', name: 'Silver', hex: '#C0C0C0' },
  { id: 'espresso-tortoise', name: 'Espresso Tortoise', hex: '#4A2C1D' },
];

export const LENS_TINT_OPTIONS: LensTintOption[] = [
  { id: 'clear', name: 'Clear / Transparan', hex: '#FFFFFF', alpha: 0.06 },
  { id: 'smoke-grey', name: 'Smoke Grey', hex: '#333333', alpha: 0.42 },
  { id: 'vintage-amber', name: 'Vintage Amber', hex: '#FFBF00', alpha: 0.35 },
  { id: 'ocean-blue', name: 'Ocean Blue', hex: '#0077BE', alpha: 0.35 },
  { id: 'emerald-green', name: 'Emerald Green', hex: '#50C878', alpha: 0.35 },
];

export interface EyewearModel {
  id: string;
  name: string;
  category: 'Cat-eye' | 'Square' | 'Aviator' | 'Round' | 'Oval';
  subtitle: string;
  description: string;
  colorName: string;
  defaultFrameHex: string;
  materialStyle: 'acetate' | 'metal';
  frameWidth: number; // reference SVG width
  frameHeight: number; // reference SVG height
  bridgeOffsetRatio: number; // Y offset factor relative to bridge
  lensSpanRatio: number; // distance between left & right lens centers / frameWidth
  opticalCenterYRatio: number; // vertical ratio of optical lens centers (pupils) / frameHeight
  hingeYRatio: number; // vertical ratio of outer endpiece hinges / frameHeight
  hingeInsetRatio: number; // horizontal inset from SVG edge to temple hinge / frameWidth
  svgString: string;
}

export const FACE_SHAPE_INFO: Record<FaceShapeType, {
  name: string;
  tagline: string;
  description: string;
  characteristics: string[];
  stylingAdvice: string;
}> = {
  Oval: {
    name: 'Oval Face',
    tagline: 'Bentuk Wajah Seimbang & Serbaguna',
    description: 'Proporsi wajah paling seimbang dengan tulang pipi yang sedikit lebih lebar dari dahi dan rahang yang meruncing lembut.',
    characteristics: [
      'Panjang wajah kira-kira 1.3 - 1.45 kali lebarnya',
      'Garis rahang melengkung lembut tanpa sudut kaku',
      'Proporsi dahi dan rahang seimbang harmonis'
    ],
    stylingAdvice: 'Hampir semua model bingkai cocok untuk Anda! Pilih frame modern seperti Soft Wellington, Cat-Eye ramping, atau Browline untuk menonjolkan keseimbangan alami wajah.'
  },
  Round: {
    name: 'Round Face',
    tagline: 'Bentuk Wajah Lembut & Melingkar',
    description: 'Panjang dan lebar wajah hampir sama dengan lekukan rahang yang halus dan pipi yang cenderung penuh.',
    characteristics: [
      'Panjang dan lebar wajah hampir seimbang (rasio ~1.0 - 1.2)',
      'Tulang pipi merupakan bagian terlebar dari wajah',
      'Sudut rahang melengkung lembut tanpa garis tegas'
    ],
    stylingAdvice: 'Pilih frame bersudut tegas atau terstruktur seperti Soft Wellington, Crystal Clear Square, atau Sleek Cat-Eye untuk memberi dimensi dan memperpanjang siluet wajah.'
  },
  Square: {
    name: 'Square Face',
    tagline: 'Bentuk Wajah Tegas & Berkarakter',
    description: 'Garis rahang kuat dan dahi yang lebar dengan proporsi lebar dahi, pipi, dan rahang yang relatif sejajar.',
    characteristics: [
      'Lebar dahi, tulang pipi, dan rahang hampir sama',
      'Garis rahang bersudut tajam dan tegas',
      'Rasio panjang terhadap lebar cenderung proporsional dan kokoh'
    ],
    stylingAdvice: 'Frame melengkung dan berkawat tipis seperti Slim Geometric Titanium atau Minimalist Half-Rim sangat ideal untuk melembutkan sudut tajam rahang.'
  },
  Triangle: {
    name: 'Triangle Face',
    tagline: 'Bentuk Wajah Rahang Dominan',
    description: 'Garis rahang lebih lebar dan dominan dibandingkan dahi yang relatif menyempit.',
    characteristics: [
      'Lebar rahang secara signifikan melebihi lebar dahi',
      'Dahi cenderung sempit atau meruncing ke atas',
      'Garis rahang tegas dan kokoh di bagian bawah'
    ],
    stylingAdvice: 'Pilih bingkai yang memberi aksen pada area atas seperti Sleek Cat-Eye, Slim Browline, atau Minimalist Half-Rim untuk menyeimbangkan proporsi rahang.'
  },
  Heart: {
    name: 'Heart Face',
    tagline: 'Bentuk Wajah Dahi Lebar & Dagu Runcing',
    description: 'Dahi dan pelipis lebih lebar dengan dagu yang meruncing tajam ke bawah menyerupai siluet hati.',
    characteristics: [
      'Dahi lebar dan tulang pipi tinggi',
      'Garis rahang menyempit drastis ke arah dagu',
      'Dagu cenderung lancip atau berkarakter V-line'
    ],
    stylingAdvice: 'Frame ringan dengan siluet bawah lembut seperti Slim Geometric Titanium atau Minimalist Half-Rim dapat menyeimbangkan dahi lebar dan melembutkan dagu.'
  },
  Diamond: {
    name: 'Diamond Face',
    tagline: 'Bentuk Wajah Tulang Pipi Menonjol & Eksotis',
    description: 'Tulang pipi tinggi dan menonjol, sementara dahi dan garis rahang keduanya menyempit secara simetris.',
    characteristics: [
      'Tulang pipi merupakan bagian paling lebar dan dominan',
      'Dahi dan dagu sama-sama sempit meruncing',
      'Garis wajah memiliki lekuk sudut yang dramatis dan anggun'
    ],
    stylingAdvice: 'Pilih frame berkawat halus seperti Slim Geometric Titanium, Minimalist Half-Rim, atau Cat-Eye ramping untuk menonjolkan tulang pipi secara elegan.'
  },
  Oblong: {
    name: 'Oblong Face',
    tagline: 'Bentuk Wajah Memanjang & Proporsional Lurus',
    description: 'Wajah tampak lebih panjang secara vertikal dengan lebar dahi, tulang pipi, dan garis rahang yang relatif sejajar.',
    characteristics: [
      'Panjang wajah secara signifikan lebih besar dari lebarnya (rasio >= 1.48)',
      'Lebar dahi, pipi, dan rahang cenderung seragam lurus',
      'Garis dagu memanjang lembut dan proporsional'
    ],
    stylingAdvice: 'Pilih frame dengan tinggi lensa yang dalam seperti Soft Wellington, Crystal Clear Square, atau Slim Browline agar proporsi wajah tampak lebih seimbang.'
  }
};

/**
 * Matriks Kecocokan Penelitian untuk 7 Bentuk Wajah x 5 Kategori Frame
 */
export const SUITABILITY_MATRIX: Record<FaceShapeType, Record<EyewearModel['category'], SuitabilityLevel>> = {
  Oval: {
    'Cat-eye': 'Very Suitable',
    'Square': 'Very Suitable',
    'Aviator': 'Very Suitable',
    'Round': 'Not Suitable',
    'Oval': 'Very Suitable',
  },
  Round: {
    'Cat-eye': 'Very Suitable',
    'Square': 'Very Suitable',
    'Aviator': 'Suitable',
    'Round': 'Not Suitable',
    'Oval': 'Moderately Suitable',
  },
  Square: {
    'Cat-eye': 'Suitable',
    'Square': 'Not Suitable',
    'Aviator': 'Moderately Suitable',
    'Round': 'Very Suitable',
    'Oval': 'Suitable',
  },
  Triangle: {
    'Cat-eye': 'Very Suitable',
    'Square': 'Moderately Suitable',
    'Aviator': 'Suitable',
    'Round': 'Very Suitable',
    'Oval': 'Very Suitable',
  },
  Heart: {
    'Cat-eye': 'Suitable',
    'Square': 'Moderately Suitable',
    'Aviator': 'Suitable',
    'Round': 'Very Suitable',
    'Oval': 'Very Suitable',
  },
  Diamond: {
    'Cat-eye': 'Suitable',
    'Square': 'Suitable',
    'Aviator': 'Suitable',
    'Round': 'Very Suitable',
    'Oval': 'Very Suitable',
  },
  Oblong: {
    'Cat-eye': 'Suitable',
    'Square': 'Very Suitable',
    'Aviator': 'Very Suitable',
    'Round': 'Very Suitable',
    'Oval': 'Moderately Suitable',
  },
};

export interface FrameSuitabilityEntry {
  suitability: SuitabilityLevel;
  matchScore: number; // 40 - 98
  reason: string;
}

/**
 * Pemetaan Kecocokan Spesifik per Model Frame x Bentuk Wajah
 * agar setiap bentuk wajah memperoleh urutan rekomendasi, skor, dan alasan yang benar-benar berbeda & akurat.
 */
export const FRAME_SHAPE_RECOMMENDATIONS: Record<
  FaceShapeType,
  Record<string, FrameSuitabilityEntry>
> = {
  Oval: {
    'wellington-seoul': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Siluet soft-wellington menjaga keseimbangan proporsi alami wajah Oval yang harmonis.',
    },
    'cateye-noir': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Sudut luar terangkat lembut menonjolkan tulang pipi wajah Oval dengan elegan.',
    },
    'aviator-milan': {
      suitability: 'Very Suitable',
      matchScore: 91,
      reason: 'Lengkungan teardrop tipis menyatu mulus dengan kontur dagu Oval yang simetris.',
    },
    'crystal-square': {
      suitability: 'Very Suitable',
      matchScore: 89,
      reason: 'Bingkai asetat bening memberi struktur ringan tanpa mengganggu proporsi wajah Oval.',
    },
    'halfrim-tokyo': {
      suitability: 'Suitable',
      matchScore: 85,
      reason: 'Desain half-rim minimalis mempertahankan kesan bersih dan seimbang.',
    },
    'browline-neoclassic': {
      suitability: 'Suitable',
      matchScore: 82,
      reason: 'Aksen alis ramping menambah karakter tegas pada bagian atas wajah Oval.',
    },
    'rectangle-urban': {
      suitability: 'Moderately Suitable',
      matchScore: 71,
      reason: 'Siluet terlalu pipih berisiko membuat wajah Oval tampak sedikit lebih memanjang.',
    },
    'geometric-aura': {
      suitability: 'Not Suitable',
      matchScore: 48,
      reason: 'Kontur oktagonal membulat kurang memberi kontras definisi pada wajah Oval.',
    },
  },
  Round: {
    'rectangle-urban': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Garis horizontal tegas & profil ramping memberi dimensi sudut dan memanjangkan siluet wajah Bulat.',
    },
    'cateye-noir': {
      suitability: 'Very Suitable',
      matchScore: 95,
      reason: 'Sudut cat-eye yang terangkat memberi efek lifting sehingga pipi penuh tampak lebih tirus.',
    },
    'crystal-square': {
      suitability: 'Very Suitable',
      matchScore: 92,
      reason: 'Sudut persegi terstruktur menyeimbangkan lekuk rahang dan pipi wajah Bulat yang lembut.',
    },
    'browline-neoclassic': {
      suitability: 'Suitable',
      matchScore: 86,
      reason: 'Garis alis tebal di bagian atas menarik fokus vertikal dan menambah definisi wajah.',
    },
    'wellington-seoul': {
      suitability: 'Suitable',
      matchScore: 83,
      reason: 'Bridge keyhole dan sudut atas lembut tetap memberi struktur pada pipi bulat.',
    },
    'aviator-milan': {
      suitability: 'Suitable',
      matchScore: 79,
      reason: 'Double-bridge memberi aksen garis lurus di area dahi untuk menyeimbangkan pipi.',
    },
    'halfrim-tokyo': {
      suitability: 'Moderately Suitable',
      matchScore: 68,
      reason: 'Kurva oval lembut di bawah kurang memberi kontras sudut pada wajah Bulat.',
    },
    'geometric-aura': {
      suitability: 'Not Suitable',
      matchScore: 45,
      reason: 'Bentuk kawat membulat mengulang kontur wajah sehingga wajah tampak semakin penuh.',
    },
  },
  Square: {
    'geometric-aura': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Kawat titanium tipis dan sudut membulat lembut efektif menghaluskan rahang Kotak yang tegas.',
    },
    'halfrim-tokyo': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Kurva bawah tanpa rim tebal membuat garis rahang kuat tampak lebih ringan & proporsional.',
    },
    'aviator-milan': {
      suitability: 'Suitable',
      matchScore: 87,
      reason: 'Lengkungan teardrop di bagian bawah melembutkan sudut rahang bawah yang tajam.',
    },
    'cateye-noir': {
      suitability: 'Suitable',
      matchScore: 83,
      reason: 'Tarikan sudut atas mengalihkan fokus ke pelipis sehingga rahang tampak lebih lembut.',
    },
    'wellington-seoul': {
      suitability: 'Moderately Suitable',
      matchScore: 72,
      reason: 'Sudut bawah yang melengkung masih cukup aman, namun bagian atasnya agak tegas.',
    },
    'browline-neoclassic': {
      suitability: 'Moderately Suitable',
      matchScore: 68,
      reason: 'Garis alis lurus atas cenderung mempertegas kesan persegi di dahi.',
    },
    'crystal-square': {
      suitability: 'Not Suitable',
      matchScore: 46,
      reason: 'Siluet kotak mengulang sudut rahang tegas sehingga wajah terlihat terlalu kaku.',
    },
    'rectangle-urban': {
      suitability: 'Not Suitable',
      matchScore: 42,
      reason: 'Garis persegi panjang tajam semakin menekankan sudut rahang wajah Square.',
    },
  },
  Heart: {
    'halfrim-tokyo': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Bagian atas super tipis dan kurva lembut menjaga dahi lebar tidak terlihat makin berat.',
    },
    'aviator-milan': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Lensa teardrop yang melebar ke bawah menyeimbangkan dagu Heart yang meruncing.',
    },
    'geometric-aura': {
      suitability: 'Very Suitable',
      matchScore: 91,
      reason: 'Bingkai kawat ringan memberi kesan proporsional antara dahi lebar dan dagu lancip.',
    },
    'crystal-square': {
      suitability: 'Suitable',
      matchScore: 84,
      reason: 'Material transparan tidak menambah beban visual pada dahi yang lebar.',
    },
    'wellington-seoul': {
      suitability: 'Moderately Suitable',
      matchScore: 72,
      reason: 'Bagian bawah melengkung cukup baik, meski rim atas agak menonjol di pelipis.',
    },
    'cateye-noir': {
      suitability: 'Moderately Suitable',
      matchScore: 68,
      reason: 'Sudut cat-eye melebar di atas dapat membuat area dahi tampak sedikit lebih lebar.',
    },
    'rectangle-urban': {
      suitability: 'Moderately Suitable',
      matchScore: 65,
      reason: 'Profil persegi sempit kurang mengisi area dagu yang meruncing.',
    },
    'browline-neoclassic': {
      suitability: 'Not Suitable',
      matchScore: 46,
      reason: 'Aksen browline tebal di atas membuat dahi lebar wajah Heart makin dominan.',
    },
  },
  Diamond: {
    'cateye-noir': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Menambah lebar visual pada dahi sempit sekaligus menonjolkan tulang pipi tinggi Diamond.',
    },
    'browline-neoclassic': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Garis alis di bagian atas menyeimbangkan pelipis sempit dengan tulang pipi menonjol.',
    },
    'halfrim-tokyo': {
      suitability: 'Very Suitable',
      matchScore: 91,
      reason: 'Siluet oval lembut menghaluskan sudut tulang pipi Diamond yang dramatis.',
    },
    'geometric-aura': {
      suitability: 'Suitable',
      matchScore: 85,
      reason: 'Kawat tipis menjaga fokus wajah tetap seimbang tanpa menutupi kontur pipi.',
    },
    'wellington-seoul': {
      suitability: 'Suitable',
      matchScore: 82,
      reason: 'Proporsi atas-bawah seimbang membantu menyelaraskan dahi dan dagu yang sempit.',
    },
    'aviator-milan': {
      suitability: 'Suitable',
      matchScore: 80,
      reason: 'Double-bridge memberi penekanan halus pada bagian atas wajah Diamond.',
    },
    'crystal-square': {
      suitability: 'Moderately Suitable',
      matchScore: 70,
      reason: 'Sudut kotak sedikit beradu dengan tulang pipi Diamond yang sudah bersudut.',
    },
    'rectangle-urban': {
      suitability: 'Not Suitable',
      matchScore: 47,
      reason: 'Frame sempit horizontal membuat area tengah pipi tampak semakin lebar.',
    },
  },
  Triangle: {
    'browline-neoclassic': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Volume di bagian brow atas memperlebar visual dahi sempit untuk mengimbangi rahang dominan.',
    },
    'cateye-noir': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Sudut luar atas menarik perhatian ke atas dan menyeimbangkan rahang lebar Triangle.',
    },
    'halfrim-tokyo': {
      suitability: 'Very Suitable',
      matchScore: 90,
      reason: 'Aksen garis atas rose gold mengalihkan fokus dari rahang bawah ke area mata.',
    },
    'geometric-aura': {
      suitability: 'Suitable',
      matchScore: 84,
      reason: 'Bentuk geometris ringan melembutkan lebar rahang bawah secara alami.',
    },
    'aviator-milan': {
      suitability: 'Suitable',
      matchScore: 81,
      reason: 'Detail double-bridge atas membantu menyeimbangkan proporsi dahi yang sempit.',
    },
    'wellington-seoul': {
      suitability: 'Moderately Suitable',
      matchScore: 71,
      reason: 'Lensa dalam cukup netral, namun kurang memberi aksen pengangkat khusus di pelipis.',
    },
    'crystal-square': {
      suitability: 'Moderately Suitable',
      matchScore: 67,
      reason: 'Bentuk kotak bawah kurang membantu menyamarkan rahang bawah yang lebar.',
    },
    'rectangle-urban': {
      suitability: 'Not Suitable',
      matchScore: 45,
      reason: 'Frame ramping tidak cukup memberi volume di area dahi untuk menyeimbangkan rahang.',
    },
  },
  Oblong: {
    'wellington-seoul': {
      suitability: 'Very Suitable',
      matchScore: 97,
      reason: 'Tinggi lensa oversized memotong panjang vertikal wajah Oblong agar tampak lebih proporsional.',
    },
    'aviator-milan': {
      suitability: 'Very Suitable',
      matchScore: 94,
      reason: 'Lensa teardrop yang dalam memberi keseimbangan vertikal optimal pada wajah memanjang.',
    },
    'geometric-aura': {
      suitability: 'Very Suitable',
      matchScore: 91,
      reason: 'Tinggi lensa penuh dan sudut lebar mengurangi kesan wajah yang terlalu panjang.',
    },
    'crystal-square': {
      suitability: 'Suitable',
      matchScore: 86,
      reason: 'Proporsi lensa tinggi membantu memendekkan tampilan tengah wajah secara visual.',
    },
    'browline-neoclassic': {
      suitability: 'Suitable',
      matchScore: 82,
      reason: 'Kombinasi tinggi lensa dan garis alis tegas memberi jeda visual pada wajah panjang.',
    },
    'cateye-noir': {
      suitability: 'Suitable',
      matchScore: 79,
      reason: 'Lebar sudut luar membantu menambah dimensi horizontal pada wajah Oblong.',
    },
    'halfrim-tokyo': {
      suitability: 'Moderately Suitable',
      matchScore: 69,
      reason: 'Rim bawah yang transparan kurang memberi batas visual untuk memperpendek panjang wajah.',
    },
    'rectangle-urban': {
      suitability: 'Not Suitable',
      matchScore: 44,
      reason: 'Frame sempit dan pendek secara vertikal membuat wajah Oblong tampak makin memanjang.',
    },
  },
};

export interface RankedEyewearRecommendation {
  frame: EyewearModel;
  suitability: SuitabilityLevel;
  matchScore: number;
  reason: string;
  config: (typeof SUITABILITY_CONFIG)[SuitabilityLevel];
}

/**
 * Mengembalikan daftar koleksi frame yang diurutkan khusus berdasarkan kecocokan bentuk wajah.
 */
export function getRankedFramesForShape(
  faceShape: FaceShapeType
): RankedEyewearRecommendation[] {
  const shapeMap = FRAME_SHAPE_RECOMMENDATIONS[faceShape];

  return [...EYEWEAR_CATALOG]
    .map((frame) => {
      const specific = shapeMap?.[frame.id];
      const suitability: SuitabilityLevel =
        specific?.suitability || SUITABILITY_MATRIX[faceShape][frame.category];
      const config = SUITABILITY_CONFIG[suitability];
      const matchScore = specific?.matchScore ?? config.score;
      const reason = specific?.reason ?? frame.description;

      return {
        frame,
        suitability,
        matchScore,
        reason,
        config,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export const SUITABILITY_CONFIG: Record<SuitabilityLevel, {
  label: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  score: number;
}> = {
  'Very Suitable': {
    label: 'Sangat Cocok',
    badgeBg: 'bg-emerald-50 text-emerald-800',
    badgeText: 'text-emerald-700',
    badgeBorder: 'border-emerald-300',
    dotColor: 'bg-emerald-500',
    score: 95,
  },
  'Suitable': {
    label: 'Cocok',
    badgeBg: 'bg-blue-50 text-blue-800',
    badgeText: 'text-blue-700',
    badgeBorder: 'border-blue-300',
    dotColor: 'bg-blue-500',
    score: 85,
  },
  'Moderately Suitable': {
    label: 'Cukup Cocok',
    badgeBg: 'bg-amber-50 text-amber-800',
    badgeText: 'text-amber-700',
    badgeBorder: 'border-amber-300',
    dotColor: 'bg-amber-500',
    score: 70,
  },
  'Not Suitable': {
    label: 'Kurang Cocok',
    badgeBg: 'bg-rose-50 text-rose-800',
    badgeText: 'text-rose-700',
    badgeBorder: 'border-rose-300',
    dotColor: 'bg-rose-500',
    score: 45,
  },
};

/**
 * 8 Koleksi Frame Optik Modern (Bergaya Gentle Monster / Owndays / SATURDAYS)
 * - Lensa default bening (alpha 0.05-0.10) agar mata terlihat jernih alami
 * - Proporsi optik modern (tinggi lensa proporsional, outer endpieces 94-96% lebar wajah atas)
 * - Semua rim gradient memakai akhiran `-rim` dan lens gradient memakai `-lens`
 */
export const EYEWEAR_CATALOG: EyewearModel[] = [
  {
    id: 'wellington-seoul',
    category: 'Square',
    name: 'Seoul Soft Wellington',
    subtitle: 'Oversized Tortoise Keyhole',
    description: 'Siluet oversized soft-wellington ikonik dengan motif Havana tortoise hangat, keyhole bridge elegan, pin engsel emas, dan lensa optik bening.',
    colorName: 'Havana Tortoise & Gold',
    defaultFrameHex: '#4E2D1A',
    materialStyle: 'acetate',
    frameWidth: 800,
    frameHeight: 365,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.47,
    opticalCenterYRatio: 0.39,
    hingeYRatio: 0.21,
    hingeInsetRatio: 0.042,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 365" width="800" height="365">
  <defs>
    <linearGradient id="wellington-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6B3E22"/>
      <stop offset="50%" stop-color="#4A2916"/>
      <stop offset="100%" stop-color="#291409"/>
    </linearGradient>
    <linearGradient id="wellington-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.10"/>
      <stop offset="55%" stop-color="#EDF2F7" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.04"/>
    </linearGradient>
    <linearGradient id="wellington-gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3D97D"/>
      <stop offset="50%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#8F6D18"/>
    </linearGradient>
    <pattern id="tortoise-pattern" patternUnits="userSpaceOnUse" width="84" height="84">
      <circle cx="14" cy="18" r="10" fill="#B56D32" fill-opacity="0.52"/>
      <circle cx="46" cy="12" r="8" fill="#D28B46" fill-opacity="0.45"/>
      <circle cx="72" cy="28" r="11" fill="#8C4B1F" fill-opacity="0.55"/>
      <circle cx="28" cy="48" r="12" fill="#231006" fill-opacity="0.50"/>
      <circle cx="58" cy="54" r="9" fill="#C97E39" fill-opacity="0.48"/>
      <circle cx="16" cy="74" r="9" fill="#D6924A" fill-opacity="0.42"/>
      <circle cx="76" cy="72" r="10" fill="#1D0D05" fill-opacity="0.50"/>
    </pattern>
    <clipPath id="wl-left-clip">
      <path d="M 86 76 C 145 64 252 62 316 74 C 334 78 342 94 341 124 C 340 198 310 278 242 292 C 160 308 86 278 72 192 C 64 140 66 82 86 76 Z"/>
    </clipPath>
    <clipPath id="wl-right-clip">
      <path d="M 714 76 C 655 64 548 62 484 74 C 466 78 458 94 459 124 C 460 198 490 278 558 292 C 640 308 714 278 728 192 C 736 140 734 82 714 76 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Soft Wellington Frame Rim (Even-odd silhouette so lens area stays open & clear) -->
    <path fill="url(#wellington-rim)" fill-rule="evenodd" stroke="#221108" stroke-width="2.4" stroke-linejoin="round"
          d="M 48 64
             C 98 48 258 46 328 58
             C 348 62 356 72 365 76
             Q 400 71 435 76
             C 444 72 452 62 472 58
             C 542 46 702 48 752 64
             L 762 72 L 760 88 L 748 92
             C 754 142 748 200 734 242
             C 710 300 634 324 554 310
             C 476 296 446 218 442 132
             C 440 112 436 100 420 96
             Q 400 91 380 96
             C 364 100 360 112 358 132
             C 354 218 324 296 246 310
             C 166 324 90 300 66 242
             C 52 200 46 142 52 92
             L 40 88 L 38 72 Z
             M 86 76 C 66 82 64 140 72 192 C 86 278 160 308 242 292 C 310 278 340 198 341 124 C 342 94 334 78 316 74 C 252 62 145 64 86 76 Z
             M 714 76 C 655 64 548 62 484 74 C 466 78 458 94 459 124 C 460 198 490 278 558 292 C 640 308 714 278 728 192 C 736 140 734 82 714 76 Z"/>

    <!-- Mottled Havana Tortoise Overlay -->
    <path data-tortoise-overlay="true" fill="url(#tortoise-pattern)" fill-rule="evenodd" opacity="0.88"
          d="M 48 64
             C 98 48 258 46 328 58
             C 348 62 356 72 365 76
             Q 400 71 435 76
             C 444 72 452 62 472 58
             C 542 46 702 48 752 64
             L 762 72 L 760 88 L 748 92
             C 754 142 748 200 734 242
             C 710 300 634 324 554 310
             C 476 296 446 218 442 132
             C 440 112 436 100 420 96
             Q 400 91 380 96
             C 364 100 360 112 358 132
             C 354 218 324 296 246 310
             C 166 324 90 300 66 242
             C 52 200 46 142 52 92
             L 40 88 L 38 72 Z
             M 86 76 C 66 82 64 140 72 192 C 86 278 160 308 242 292 C 310 278 340 198 341 124 C 342 94 334 78 316 74 C 252 62 145 64 86 76 Z
             M 714 76 C 655 64 548 62 484 74 C 466 78 458 94 459 124 C 460 198 490 278 558 292 C 640 308 714 278 728 192 C 736 140 734 82 714 76 Z"/>

    <!-- Subtle Rim Bevel Sheen -->
    <path d="M 74 61 C 148 50 258 50 328 62" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M 726 61 C 652 50 542 50 472 62" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Integrated Translucent Nose Pads -->
    <path d="M 353 116 C 363 122 365 142 359 152 C 354 156 349 148 349 134 Z" fill="url(#wellington-rim)" fill-opacity="0.45"/>
    <path d="M 447 116 C 437 122 435 142 441 152 C 446 156 451 148 451 134 Z" fill="url(#wellington-rim)" fill-opacity="0.45"/>

    <!-- Clear Optical Lenses -->
    <path d="M 86 76 C 145 64 252 62 316 74 C 334 78 342 94 341 124 C 340 198 310 278 242 292 C 160 308 86 278 72 192 C 64 140 66 82 86 76 Z"
          fill="url(#wellington-lens)" stroke="#1A0E08" stroke-width="1.5" stroke-opacity="0.32"/>
    <path d="M 714 76 C 655 64 548 62 484 74 C 466 78 458 94 459 124 C 460 198 490 278 558 292 C 640 308 714 278 728 192 C 736 140 734 82 714 76 Z"
          fill="url(#wellington-lens)" stroke="#1A0E08" stroke-width="1.5" stroke-opacity="0.32"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#wl-left-clip)">
      <polygon points="108,58 152,58 92,300 66,300" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="166,58 182,58 122,300 108,300" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#wl-right-clip)">
      <polygon points="494,58 538,58 478,300 452,300" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="552,58 568,58 508,300 494,300" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Gold Endpiece Hinge Caps & Twin Pins -->
    <path d="M 26 68 L 54 68 L 56 85 L 28 84 Z" fill="url(#wellington-gold)" stroke="#755612" stroke-width="1"/>
    <circle cx="38" cy="76.5" r="2.2" fill="#FFF8DC"/>
    <circle cx="46" cy="76.5" r="2.2" fill="#FFF8DC"/>
    <path d="M 774 68 L 746 68 L 744 85 L 772 84 Z" fill="url(#wellington-gold)" stroke="#755612" stroke-width="1"/>
    <circle cx="762" cy="76.5" r="2.2" fill="#FFF8DC"/>
    <circle cx="754" cy="76.5" r="2.2" fill="#FFF8DC"/>
  </g>
</svg>`
  },
  {
    id: 'geometric-aura',
    category: 'Round',
    name: 'Aura Slim Geometric Titanium',
    subtitle: 'Octagonal Gold & Silver Wire',
    description: 'Bingkai oktagonal/geometris berkawat titanium super tipis dengan lengkungan modern, nose pad silikon transparan, dan lensa bening anti-reflektif.',
    colorName: 'Brushed Champagne Gold',
    defaultFrameHex: '#C5A052',
    materialStyle: 'metal',
    frameWidth: 800,
    frameHeight: 360,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.47,
    opticalCenterYRatio: 0.42,
    hingeYRatio: 0.27,
    hingeInsetRatio: 0.046,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360">
  <defs>
    <linearGradient id="geometric-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ECD080"/>
      <stop offset="48%" stop-color="#C5A052"/>
      <stop offset="100%" stop-color="#876A28"/>
    </linearGradient>
    <linearGradient id="geometric-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <clipPath id="geo-left-clip">
      <path d="M 118 68 L 284 62 Q 332 76 342 128 L 336 226 Q 318 282 262 296 L 146 296 Q 90 278 72 214 L 68 122 Q 78 76 118 68 Z"/>
    </clipPath>
    <clipPath id="geo-right-clip">
      <path d="M 682 68 L 516 62 Q 468 76 458 128 L 464 226 Q 482 282 538 296 L 654 296 Q 710 278 728 214 L 732 122 Q 722 76 682 68 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Delicate Arched Titanium Bridge -->
    <path d="M 338 114 Q 400 84 462 114" fill="none" stroke="url(#geometric-rim)" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M 346 111 Q 400 86 454 111" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"/>

    <!-- Nose Pad Arms & Translucent Silicone Pads -->
    <path d="M 344 126 Q 368 138 368 164" fill="none" stroke="url(#geometric-rim)" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="370" cy="166" rx="5.5" ry="10.5" transform="rotate(-10 370 166)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#geometric-rim)" stroke-width="1.2"/>
    <path d="M 456 126 Q 432 138 432 164" fill="none" stroke="url(#geometric-rim)" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="430" cy="166" rx="5.5" ry="10.5" transform="rotate(10 430 166)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#geometric-rim)" stroke-width="1.2"/>

    <!-- Left Octagonal Wire Rim & Clear Lens -->
    <path d="M 118 68 L 284 62 Q 332 76 342 128 L 336 226 Q 318 282 262 296 L 146 296 Q 90 278 72 214 L 68 122 Q 78 76 118 68 Z"
          fill="url(#geometric-lens)" stroke="url(#geometric-rim)" stroke-width="7.5" stroke-linejoin="round"/>
    <path d="M 122 72 L 280 66 Q 326 78 336 128" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round"/>

    <!-- Right Octagonal Wire Rim & Clear Lens -->
    <path d="M 682 68 L 516 62 Q 468 76 458 128 L 464 226 Q 482 282 538 296 L 654 296 Q 710 278 728 214 L 732 122 Q 722 76 682 68 Z"
          fill="url(#geometric-lens)" stroke="url(#geometric-rim)" stroke-width="7.5" stroke-linejoin="round"/>
    <path d="M 678 72 L 520 66 Q 474 78 464 128" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.2" stroke-linecap="round"/>

    <!-- Soft Specular Glass Glare -->
    <g clip-path="url(#geo-left-clip)">
      <polygon points="116,58 160,58 100,304 72,304" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="174,58 190,58 130,304 114,304" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#geo-right-clip)">
      <polygon points="502,58 546,58 486,304 458,304" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="560,58 576,58 516,304 500,304" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Minimalist Titanium Endpieces -->
    <path d="M 32 94 L 68 94 L 68 105 L 34 104 Z" fill="url(#geometric-rim)" stroke="#70561C" stroke-width="1"/>
    <circle cx="44" cy="99.5" r="2" fill="#FFF8DC"/>
    <path d="M 768 94 L 732 94 L 732 105 L 766 104 Z" fill="url(#geometric-rim)" stroke="#70561C" stroke-width="1"/>
    <circle cx="756" cy="99.5" r="2" fill="#FFF8DC"/>
  </g>
</svg>`
  },
  {
    id: 'crystal-square',
    category: 'Square',
    name: 'Crystal Clear Acetate Square',
    subtitle: 'Translucent Champagne Optical',
    description: 'Frame asetat bening bernuansa crystal champagne yang sangat populer, memperlihatkan inti kawat metal di engsel, ringan dan modern.',
    colorName: 'Crystal Champagne & Silver',
    defaultFrameHex: '#DCD2C0',
    materialStyle: 'acetate',
    frameWidth: 800,
    frameHeight: 360,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.39,
    hingeYRatio: 0.22,
    hingeInsetRatio: 0.042,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360" width="800" height="360">
  <defs>
    <linearGradient id="crystal-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F7F3EB"/>
      <stop offset="50%" stop-color="#DDD3C2"/>
      <stop offset="100%" stop-color="#BFB39E"/>
    </linearGradient>
    <linearGradient id="crystal-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.08"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <linearGradient id="silver-core" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#B0B8BF"/>
      <stop offset="50%" stop-color="#F4F6F7"/>
      <stop offset="100%" stop-color="#8A949C"/>
    </linearGradient>
    <clipPath id="cr-left-clip">
      <path d="M 86 78 C 148 68 254 68 318 76 C 334 80 342 96 341 128 L 335 232 C 332 276 300 296 244 298 L 138 298 C 88 294 70 264 68 216 L 68 118 C 68 92 74 82 86 78 Z"/>
    </clipPath>
    <clipPath id="cr-right-clip">
      <path d="M 714 78 C 652 68 546 68 482 76 C 466 80 458 96 459 128 L 465 232 C 468 276 500 296 556 298 L 662 298 C 712 294 730 264 732 216 L 732 118 C 732 92 726 82 714 78 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Translucent Crystal Acetate Outer Frame -->
    <path data-crystal-rim="true" fill="url(#crystal-rim)" fill-opacity="0.58" fill-rule="evenodd" stroke="#ACA08D" stroke-width="2.2" stroke-linejoin="round"
          d="M 46 66
             C 100 52 256 50 328 60
             C 348 64 358 74 366 78
             Q 400 72 434 78
             C 442 74 452 64 472 60
             C 544 50 700 52 754 66
             L 764 74 L 762 92 L 750 96
             L 746 220 C 742 284 708 314 646 314
             L 550 314 C 482 312 448 272 444 218
             L 440 128 C 438 110 432 100 418 96
             Q 400 92 382 96
             C 368 100 362 110 360 128
             L 356 218 C 352 272 318 312 250 314
             L 154 314 C 92 314 58 284 54 220
             L 50 96 L 38 92 L 36 74 Z
             M 86 78 C 74 82 68 92 68 118 L 68 216 C 70 264 88 294 138 298 L 244 298 C 300 296 332 276 335 232 L 341 128 C 342 96 334 80 318 76 C 254 68 148 68 86 78 Z
             M 714 78 C 652 68 546 68 482 76 C 466 80 458 96 459 128 L 465 232 C 468 276 500 296 556 298 L 662 298 C 712 294 730 264 732 216 L 732 118 C 732 92 726 82 714 78 Z"/>

    <!-- Glossy Acetate Inner Highlight -->
    <path d="M 74 63 C 148 54 256 54 326 64" fill="none" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M 726 63 C 652 54 544 54 474 64" fill="none" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="2.4" stroke-linecap="round"/>

    <!-- Visible Silver Hinge Plates Inside Translucent Acetate -->
    <rect x="34" y="75" width="24" height="10" rx="3" fill="url(#silver-core)" stroke="#7F8C8D" stroke-width="0.9"/>
    <circle cx="42" cy="80" r="1.8" fill="#5D6D7E"/>
    <circle cx="50" cy="80" r="1.8" fill="#5D6D7E"/>
    <rect x="742" y="75" width="24" height="10" rx="3" fill="url(#silver-core)" stroke="#7F8C8D" stroke-width="0.9"/>
    <circle cx="758" cy="80" r="1.8" fill="#5D6D7E"/>
    <circle cx="750" cy="80" r="1.8" fill="#5D6D7E"/>

    <!-- Clear Optical Lenses -->
    <path d="M 86 78 C 148 68 254 68 318 76 C 334 80 342 96 341 128 L 335 232 C 332 276 300 296 244 298 L 138 298 C 88 294 70 264 68 216 L 68 118 C 68 92 74 82 86 78 Z"
          fill="url(#crystal-lens)" stroke="#8F8372" stroke-width="1.2" stroke-opacity="0.35"/>
    <path d="M 714 78 C 652 68 546 68 482 76 C 466 80 458 96 459 128 L 465 232 C 468 276 500 296 556 298 L 662 298 C 712 294 730 264 732 216 L 732 118 C 732 92 726 82 714 78 Z"
          fill="url(#crystal-lens)" stroke="#8F8372" stroke-width="1.2" stroke-opacity="0.35"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#cr-left-clip)">
      <polygon points="110,60 156,60 96,304 68,304" fill="#FFFFFF" fill-opacity="0.15"/>
      <polygon points="170,60 186,60 126,304 110,304" fill="#FFFFFF" fill-opacity="0.08"/>
    </g>
    <g clip-path="url(#cr-right-clip)">
      <polygon points="494,60 540,60 480,304 452,304" fill="#FFFFFF" fill-opacity="0.15"/>
      <polygon points="554,60 570,60 510,304 494,304" fill="#FFFFFF" fill-opacity="0.08"/>
    </g>
  </g>
</svg>`
  },
  {
    id: 'cateye-noir',
    category: 'Cat-eye',
    name: 'Noir Sleek Cat-Eye',
    subtitle: 'Contemporary Upswept Optical',
    description: 'Siluet cat-eye ramping kontemporer dengan sudut luar terangkat elegan, rim tipis modern, rivet pin metalik, dan lensa optik bening.',
    colorName: 'Obsidian Black & Gold',
    defaultFrameHex: '#1F1E1E',
    materialStyle: 'acetate',
    frameWidth: 800,
    frameHeight: 335,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.42,
    hingeYRatio: 0.23,
    hingeInsetRatio: 0.04,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 335" width="800" height="335">
  <defs>
    <linearGradient id="cateye-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#383635"/>
      <stop offset="50%" stop-color="#1E1E1E"/>
      <stop offset="100%" stop-color="#0D0D0D"/>
    </linearGradient>
    <linearGradient id="cateye-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <linearGradient id="ce-gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3D97D"/>
      <stop offset="50%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#8F6D18"/>
    </linearGradient>
    <clipPath id="cen-left-clip">
      <path d="M 74 82 C 142 74 258 76 320 92 C 338 97 344 118 340 156 C 332 222 296 270 226 276 C 148 282 88 242 72 162 C 66 126 64 88 74 82 Z"/>
    </clipPath>
    <clipPath id="cen-right-clip">
      <path d="M 726 82 C 658 74 542 76 480 92 C 462 97 456 118 460 156 C 468 222 504 270 574 276 C 652 282 712 242 728 162 C 734 126 736 88 726 82 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Sleek Modern Cat-Eye Rim (Even-odd silhouette) -->
    <path fill="url(#cateye-rim)" fill-rule="evenodd" stroke="#090909" stroke-width="2.2" stroke-linejoin="round"
          d="M 28 60
             C 96 52 250 56 332 76
             C 348 80 356 88 364 90
             Q 400 84 436 90
             C 444 88 452 80 468 76
             C 550 56 704 52 772 60
             L 774 78 L 748 86
             C 748 134 736 184 716 226
             C 686 280 626 298 566 292
             C 492 284 452 224 444 152
             C 442 128 436 112 420 108
             Q 400 102 380 108
             C 364 112 358 128 356 152
             C 348 224 308 284 234 292
             C 174 298 114 280 84 226
             C 64 184 52 134 52 86
             L 26 78 Z
             M 74 82 C 64 88 66 126 72 162 C 88 242 148 282 226 276 C 296 270 332 222 340 156 C 344 118 338 97 320 92 C 258 76 142 74 74 82 Z
             M 726 82 C 658 74 542 76 480 92 C 462 97 456 118 460 156 C 468 222 504 270 574 276 C 652 282 712 242 728 162 C 734 126 736 88 726 82 Z"/>

    <!-- Top Edge Specular Bevel -->
    <path d="M 48 64 C 138 56 254 62 332 80" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M 752 64 C 662 56 546 62 468 80" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Integrated Nasal Pads -->
    <path d="M 353 128 C 362 134 364 152 358 162 C 353 166 348 158 348 144 Z" fill="url(#cateye-rim)" fill-opacity="0.45"/>
    <path d="M 447 128 C 438 134 436 152 442 162 C 447 166 452 158 452 144 Z" fill="url(#cateye-rim)" fill-opacity="0.45"/>

    <!-- Clear Optical Lenses -->
    <path d="M 74 82 C 142 74 258 76 320 92 C 338 97 344 118 340 156 C 332 222 296 270 226 276 C 148 282 88 242 72 162 C 66 126 64 88 74 82 Z"
          fill="url(#cateye-lens)" stroke="#111111" stroke-width="1.4" stroke-opacity="0.32"/>
    <path d="M 726 82 C 658 74 542 76 480 92 C 462 97 456 118 460 156 C 468 222 504 270 574 276 C 652 282 712 242 728 162 C 734 126 736 88 726 82 Z"
          fill="url(#cateye-lens)" stroke="#111111" stroke-width="1.4" stroke-opacity="0.32"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#cen-left-clip)">
      <polygon points="104,68 148,68 90,282 62,282" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="162,68 178,68 120,282 104,282" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#cen-right-clip)">
      <polygon points="492,68 536,68 478,282 450,282" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="550,68 566,68 508,282 492,282" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Twin Gold Rivet Details -->
    <circle cx="38" cy="70" r="2.3" fill="url(#ce-gold)"/>
    <circle cx="48" cy="70" r="2.3" fill="url(#ce-gold)"/>
    <circle cx="762" cy="70" r="2.3" fill="url(#ce-gold)"/>
    <circle cx="752" cy="70" r="2.3" fill="url(#ce-gold)"/>
  </g>
</svg>`
  },
  {
    id: 'halfrim-tokyo',
    category: 'Oval',
    name: 'Tokyo Minimalist Half-Rim',
    subtitle: 'Featherlight Rose Gold Nylor',
    description: 'Desain setengah bingkai (half-rim) ultra-ringan ala optik Tokyo dengan garis alis rose gold tipis, kawat nilon bawah nyaris tak terlihat, dan lensa bening.',
    colorName: 'Brushed Rose Gold',
    defaultFrameHex: '#B76E79',
    materialStyle: 'metal',
    frameWidth: 800,
    frameHeight: 350,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.41,
    hingeYRatio: 0.26,
    hingeInsetRatio: 0.045,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 350" width="800" height="350">
  <defs>
    <linearGradient id="halfrim-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#D99BA5"/>
      <stop offset="50%" stop-color="#B76E79"/>
      <stop offset="100%" stop-color="#7D434C"/>
    </linearGradient>
    <linearGradient id="halfrim-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <clipPath id="hr-left-clip">
      <path d="M 76 112 C 88 70 154 62 222 62 C 296 62 338 82 342 126 C 344 198 308 282 224 286 C 134 290 74 236 70 158 C 69 138 71 122 76 112 Z"/>
    </clipPath>
    <clipPath id="hr-right-clip">
      <path d="M 724 112 C 712 70 646 62 578 62 C 504 62 462 82 458 126 C 456 198 492 282 576 286 C 666 290 726 236 730 158 C 731 138 729 122 724 112 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Delicate Arched Metal Bridge -->
    <path d="M 338 110 Q 400 84 462 110" fill="none" stroke="url(#halfrim-rim)" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M 346 107 Q 400 86 454 107" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round"/>

    <!-- Nose Pad Arms & Translucent Silicone Pads -->
    <path d="M 346 122 Q 370 134 370 160" fill="none" stroke="url(#halfrim-rim)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="372" cy="162" rx="5.2" ry="10" transform="rotate(-10 372 162)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#halfrim-rim)" stroke-width="1.1"/>
    <path d="M 454 122 Q 430 134 430 160" fill="none" stroke="url(#halfrim-rim)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="428" cy="162" rx="5.2" ry="10" transform="rotate(10 428 162)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#halfrim-rim)" stroke-width="1.1"/>

    <!-- Clear Optical Lenses with Thin Nylon Lower Edge -->
    <path d="M 76 112 C 88 70 154 62 222 62 C 296 62 338 82 342 126 C 344 198 308 282 224 286 C 134 290 74 236 70 158 C 69 138 71 122 76 112 Z"
          fill="url(#halfrim-lens)" stroke="#8C969E" stroke-width="1.6" stroke-opacity="0.42"/>
    <path d="M 724 112 C 712 70 646 62 578 62 C 504 62 462 82 458 126 C 456 198 492 282 576 286 C 666 290 726 236 730 158 C 731 138 729 122 724 112 Z"
          fill="url(#halfrim-lens)" stroke="#8C969E" stroke-width="1.6" stroke-opacity="0.42"/>

    <!-- Upper Half-Rim Metal Brow Arcs -->
    <path d="M 68 134 C 72 74 148 58 222 58 C 298 58 338 78 343 122"
          fill="none" stroke="url(#halfrim-rim)" stroke-width="8" stroke-linecap="round"/>
    <path d="M 732 134 C 728 74 652 58 578 58 C 502 58 462 78 457 122"
          fill="none" stroke="url(#halfrim-rim)" stroke-width="8" stroke-linecap="round"/>

    <!-- Specular Top Metal Sheen -->
    <path d="M 86 96 C 122 66 176 60 226 60" fill="none" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M 714 96 C 678 66 624 60 574 60" fill="none" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="1.4" stroke-linecap="round"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#hr-left-clip)">
      <polygon points="108,56 150,56 92,292 66,292" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="164,56 178,56 120,292 106,292" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#hr-right-clip)">
      <polygon points="494,56 536,56 478,292 452,292" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="550,56 564,56 506,292 492,292" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Minimalist Endpieces -->
    <path d="M 32 88 L 70 88 L 70 98 L 34 98 Z" fill="url(#halfrim-rim)" stroke="#63323A" stroke-width="1"/>
    <path d="M 768 88 L 730 88 L 730 98 L 766 98 Z" fill="url(#halfrim-rim)" stroke="#63323A" stroke-width="1"/>
  </g>
</svg>`
  },
  {
    id: 'rectangle-urban',
    category: 'Square',
    name: 'Urban Retro Narrow Rectangle',
    subtitle: 'Modern Y2K Slim Silhouette',
    description: 'Frame persegi panjang ramping bergaya urban modern dengan sudut bevel halus, pin silver ganda pada engsel, dan lensa optik jernih.',
    colorName: 'Deep Obsidian & Silver',
    defaultFrameHex: '#1A1A1A',
    materialStyle: 'acetate',
    frameWidth: 800,
    frameHeight: 280,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.45,
    hingeYRatio: 0.28,
    hingeInsetRatio: 0.04,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 280" width="800" height="280">
  <defs>
    <linearGradient id="rect-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#363636"/>
      <stop offset="50%" stop-color="#1A1A1A"/>
      <stop offset="100%" stop-color="#0B0B0B"/>
    </linearGradient>
    <linearGradient id="rect-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <linearGradient id="rect-silver" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#B0B8BF"/>
      <stop offset="50%" stop-color="#F4F6F7"/>
      <stop offset="100%" stop-color="#7D8790"/>
    </linearGradient>
    <clipPath id="rc-left-clip">
      <rect x="70" y="70" width="272" height="148" rx="22" ry="22"/>
    </clipPath>
    <clipPath id="rc-right-clip">
      <rect x="458" y="70" width="272" height="148" rx="22" ry="22"/>
    </clipPath>
  </defs>

  <g>
    <!-- Narrow Architectural Frame Rim -->
    <path fill="url(#rect-rim)" fill-rule="evenodd" stroke="#080808" stroke-width="2.2" stroke-linejoin="round"
          d="M 46 56
             L 338 56
             C 354 58 362 70 370 76
             Q 400 72 430 76
             C 438 70 446 58 462 56
             L 754 56
             L 764 66 L 762 84 L 748 88
             L 748 198 C 748 222 728 236 702 236
             L 492 236 C 462 236 444 218 442 188
             L 440 120 C 438 104 432 94 418 92
             Q 400 89 382 92
             C 368 94 362 104 360 120
             L 358 188 C 356 218 338 236 308 236
             L 98 236 C 72 236 52 222 52 198
             L 52 88 L 38 84 L 36 66 Z
             M 92 70 L 320 70 C 334 70 342 80 342 94 L 342 196 C 342 210 332 218 318 218 L 94 218 C 78 218 70 208 70 194 L 70 92 C 70 78 78 70 92 70 Z
             M 480 70 L 708 70 C 722 70 730 78 730 92 L 730 194 C 730 208 722 218 706 218 L 482 218 C 468 218 458 210 458 196 L 458 94 C 458 80 466 70 480 70 Z"/>

    <!-- Top Bevel Highlight -->
    <path d="M 68 61 L 332 61" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M 468 61 L 732 61" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Clear Optical Lenses -->
    <rect x="70" y="70" width="272" height="148" rx="22" ry="22" fill="url(#rect-lens)" stroke="#111111" stroke-width="1.4" stroke-opacity="0.32"/>
    <rect x="458" y="70" width="272" height="148" rx="22" ry="22" fill="url(#rect-lens)" stroke="#111111" stroke-width="1.4" stroke-opacity="0.32"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#rc-left-clip)">
      <polygon points="108,64 152,64 102,224 72,224" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="166,64 182,64 132,224 116,224" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#rc-right-clip)">
      <polygon points="496,64 540,64 490,224 460,224" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="554,64 570,64 520,224 504,224" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Silver Double-Dot Hinge Pins -->
    <circle cx="42" cy="75" r="2.3" fill="url(#rect-silver)"/>
    <circle cx="51" cy="75" r="2.3" fill="url(#rect-silver)"/>
    <circle cx="758" cy="75" r="2.3" fill="url(#rect-silver)"/>
    <circle cx="749" cy="75" r="2.3" fill="url(#rect-silver)"/>
  </g>
</svg>`
  },
  {
    id: 'browline-neoclassic',
    category: 'Aviator',
    name: 'Neo-Classic Slim Browline',
    subtitle: 'Modern Hybrid Clubmaster',
    description: 'Perpaduan garis alis asetat ramping di bagian atas dan rim metal emas tipis di bawah, dilengkapi nose pads ergonomis dan lensa bening.',
    colorName: 'Espresso Brow & Brushed Gold',
    defaultFrameHex: '#422619',
    materialStyle: 'metal',
    frameWidth: 800,
    frameHeight: 355,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.40,
    hingeYRatio: 0.22,
    hingeInsetRatio: 0.042,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 355" width="800" height="355">
  <defs>
    <linearGradient id="browline-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#693E28"/>
      <stop offset="50%" stop-color="#422619"/>
      <stop offset="100%" stop-color="#21120B"/>
    </linearGradient>
    <linearGradient id="browline-gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#EDD282"/>
      <stop offset="50%" stop-color="#C8A245"/>
      <stop offset="100%" stop-color="#876A1F"/>
    </linearGradient>
    <linearGradient id="browline-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <clipPath id="bl-left-clip">
      <path d="M 80 78 C 145 66 254 66 320 78 C 338 82 344 100 342 136 C 336 218 300 284 226 294 C 148 302 82 264 72 182 C 68 134 68 88 80 78 Z"/>
    </clipPath>
    <clipPath id="bl-right-clip">
      <path d="M 720 78 C 655 66 546 66 480 78 C 462 82 456 100 458 136 C 464 218 500 284 574 294 C 652 302 718 264 728 182 C 732 134 732 88 720 78 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Gold Metal Nose Bridge -->
    <path d="M 340 100 Q 400 76 460 100" fill="none" stroke="url(#browline-gold)" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M 348 97 Q 400 78 452 97" fill="none" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.4" stroke-linecap="round"/>

    <!-- Nose Pad Arms & Translucent Silicone Pads -->
    <path d="M 346 116 Q 370 130 370 156" fill="none" stroke="url(#browline-gold)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="372" cy="158" rx="5.2" ry="10" transform="rotate(-10 372 158)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#browline-gold)" stroke-width="1.1"/>
    <path d="M 454 116 Q 430 130 430 156" fill="none" stroke="url(#browline-gold)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="428" cy="158" rx="5.2" ry="10" transform="rotate(10 428 158)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#browline-gold)" stroke-width="1.1"/>

    <!-- Thin Gold Lower Metal Rims + Clear Lenses -->
    <path d="M 80 78 C 145 66 254 66 320 78 C 338 82 344 100 342 136 C 336 218 300 284 226 294 C 148 302 82 264 72 182 C 68 134 68 88 80 78 Z"
          fill="url(#browline-lens)" stroke="url(#browline-gold)" stroke-width="6"/>
    <path d="M 720 78 C 655 66 546 66 480 78 C 462 82 456 100 458 136 C 464 218 500 284 574 294 C 652 302 718 264 728 182 C 732 134 732 88 720 78 Z"
          fill="url(#browline-lens)" stroke="url(#browline-gold)" stroke-width="6"/>

    <!-- Slim Acetate Upper Browline Bars -->
    <path d="M 40 66 C 108 46 266 46 338 68 C 350 72 354 84 352 102 L 336 100 C 334 86 328 80 314 76 C 246 64 134 64 80 78 C 72 82 70 96 72 118 L 56 118 L 54 90 L 38 84 Z"
          fill="url(#browline-rim)" stroke="#1D0F09" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 760 66 C 692 46 534 46 462 68 C 450 72 446 84 448 102 L 464 100 C 466 86 472 80 486 76 C 554 64 666 64 720 78 C 728 82 730 96 728 118 L 744 118 L 746 90 L 762 84 Z"
          fill="url(#browline-rim)" stroke="#1D0F09" stroke-width="1.8" stroke-linejoin="round"/>

    <!-- Top Browline Specular Sheen -->
    <path d="M 74 61 C 148 50 258 52 328 66" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M 726 61 C 652 50 542 52 472 66" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#bl-left-clip)">
      <polygon points="108,60 150,60 92,298 66,298" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="164,60 178,60 120,298 106,298" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#bl-right-clip)">
      <polygon points="494,60 536,60 478,298 452,298" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="550,60 564,60 506,298 492,298" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Gold Endpiece Rivets -->
    <circle cx="48" cy="75" r="2.2" fill="url(#browline-gold)"/>
    <circle cx="57" cy="75" r="2.2" fill="url(#browline-gold)"/>
    <circle cx="752" cy="75" r="2.2" fill="url(#browline-gold)"/>
    <circle cx="743" cy="75" r="2.2" fill="url(#browline-gold)"/>
  </g>
</svg>`
  },
  {
    id: 'aviator-milan',
    category: 'Aviator',
    name: 'Milan Slim-Wire Optical Aviator',
    subtitle: 'Featherlight Double-Bridge Clear',
    description: 'Interpretasi optik modern dari gaya aviator klasik dengan kawat baja tipis, double-bridge elegan, nose pads silikon, dan lensa bening.',
    colorName: 'Brushed Gold Wire',
    defaultFrameHex: '#C5A052',
    materialStyle: 'metal',
    frameWidth: 800,
    frameHeight: 365,
    bridgeOffsetRatio: 0,
    lensSpanRatio: 0.465,
    opticalCenterYRatio: 0.41,
    hingeYRatio: 0.27,
    hingeInsetRatio: 0.046,
    svgString: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 365" width="800" height="365">
  <defs>
    <linearGradient id="aviator-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ECD080"/>
      <stop offset="50%" stop-color="#C5A052"/>
      <stop offset="100%" stop-color="#876A28"/>
    </linearGradient>
    <linearGradient id="aviator-lens" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F8FAFC" stop-opacity="0.09"/>
      <stop offset="60%" stop-color="#EDF2F7" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.03"/>
    </linearGradient>
    <clipPath id="avm-left-clip">
      <path d="M 342 126 C 342 74 298 64 212 64 C 118 64 72 86 68 140 C 64 226 122 308 208 308 C 296 308 342 230 342 126 Z"/>
    </clipPath>
    <clipPath id="avm-right-clip">
      <path d="M 458 126 C 458 74 502 64 588 64 C 682 64 728 86 732 140 C 736 226 678 308 592 308 C 504 308 458 230 458 126 Z"/>
    </clipPath>
  </defs>

  <g>
    <!-- Slim Double Bridge -->
    <path d="M 314 70 L 486 70" stroke="url(#aviator-rim)" stroke-width="5" stroke-linecap="round"/>
    <path d="M 338 112 Q 400 88 462 112" fill="none" stroke="url(#aviator-rim)" stroke-width="5.5" stroke-linecap="round"/>

    <!-- Nose Pad Arms & Translucent Silicone Pads -->
    <path d="M 346 130 Q 370 144 370 170" fill="none" stroke="url(#aviator-rim)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="372" cy="172" rx="5.2" ry="10" transform="rotate(-10 372 172)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#aviator-rim)" stroke-width="1.1"/>
    <path d="M 454 130 Q 430 144 430 170" fill="none" stroke="url(#aviator-rim)" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="428" cy="172" rx="5.2" ry="10" transform="rotate(10 428 172)" fill="#F7F9FA" fill-opacity="0.72" stroke="url(#aviator-rim)" stroke-width="1.1"/>

    <!-- Thin Titanium Teardrop Rims & Clear Lenses -->
    <path d="M 342 126 C 342 74 298 64 212 64 C 118 64 72 86 68 140 C 64 226 122 308 208 308 C 296 308 342 230 342 126 Z"
          fill="url(#aviator-lens)" stroke="url(#aviator-rim)" stroke-width="6.5" stroke-linejoin="round"/>
    <path d="M 458 126 C 458 74 502 64 588 64 C 682 64 728 86 732 140 C 736 226 678 308 592 308 C 504 308 458 230 458 126 Z"
          fill="url(#aviator-lens)" stroke="url(#aviator-rim)" stroke-width="6.5" stroke-linejoin="round"/>

    <!-- Soft Diagonal Optical Glass Glare -->
    <g clip-path="url(#avm-left-clip)">
      <polygon points="108,58 152,58 92,312 64,312" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="166,58 182,58 122,312 106,312" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>
    <g clip-path="url(#avm-right-clip)">
      <polygon points="494,58 538,58 478,312 450,312" fill="#FFFFFF" fill-opacity="0.14"/>
      <polygon points="552,58 568,58 508,312 492,312" fill="#FFFFFF" fill-opacity="0.07"/>
    </g>

    <!-- Endpiece Hinges -->
    <path d="M 32 94 L 72 94 L 72 104 L 34 103 Z" fill="url(#aviator-rim)" stroke="#70561C" stroke-width="1"/>
    <path d="M 768 94 L 728 94 L 728 104 L 766 103 Z" fill="url(#aviator-rim)" stroke="#70561C" stroke-width="1"/>
  </g>
</svg>`
  }
];
