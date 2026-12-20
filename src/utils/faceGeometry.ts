// src/utils/faceGeometry.ts

import { FaceShapeType } from '@/data/eyewearData';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z?: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface HeadPose {
  rollRad: number;
  yawRad: number;
  pitchRad: number;
  rollDeg: number;
  yawDeg: number;
  pitchDeg: number;
}

export interface FaceQualityStatus {
  isFrontal: boolean;
  isTilted: boolean;
  poseWarning: string | null;
  lightingStatus: 'good' | 'low' | 'overexposed';
  avgLuminance: number;
  lightingWarning: string | null;
}

export interface FaceMetrics {
  // Normalized (tilt-compensated) distances used for shape classification
  faceHeight: number;       // Landmark 10 to 152 (P), pitch-normalized
  foreheadWidth: number;    // Landmark 103 to 332 (L_dahi), yaw-normalized
  cheekboneWidth: number;   // Landmark 234 to 454 (L_pipi), yaw-normalized
  jawWidth: number;         // Landmark 172 to 397 (L_rahang), yaw-normalized
  jawAngleDeg: number;      // Average gonial/jaw angle in degrees

  // Raw 2D pixel distances for Canvas Try-On rendering
  rawCheekboneWidth: number;
  ipdPx: number;            // Inter-Pupillary Distance in 2D pixels
  ipdNormalized: number;    // Yaw-normalized IPD
  templeSpanPx: number;     // Distance between upper ear/temple 127 and 356

  // Geometric Ratios (tilt-normalized)
  lengthToWidthRatio: number;    // P / L_pipi
  jawToCheekRatio: number;       // L_rahang / L_pipi
  foreheadToCheekRatio: number;  // L_dahi / L_pipi
  foreheadToJawRatio: number;    // L_dahi / L_rahang

  // Head pose & quality
  pose: HeadPose;
  isFrontalForClassification: boolean;

  // Coordinate reference points for Try-On & Face Mesh
  points: {
    foreheadTop: Point2D;     // 10
    chinBottom: Point2D;      // 152
    templeLeft: Point2D;      // 103
    templeRight: Point2D;     // 332
    cheekLeft: Point2D;       // 234
    cheekRight: Point2D;      // 454
    jawLeft: Point2D;         // 172
    jawRight: Point2D;        // 397
    jawUpperLeft: Point2D;    // 132
    jawUpperRight: Point2D;   // 361
    chinLeft: Point2D;        // 149
    chinRight: Point2D;       // 378
    eyeLeftOuter: Point2D;    // 33
    eyeLeftInner: Point2D;    // 133
    eyeRightInner: Point2D;   // 362
    eyeRightOuter: Point2D;   // 263
    pupilLeft: Point2D;       // 468 (or eye center fallback)
    pupilRight: Point2D;      // 473 (or eye center fallback)
    noseBridge: Point2D;      // 168 (upper nose bridge / sellion)
    noseBridgeMid: Point2D;   // 6 (bony nasal bridge rest)
    noseTip: Point2D;         // 1
    earLeft: Point2D;         // 127 (temple/ear side boundary)
    earRight: Point2D;        // 356 (temple/ear side boundary)
  };

  // Image dimensions
  imageWidth: number;
  imageHeight: number;
}

export interface ClassificationResult {
  shape: FaceShapeType;
  confidence: number; // 78% - 96%
  primaryRuleMatched: string;
  ratios: {
    lengthToWidth: number;
    jawToCheek: number;
    foreheadToCheek: number;
    foreheadToJaw: number;
    jawAngleDeg: number;
  };
  metrics: FaceMetrics;
  allCandidates: Array<{
    shape: FaceShapeType;
    score: number;
    confidence: number;
  }>;
}

export interface StabilizedClassificationState {
  result: ClassificationResult;
  isStabilized: boolean;
  bufferCount: number;
  windowSize: number;
  stabilityPercent: number;
}

// MediaPipe Landmark Index Constants
export const LANDMARK_INDEX = {
  FOREHEAD_TOP: 10,
  CHIN_BOTTOM: 152,
  TEMPLE_LEFT: 103,
  TEMPLE_RIGHT: 332,
  CHEEK_LEFT: 234,
  CHEEK_RIGHT: 454,
  JAW_LEFT: 172,
  JAW_RIGHT: 397,
  JAW_UPPER_LEFT: 132,
  JAW_UPPER_RIGHT: 361,
  CHIN_LEFT: 149,
  CHIN_RIGHT: 378,
  EYE_LEFT_OUTER: 33,
  EYE_LEFT_INNER: 133,
  EYE_RIGHT_INNER: 362,
  EYE_RIGHT_OUTER: 263,
  PUPIL_LEFT: 468,
  PUPIL_RIGHT: 473,
  NOSE_BRIDGE: 168,
  NOSE_BRIDGE_MID: 6,
  NOSE_TIP: 1,
  EAR_LEFT: 127,
  EAR_RIGHT: 356,
} as const;

/**
 * Rumus Jarak Euclidean 2D:
 * d(A, B) = sqrt((x_B - x_A)^2 + (y_B - y_A)^2)
 */
export function calculateEuclideanDistance(p1: Point2D, p2: Point2D): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Menghitung sudut (dalam derajat) pada titik vertex B yang dibentuk oleh segmen A-B dan C-B.
 */
export function calculateAngleDegrees(a: Point2D, vertex: Point2D, c: Point2D): number {
  const v1x = a.x - vertex.x;
  const v1y = a.y - vertex.y;
  const v2x = c.x - vertex.x;
  const v2y = c.y - vertex.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1e-5 || mag2 < 1e-5) return 130;

  const cosTheta = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

/**
 * Memutar titik 2D mengelilingi titik pusat sebesar sudut radian untuk normalisasi roll kepala.
 */
function rotatePoint(p: Point2D, origin: Point2D, angleRad: number): Point2D {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

/**
 * Ekstraksi koordinat piksel, estimasi pose kepala 3D (roll/yaw/pitch),
 * normalisasi kemiringan, sudut rahang, dan metrik rasio geometri dari MediaPipe Landmarks.
 */
export function extractFaceMetrics(
  landmarks: NormalizedLandmark[],
  width: number,
  height: number
): FaceMetrics {
  const getPixelCoord = (idx: number): Point2D & { z: number; hasZ: boolean } => {
    const lm = landmarks[idx];
    if (!lm) {
      throw new Error(`Landmark index ${idx} tidak ditemukan.`);
    }
    return {
      x: lm.x * width,
      y: lm.y * height,
      z: typeof lm.z === 'number' ? lm.z * width : 0,
      hasZ: typeof lm.z === 'number',
    };
  };

  const getOptionalCoord = (idx: number, fallback: Point2D & { z: number; hasZ: boolean }) => {
    const lm = landmarks[idx];
    if (!lm) return fallback;
    return {
      x: lm.x * width,
      y: lm.y * height,
      z: typeof lm.z === 'number' ? lm.z * width : fallback.z,
      hasZ: typeof lm.z === 'number',
    };
  };

  const foreheadTop = getPixelCoord(LANDMARK_INDEX.FOREHEAD_TOP);
  const chinBottom = getPixelCoord(LANDMARK_INDEX.CHIN_BOTTOM);
  const templeLeft = getPixelCoord(LANDMARK_INDEX.TEMPLE_LEFT);
  const templeRight = getPixelCoord(LANDMARK_INDEX.TEMPLE_RIGHT);
  const cheekLeft = getPixelCoord(LANDMARK_INDEX.CHEEK_LEFT);
  const cheekRight = getPixelCoord(LANDMARK_INDEX.CHEEK_RIGHT);
  const jawLeft = getPixelCoord(LANDMARK_INDEX.JAW_LEFT);
  const jawRight = getPixelCoord(LANDMARK_INDEX.JAW_RIGHT);
  const jawUpperLeft = getOptionalCoord(LANDMARK_INDEX.JAW_UPPER_LEFT, cheekLeft);
  const jawUpperRight = getOptionalCoord(LANDMARK_INDEX.JAW_UPPER_RIGHT, cheekRight);
  const chinLeft = getOptionalCoord(LANDMARK_INDEX.CHIN_LEFT, chinBottom);
  const chinRight = getOptionalCoord(LANDMARK_INDEX.CHIN_RIGHT, chinBottom);

  const eyeLeftOuter = getPixelCoord(LANDMARK_INDEX.EYE_LEFT_OUTER);
  const eyeLeftInner = getOptionalCoord(LANDMARK_INDEX.EYE_LEFT_INNER, eyeLeftOuter);
  const eyeRightOuter = getPixelCoord(LANDMARK_INDEX.EYE_RIGHT_OUTER);
  const eyeRightInner = getOptionalCoord(LANDMARK_INDEX.EYE_RIGHT_INNER, eyeRightOuter);

  const eyeLeftMid = {
    x: (eyeLeftOuter.x + eyeLeftInner.x) / 2,
    y: (eyeLeftOuter.y + eyeLeftInner.y) / 2,
    z: (eyeLeftOuter.z + eyeLeftInner.z) / 2,
    hasZ: eyeLeftOuter.hasZ,
  };
  const eyeRightMid = {
    x: (eyeRightOuter.x + eyeRightInner.x) / 2,
    y: (eyeRightOuter.y + eyeRightInner.y) / 2,
    z: (eyeRightOuter.z + eyeRightInner.z) / 2,
    hasZ: eyeRightOuter.hasZ,
  };

  // Gunakan landmark iris 468 & 473 jika tersedia (model 478 titik), atau fallback midpoint sudut mata
  const pupilLeft = getOptionalCoord(LANDMARK_INDEX.PUPIL_LEFT, eyeLeftMid);
  const pupilRight = getOptionalCoord(LANDMARK_INDEX.PUPIL_RIGHT, eyeRightMid);

  const noseBridge = getPixelCoord(LANDMARK_INDEX.NOSE_BRIDGE);
  const noseBridgeMid = getOptionalCoord(LANDMARK_INDEX.NOSE_BRIDGE_MID, {
    x: noseBridge.x,
    y: noseBridge.y + Math.abs(eyeLeftMid.y - noseBridge.y) * 0.55,
    z: noseBridge.z,
    hasZ: noseBridge.hasZ,
  });
  const noseTip = getOptionalCoord(LANDMARK_INDEX.NOSE_TIP, noseBridgeMid);
  const earLeft = getOptionalCoord(LANDMARK_INDEX.EAR_LEFT, cheekLeft);
  const earRight = getOptionalCoord(LANDMARK_INDEX.EAR_RIGHT, cheekRight);

  // 1. Estimasi Pose Kepala (Roll, Yaw, Pitch)
  const rollRad = Math.atan2(pupilRight.y - pupilLeft.y, pupilRight.x - pupilLeft.x);

  const eyeMid = {
    x: (pupilLeft.x + pupilRight.x) / 2,
    y: (pupilLeft.y + pupilRight.y) / 2,
    z: (pupilLeft.z + pupilRight.z) / 2,
  };

  let yawRad = 0;
  let pitchRad = 0;
  const hasDepth = cheekLeft.hasZ && cheekRight.hasZ && (Math.abs(cheekLeft.z - cheekRight.z) > 1e-4 || Math.abs(chinBottom.z - eyeMid.z) > 1e-4);

  if (hasDepth) {
    // Yaw positif saat sisi kanan pemirsa (cheekRight) lebih dekat (z lebih kecil) -> hidung menghadap kiri pemirsa
    const dxCheek = Math.max(1, calculateEuclideanDistance(cheekLeft, cheekRight));
    const dzCheek = cheekLeft.z - cheekRight.z;
    const yawCheek = Math.atan2(dzCheek, dxCheek);

    const dxEye = Math.max(1, calculateEuclideanDistance(eyeLeftOuter, eyeRightOuter));
    const dzEye = eyeLeftOuter.z - eyeRightOuter.z;
    const yawEye = Math.atan2(dzEye, dxEye);

    yawRad = 0.6 * yawCheek + 0.4 * yawEye;

    // Pitch: gunakan bidang mata-ke-dagu karena dahi tiap orang memiliki kemiringan berbeda
    const eyeToChinDist = Math.max(1, calculateEuclideanDistance(eyeMid, chinBottom));
    const dzPitch = chinBottom.z - eyeMid.z;
    pitchRad = Math.atan2(dzPitch, eyeToChinDist);
  }

  // Clamp yaw & pitch agar normalisasi tidak membesar berlebihan saat menoleh ekstrem
  const cosYaw = Math.max(0.72, Math.cos(Math.min(Math.PI / 3, Math.abs(yawRad))));
  const cosPitch = Math.max(0.72, Math.cos(Math.min(Math.PI / 3, Math.abs(pitchRad))));

  // 2. Roll-Alignment sebelum pengukuran lebar & panjang anatomis wajah
  const alignedForeheadTop = rotatePoint(foreheadTop, noseBridge, -rollRad);
  const alignedChinBottom = rotatePoint(chinBottom, noseBridge, -rollRad);
  const alignedTempleLeft = rotatePoint(templeLeft, noseBridge, -rollRad);
  const alignedTempleRight = rotatePoint(templeRight, noseBridge, -rollRad);
  const alignedCheekLeft = rotatePoint(cheekLeft, noseBridge, -rollRad);
  const alignedCheekRight = rotatePoint(cheekRight, noseBridge, -rollRad);
  const alignedJawLeft = rotatePoint(jawLeft, noseBridge, -rollRad);
  const alignedJawRight = rotatePoint(jawRight, noseBridge, -rollRad);

  const rawFaceHeight = Math.abs(alignedChinBottom.y - alignedForeheadTop.y) || calculateEuclideanDistance(foreheadTop, chinBottom);
  const rawForeheadWidth = Math.abs(alignedTempleRight.x - alignedTempleLeft.x) || calculateEuclideanDistance(templeLeft, templeRight);
  const rawCheekboneWidth = Math.abs(alignedCheekRight.x - alignedCheekLeft.x) || calculateEuclideanDistance(cheekLeft, cheekRight);
  const rawJawWidth = Math.abs(alignedJawRight.x - alignedJawLeft.x) || calculateEuclideanDistance(jawLeft, jawRight);

  // Kompensasi Yaw (untuk lebar horizontal) & Pitch (untuk tinggi vertikal)
  const faceHeight = rawFaceHeight / cosPitch;
  const foreheadWidth = rawForeheadWidth / cosYaw;
  const cheekboneWidth = rawCheekboneWidth / cosYaw;
  const jawWidth = rawJawWidth / cosYaw;

  const ipdPx = calculateEuclideanDistance(pupilLeft, pupilRight);
  const ipdNormalized = ipdPx / cosYaw;
  const templeSpanPx = calculateEuclideanDistance(earLeft, earRight);

  // 3. Perhitungan Sudut Rahang (Jaw Angle / Gonial Angle)
  // Menggunakan proyeksi ternormalisasi agar sedikit yaw/pitch tidak mendistorsi sudut rahang
  const normPoint = (p: Point2D): Point2D => {
    const rot = rotatePoint(p, noseBridge, -rollRad);
    return {
      x: noseBridge.x + (rot.x - noseBridge.x) / cosYaw,
      y: noseBridge.y + (rot.y - noseBridge.y) / cosPitch,
    };
  };

  const leftJawAngle = calculateAngleDegrees(
    normPoint(jawUpperLeft),
    normPoint(jawLeft),
    normPoint(chinLeft)
  );
  const rightJawAngle = calculateAngleDegrees(
    normPoint(jawUpperRight),
    normPoint(jawRight),
    normPoint(chinRight)
  );
  const jawAngleDeg = parseFloat(((leftJawAngle + rightJawAngle) / 2).toFixed(1));

  // Mencegah pembagian dengan nol
  const safeCheekWidth = cheekboneWidth > 0 ? cheekboneWidth : 1;
  const safeJawWidth = jawWidth > 0 ? jawWidth : 1;

  const lengthToWidthRatio = faceHeight / safeCheekWidth;
  const jawToCheekRatio = jawWidth / safeCheekWidth;
  const foreheadToCheekRatio = foreheadWidth / safeCheekWidth;
  const foreheadToJawRatio = foreheadWidth / safeJawWidth;

  const rollDeg = parseFloat(((rollRad * 180) / Math.PI).toFixed(1));
  const yawDeg = parseFloat(((yawRad * 180) / Math.PI).toFixed(1));
  const pitchDeg = parseFloat(((pitchRad * 180) / Math.PI).toFixed(1));

  const isFrontalForClassification =
    Math.abs(rollDeg) <= 14 && Math.abs(yawDeg) <= 16 && Math.abs(pitchDeg) <= 18;

  return {
    faceHeight,
    foreheadWidth,
    cheekboneWidth,
    jawWidth,
    jawAngleDeg,
    rawCheekboneWidth,
    ipdPx,
    ipdNormalized,
    templeSpanPx,
    lengthToWidthRatio,
    jawToCheekRatio,
    foreheadToCheekRatio,
    foreheadToJawRatio,
    pose: {
      rollRad,
      yawRad,
      pitchRad,
      rollDeg,
      yawDeg,
      pitchDeg,
    },
    isFrontalForClassification,
    points: {
      foreheadTop: { x: foreheadTop.x, y: foreheadTop.y },
      chinBottom: { x: chinBottom.x, y: chinBottom.y },
      templeLeft: { x: templeLeft.x, y: templeLeft.y },
      templeRight: { x: templeRight.x, y: templeRight.y },
      cheekLeft: { x: cheekLeft.x, y: cheekLeft.y },
      cheekRight: { x: cheekRight.x, y: cheekRight.y },
      jawLeft: { x: jawLeft.x, y: jawLeft.y },
      jawRight: { x: jawRight.x, y: jawRight.y },
      jawUpperLeft: { x: jawUpperLeft.x, y: jawUpperLeft.y },
      jawUpperRight: { x: jawUpperRight.x, y: jawUpperRight.y },
      chinLeft: { x: chinLeft.x, y: chinLeft.y },
      chinRight: { x: chinRight.x, y: chinRight.y },
      eyeLeftOuter: { x: eyeLeftOuter.x, y: eyeLeftOuter.y },
      eyeLeftInner: { x: eyeLeftInner.x, y: eyeLeftInner.y },
      eyeRightInner: { x: eyeRightInner.x, y: eyeRightInner.y },
      eyeRightOuter: { x: eyeRightOuter.x, y: eyeRightOuter.y },
      pupilLeft: { x: pupilLeft.x, y: pupilLeft.y },
      pupilRight: { x: pupilRight.x, y: pupilRight.y },
      noseBridge: { x: noseBridge.x, y: noseBridge.y },
      noseBridgeMid: { x: noseBridgeMid.x, y: noseBridgeMid.y },
      noseTip: { x: noseTip.x, y: noseTip.y },
      earLeft: { x: earLeft.x, y: earLeft.y },
      earRight: { x: earRight.x, y: earRight.y },
    },
    imageWidth: width,
    imageHeight: height,
  };
}

/**
 * Centroid / nilai rasio ideal untuk 7 bentuk wajah (termasuk sudut rahang)
 */
interface ShapeCentroid {
  shape: FaceShapeType;
  ideal: {
    lengthToWidthRatio: number;
    jawToCheekRatio: number;
    foreheadToCheekRatio: number;
    foreheadToJawRatio: number;
    jawAngleDeg: number;
  };
  weights: {
    lengthToWidth: number;
    jawToCheek: number;
    foreheadToCheek: number;
    foreheadToJaw: number;
    jawAngle: number;
  };
}

const SHAPE_CENTROIDS: ShapeCentroid[] = [
  {
    shape: 'Oval',
    ideal: {
      lengthToWidthRatio: 1.35,
      jawToCheekRatio: 0.81,
      foreheadToCheekRatio: 0.85,
      foreheadToJawRatio: 1.05,
      jawAngleDeg: 134,
    },
    weights: { lengthToWidth: 1.25, jawToCheek: 1.0, foreheadToCheek: 0.8, foreheadToJaw: 0.8, jawAngle: 0.55 },
  },
  {
    shape: 'Oblong',
    ideal: {
      lengthToWidthRatio: 1.54,
      jawToCheekRatio: 0.84,
      foreheadToCheekRatio: 0.88,
      foreheadToJawRatio: 1.05,
      jawAngleDeg: 130,
    },
    weights: { lengthToWidth: 1.6, jawToCheek: 0.9, foreheadToCheek: 0.8, foreheadToJaw: 0.7, jawAngle: 0.5 },
  },
  {
    shape: 'Round',
    ideal: {
      lengthToWidthRatio: 1.12,
      jawToCheekRatio: 0.84,
      foreheadToCheekRatio: 0.84,
      foreheadToJawRatio: 1.0,
      jawAngleDeg: 139,
    },
    weights: { lengthToWidth: 1.45, jawToCheek: 1.1, foreheadToCheek: 0.7, foreheadToJaw: 0.7, jawAngle: 0.9 },
  },
  {
    shape: 'Square',
    ideal: {
      lengthToWidthRatio: 1.18,
      jawToCheekRatio: 0.94,
      foreheadToCheekRatio: 0.91,
      foreheadToJawRatio: 0.97,
      jawAngleDeg: 122,
    },
    weights: { lengthToWidth: 1.1, jawToCheek: 1.45, foreheadToCheek: 0.85, foreheadToJaw: 0.8, jawAngle: 1.1 },
  },
  {
    shape: 'Heart',
    ideal: {
      lengthToWidthRatio: 1.30,
      jawToCheekRatio: 0.73,
      foreheadToCheekRatio: 0.92,
      foreheadToJawRatio: 1.26,
      jawAngleDeg: 137,
    },
    weights: { lengthToWidth: 0.9, jawToCheek: 1.25, foreheadToCheek: 0.95, foreheadToJaw: 1.45, jawAngle: 0.5 },
  },
  {
    shape: 'Diamond',
    ideal: {
      lengthToWidthRatio: 1.36,
      jawToCheekRatio: 0.73,
      foreheadToCheekRatio: 0.75,
      foreheadToJawRatio: 1.03,
      jawAngleDeg: 136,
    },
    weights: { lengthToWidth: 0.9, jawToCheek: 1.3, foreheadToCheek: 1.45, foreheadToJaw: 0.8, jawAngle: 0.5 },
  },
  {
    shape: 'Triangle',
    ideal: {
      lengthToWidthRatio: 1.24,
      jawToCheekRatio: 0.96,
      foreheadToCheekRatio: 0.77,
      foreheadToJawRatio: 0.80,
      jawAngleDeg: 124,
    },
    weights: { lengthToWidth: 0.9, jawToCheek: 1.4, foreheadToCheek: 0.9, foreheadToJaw: 1.45, jawAngle: 0.6 },
  },
];

/**
 * Heuristic + Geometric Distance Classifier dengan dukungan sudut rahang & kategori Oblong.
 */
export function classifyFaceShape(metrics: FaceMetrics): ClassificationResult {
  const {
    lengthToWidthRatio,
    jawToCheekRatio,
    foreheadToCheekRatio,
    foreheadToJawRatio,
    jawAngleDeg,
  } = metrics;

  const ruleMatches: Array<{ shape: FaceShapeType; rule: string; priority: number }> = [];

  // 1. Diamond Face
  if (foreheadToCheekRatio < 0.83 && jawToCheekRatio < 0.81) {
    ruleMatches.push({
      shape: 'Diamond',
      rule: 'Tulang pipi dominan lebih lebar dari dahi (<0.83) dan rahang (<0.81)',
      priority: 10,
    });
  }

  // 2. Heart Face
  if (foreheadToJawRatio > 1.15 && jawToCheekRatio < 0.83) {
    ruleMatches.push({
      shape: 'Heart',
      rule: 'Dahi lebar terhadap rahang (>1.15) dan dagu menyempit (<0.83)',
      priority: 9,
    });
  }

  // 3. Triangle Face
  if (foreheadToJawRatio < 0.88 && jawToCheekRatio > 0.92) {
    ruleMatches.push({
      shape: 'Triangle',
      rule: 'Rahang lebih lebar dari dahi (<0.88) dan rahang dominan (>0.92)',
      priority: 8,
    });
  }

  // 4. Oblong Face (wajah memanjang dengan lebar dahi/pipi/rahang proporsional)
  if (lengthToWidthRatio >= 1.48 && jawToCheekRatio >= 0.77) {
    ruleMatches.push({
      shape: 'Oblong',
      rule: 'Panjang wajah memanjang dominan (>=1.48) dengan lebar dahi, pipi, dan rahang sejajar',
      priority: 8,
    });
  }

  // 5. Round Face (pendek/seimbang + sudut rahang melengkung lembut)
  if (
    lengthToWidthRatio < 1.22 &&
    jawToCheekRatio >= 0.79 &&
    jawToCheekRatio <= 0.90 &&
    jawAngleDeg >= 127
  ) {
    ruleMatches.push({
      shape: 'Round',
      rule: `Panjang & lebar seimbang (<1.22) dengan sudut rahang lembut (${jawAngleDeg}°)`,
      priority: 7,
    });
  }

  // 6. Square Face (rahang lebar sejajar + sudut rahang lebih tegas)
  if (jawToCheekRatio >= 0.89 && lengthToWidthRatio < 1.32 && jawAngleDeg <= 134) {
    ruleMatches.push({
      shape: 'Square',
      rule: `Lebar dahi, pipi, dan rahang sejajar (>=0.89) dengan sudut rahang tegas (${jawAngleDeg}°)`,
      priority: 7,
    });
  } else if (jawToCheekRatio >= 0.91 && lengthToWidthRatio < 1.28) {
    ruleMatches.push({
      shape: 'Square',
      rule: 'Lebar dahi, pipi, dan rahang sejajar (rahang/pipi >=0.91, rasio <1.28)',
      priority: 6,
    });
  }

  // 7. Oval Face
  if (lengthToWidthRatio >= 1.23 && lengthToWidthRatio < 1.48 && jawToCheekRatio < 0.90) {
    ruleMatches.push({
      shape: 'Oval',
      rule: 'Proporsional dengan panjang wajah seimbang (1.23–1.47) & rahang meruncing lembut (<0.90)',
      priority: 5,
    });
  }

  // Hitung jarak berbobot ke setiap centroid (termasuk sudut rahang)
  const candidateScores = SHAPE_CENTROIDS.map((c) => {
    const dLw = Math.abs(lengthToWidthRatio - c.ideal.lengthToWidthRatio) * c.weights.lengthToWidth;
    const dJc = Math.abs(jawToCheekRatio - c.ideal.jawToCheekRatio) * c.weights.jawToCheek;
    const dFc = Math.abs(foreheadToCheekRatio - c.ideal.foreheadToCheekRatio) * c.weights.foreheadToCheek;
    const dFj = Math.abs(foreheadToJawRatio - c.ideal.foreheadToJawRatio) * c.weights.foreheadToJaw;
    // Normalisasi selisih sudut rahang (~25° perbedaan = ~0.25 skala rasio)
    const dJa = (Math.abs(jawAngleDeg - c.ideal.jawAngleDeg) / 55) * c.weights.jawAngle;

    const weightedDistance = Math.sqrt(dLw * dLw + dJc * dJc + dFc * dFc + dFj * dFj + dJa * dJa);

    const normalizedCloseness = Math.max(0, Math.min(1, 1 - weightedDistance / 0.58));
    const confidence = parseFloat((78 + normalizedCloseness * 18).toFixed(1));

    return {
      shape: c.shape,
      score: weightedDistance,
      confidence,
    };
  });

  candidateScores.sort((a, b) => a.score - b.score);

  let selectedShape: FaceShapeType;
  let primaryRule = '';

  if (ruleMatches.length > 0) {
    const matchingShapes = new Set(ruleMatches.map((r) => r.shape));
    const bestMatchingCandidate = candidateScores.find((c) => matchingShapes.has(c.shape));

    if (bestMatchingCandidate) {
      selectedShape = bestMatchingCandidate.shape;
      const matched = ruleMatches.find((r) => r.shape === selectedShape);
      primaryRule = matched ? matched.rule : 'Heuristic geometric matching';
    } else {
      selectedShape = ruleMatches[0].shape;
      primaryRule = ruleMatches[0].rule;
    }
  } else {
    selectedShape = candidateScores[0].shape;
    primaryRule = `Pola geometris paling mendekati standar ${selectedShape}`;
  }

  const selectedCandidate = candidateScores.find((c) => c.shape === selectedShape) || candidateScores[0];
  let finalConfidence = selectedCandidate.confidence;

  if (ruleMatches.some((r) => r.shape === selectedShape)) {
    finalConfidence = Math.min(96.0, parseFloat((finalConfidence + 2.5).toFixed(1)));
  }

  return {
    shape: selectedShape,
    confidence: finalConfidence,
    primaryRuleMatched: primaryRule,
    ratios: {
      lengthToWidth: parseFloat(lengthToWidthRatio.toFixed(2)),
      jawToCheek: parseFloat(jawToCheekRatio.toFixed(2)),
      foreheadToCheek: parseFloat(foreheadToCheekRatio.toFixed(2)),
      foreheadToJaw: parseFloat(foreheadToJawRatio.toFixed(2)),
      jawAngleDeg,
    },
    metrics,
    allCandidates: candidateScores,
  };
}

/**
 * Temporal Smoothing & Majority Voting untuk stabilisasi deteksi bentuk wajah di AR Live (18 frame).
 * Hanya mengumpulkan sampel saat wajah menghadap cukup lurus ke kamera agar rotasi kepala tidak mengacaukan klasifikasi.
 */
export class FaceShapeStabilizer {
  private readonly windowSize: number;
  private buffer: Array<{
    metrics: FaceMetrics;
    classification: ClassificationResult;
  }> = [];
  private lastStableShape: FaceShapeType | null = null;
  private lastResult: ClassificationResult | null = null;

  constructor(windowSize = 18) {
    this.windowSize = windowSize;
  }

  reset() {
    this.buffer = [];
    this.lastStableShape = null;
    this.lastResult = null;
  }

  pushFrame(metrics: FaceMetrics): StabilizedClassificationState {
    const instantResult = classifyFaceShape(metrics);

    // Kumpulkan frame ke buffer hanya jika wajah cukup lurus, atau jika buffer masih kosong (< 3)
    if (metrics.isFrontalForClassification || this.buffer.length < 3) {
      this.buffer.push({ metrics, classification: instantResult });
      if (this.buffer.length > this.windowSize) {
        this.buffer.shift();
      }
    }

    if (this.buffer.length === 0) {
      this.lastResult = instantResult;
      return {
        result: instantResult,
        isStabilized: false,
        bufferCount: 0,
        windowSize: this.windowSize,
        stabilityPercent: 0,
      };
    }

    // Jika wajah sedang menoleh signifikan dan kita sudah punya hasil stabil sebelumnya, pertahankan label stabil
    if (!metrics.isFrontalForClassification && this.lastResult && this.buffer.length >= 5) {
      return {
        result: {
          ...this.lastResult,
          metrics,
        },
        isStabilized: this.buffer.length >= Math.min(12, this.windowSize),
        bufferCount: this.buffer.length,
        windowSize: this.windowSize,
        stabilityPercent: Math.round((this.buffer.length / this.windowSize) * 100),
      };
    }

    // 1. Rata-rata rasio geometris dari buffer frame terakhir
    const n = this.buffer.length;
    const avg = this.buffer.reduce(
      (acc, item) => {
        acc.faceHeight += item.metrics.faceHeight;
        acc.foreheadWidth += item.metrics.foreheadWidth;
        acc.cheekboneWidth += item.metrics.cheekboneWidth;
        acc.jawWidth += item.metrics.jawWidth;
        acc.jawAngleDeg += item.metrics.jawAngleDeg;
        acc.lengthToWidthRatio += item.metrics.lengthToWidthRatio;
        acc.jawToCheekRatio += item.metrics.jawToCheekRatio;
        acc.foreheadToCheekRatio += item.metrics.foreheadToCheekRatio;
        acc.foreheadToJawRatio += item.metrics.foreheadToJawRatio;
        return acc;
      },
      {
        faceHeight: 0,
        foreheadWidth: 0,
        cheekboneWidth: 0,
        jawWidth: 0,
        jawAngleDeg: 0,
        lengthToWidthRatio: 0,
        jawToCheekRatio: 0,
        foreheadToCheekRatio: 0,
        foreheadToJawRatio: 0,
      }
    );

    const smoothedMetrics: FaceMetrics = {
      ...metrics,
      faceHeight: avg.faceHeight / n,
      foreheadWidth: avg.foreheadWidth / n,
      cheekboneWidth: avg.cheekboneWidth / n,
      jawWidth: avg.jawWidth / n,
      jawAngleDeg: parseFloat((avg.jawAngleDeg / n).toFixed(1)),
      lengthToWidthRatio: avg.lengthToWidthRatio / n,
      jawToCheekRatio: avg.jawToCheekRatio / n,
      foreheadToCheekRatio: avg.foreheadToCheekRatio / n,
      foreheadToJawRatio: avg.foreheadToJawRatio / n,
    };

    const avgClassification = classifyFaceShape(smoothedMetrics);

    // 2. Majority voting berbobot dari frame dalam window + hysteresis agar tidak flicker
    const voteCounts = new Map<FaceShapeType, number>();
    this.buffer.forEach((item, idx) => {
      // Frame lebih baru mendapat bobot sedikit lebih tinggi (0.8 .. 1.2)
      const recencyWeight = 0.8 + (0.4 * (idx + 1)) / n;
      const s = item.classification.shape;
      voteCounts.set(s, (voteCounts.get(s) || 0) + recencyWeight);
    });

    let topVotedShape: FaceShapeType = avgClassification.shape;
    let topVotes = -1;
    let totalVotes = 0;

    voteCounts.forEach((votes, shape) => {
      totalVotes += votes;
      if (votes > topVotes) {
        topVotes = votes;
        topVotedShape = shape;
      }
    });

    // Hysteresis: pertahankan bentuk wajah sebelumnya jika masih cukup kuat (>= 38% suara)
    let chosenShape = topVotedShape;
    if (this.lastStableShape && this.lastStableShape !== topVotedShape && n >= 8) {
      const prevVotes = voteCounts.get(this.lastStableShape) || 0;
      const prevShare = prevVotes / Math.max(1, totalVotes);
      const topShare = topVotes / Math.max(1, totalVotes);
      if (prevShare >= 0.38 && topShare - prevShare < 0.18) {
        chosenShape = this.lastStableShape;
      }
    }

    this.lastStableShape = chosenShape;

    const finalResult: ClassificationResult =
      chosenShape === avgClassification.shape
        ? avgClassification
        : {
            ...avgClassification,
            shape: chosenShape,
            confidence:
              avgClassification.allCandidates.find((c) => c.shape === chosenShape)?.confidence ||
              avgClassification.confidence,
            primaryRuleMatched: `${avgClassification.primaryRuleMatched} (distabilkan ${n} frame)`,
          };

    this.lastResult = finalResult;

    const isStabilized = n >= Math.min(15, this.windowSize);
    const stabilityPercent = Math.min(100, Math.round((n / this.windowSize) * 100));

    return {
      result: finalResult,
      isStabilized,
      bufferCount: n,
      windowSize: this.windowSize,
      stabilityPercent,
    };
  }
}

/**
 * Exponential Moving Average (EMA) Smoother untuk koordinat dan pose kacamata di AR Live
 * sehingga posisi frame halus dan bebas jitter.
 */
export class ArPoseSmoother {
  private prev: FaceMetrics | null = null;
  private readonly alpha: number;

  constructor(alpha = 0.45) {
    this.alpha = alpha;
  }

  reset() {
    this.prev = null;
  }

  smooth(current: FaceMetrics): FaceMetrics {
    if (!this.prev) {
      this.prev = current;
      return current;
    }

    const a = this.alpha;
    const lerp = (p: number, c: number) => p + a * (c - p);
    const lerpPt = (p: Point2D, c: Point2D): Point2D => ({
      x: lerp(p.x, c.x),
      y: lerp(p.y, c.y),
    });

    const p = this.prev;
    const smoothed: FaceMetrics = {
      ...current,
      rawCheekboneWidth: lerp(p.rawCheekboneWidth, current.rawCheekboneWidth),
      ipdPx: lerp(p.ipdPx, current.ipdPx),
      templeSpanPx: lerp(p.templeSpanPx, current.templeSpanPx),
      pose: {
        rollRad: lerp(p.pose.rollRad, current.pose.rollRad),
        yawRad: lerp(p.pose.yawRad, current.pose.yawRad),
        pitchRad: lerp(p.pose.pitchRad, current.pose.pitchRad),
        rollDeg: parseFloat(lerp(p.pose.rollDeg, current.pose.rollDeg).toFixed(1)),
        yawDeg: parseFloat(lerp(p.pose.yawDeg, current.pose.yawDeg).toFixed(1)),
        pitchDeg: parseFloat(lerp(p.pose.pitchDeg, current.pose.pitchDeg).toFixed(1)),
      },
      points: {
        foreheadTop: lerpPt(p.points.foreheadTop, current.points.foreheadTop),
        chinBottom: lerpPt(p.points.chinBottom, current.points.chinBottom),
        templeLeft: lerpPt(p.points.templeLeft, current.points.templeLeft),
        templeRight: lerpPt(p.points.templeRight, current.points.templeRight),
        cheekLeft: lerpPt(p.points.cheekLeft, current.points.cheekLeft),
        cheekRight: lerpPt(p.points.cheekRight, current.points.cheekRight),
        jawLeft: lerpPt(p.points.jawLeft, current.points.jawLeft),
        jawRight: lerpPt(p.points.jawRight, current.points.jawRight),
        jawUpperLeft: lerpPt(p.points.jawUpperLeft, current.points.jawUpperLeft),
        jawUpperRight: lerpPt(p.points.jawUpperRight, current.points.jawUpperRight),
        chinLeft: lerpPt(p.points.chinLeft, current.points.chinLeft),
        chinRight: lerpPt(p.points.chinRight, current.points.chinRight),
        eyeLeftOuter: lerpPt(p.points.eyeLeftOuter, current.points.eyeLeftOuter),
        eyeLeftInner: lerpPt(p.points.eyeLeftInner, current.points.eyeLeftInner),
        eyeRightInner: lerpPt(p.points.eyeRightInner, current.points.eyeRightInner),
        eyeRightOuter: lerpPt(p.points.eyeRightOuter, current.points.eyeRightOuter),
        pupilLeft: lerpPt(p.points.pupilLeft, current.points.pupilLeft),
        pupilRight: lerpPt(p.points.pupilRight, current.points.pupilRight),
        noseBridge: lerpPt(p.points.noseBridge, current.points.noseBridge),
        noseBridgeMid: lerpPt(p.points.noseBridgeMid, current.points.noseBridgeMid),
        noseTip: lerpPt(p.points.noseTip, current.points.noseTip),
        earLeft: lerpPt(p.points.earLeft, current.points.earLeft),
        earRight: lerpPt(p.points.earRight, current.points.earRight),
      },
    };

    this.prev = smoothed;
    return smoothed;
  }
}

let lightingScratchCanvas: HTMLCanvasElement | null = null;

/**
 * Mengukur tingkat pencahayaan dan kontras di area wajah serta mengevaluasi kualitas pose kepala.
 */
export function assessFaceQuality(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  metrics: FaceMetrics
): FaceQualityStatus {
  const { rollDeg, yawDeg, pitchDeg } = metrics.pose;
  const isTilted = Math.abs(rollDeg) > 14 || Math.abs(yawDeg) > 16 || Math.abs(pitchDeg) > 18;

  let poseWarning: string | null = null;
  if (Math.abs(yawDeg) > 16) {
    poseWarning = 'Wajah terlalu menoleh — hadapkan lurus ke kamera untuk klasifikasi akurat';
  } else if (Math.abs(rollDeg) > 14) {
    poseWarning = 'Kepala tampak miring — tegakkan posisi kepala Anda';
  } else if (Math.abs(pitchDeg) > 18) {
    poseWarning = 'Posisi dagu terlalu menunduk/menengadah — sejajarkan dengan kamera';
  }

  let avgLuminance = 135;
  let lightingStatus: 'good' | 'low' | 'overexposed' = 'good';
  let lightingWarning: string | null = null;

  try {
    if (typeof document !== 'undefined') {
      if (!lightingScratchCanvas) {
        lightingScratchCanvas = document.createElement('canvas');
        lightingScratchCanvas.width = 24;
        lightingScratchCanvas.height = 24;
      }
      const ctx = lightingScratchCanvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        const srcW =
          source instanceof HTMLVideoElement
            ? source.videoWidth
            : source instanceof HTMLImageElement
            ? source.naturalWidth
            : source.width;
        const srcH =
          source instanceof HTMLVideoElement
            ? source.videoHeight
            : source instanceof HTMLImageElement
            ? source.naturalHeight
            : source.height;

        if (srcW > 0 && srcH > 0) {
          const minX = Math.max(0, Math.min(metrics.points.cheekLeft.x, metrics.points.cheekRight.x));
          const maxX = Math.min(srcW, Math.max(metrics.points.cheekLeft.x, metrics.points.cheekRight.x));
          const minY = Math.max(0, metrics.points.foreheadTop.y);
          const maxY = Math.min(srcH, metrics.points.chinBottom.y);
          const boxW = Math.max(16, maxX - minX);
          const boxH = Math.max(16, maxY - minY);

          ctx.drawImage(source, minX, minY, boxW, boxH, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let sumLum = 0;
          const totalPixels = 24 * 24;
          for (let i = 0; i < data.length; i += 4) {
            sumLum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
          avgLuminance = Math.round(sumLum / totalPixels);

          if (avgLuminance < 68) {
            lightingStatus = 'low';
            lightingWarning = 'Pencahayaan kurang terang — tambahkan cahaya di depan wajah';
          } else if (avgLuminance > 238) {
            lightingStatus = 'overexposed';
            lightingWarning = 'Cahaya terlalu silau — kurangi backlight atau paparan berlebih';
          }
        }
      }
    }
  } catch {
    // Abaikan jika canvas tainted / lingkungan non-DOM
  }

  return {
    isFrontal: !isTilted,
    isTilted,
    poseWarning,
    lightingStatus,
    avgLuminance,
    lightingWarning,
  };
}

/**
 * Singleton Loader untuk MediaPipe Face Landmarker
 * Menggunakan CDN model resmi dari Google MediaPipe
 */
let cachedLandmarker: any = null;
let landmarkerLoadingPromise: Promise<any> | null = null;

export async function getFaceLandmarker() {
  if (cachedLandmarker) {
    return cachedLandmarker;
  }

  if (landmarkerLoadingPromise) {
    return landmarkerLoadingPromise;
  }

  landmarkerLoadingPromise = (async () => {
    const vision = await import('@mediapipe/tasks-vision');
    const { FaceLandmarker, FilesetResolver } = vision;

    const filesetResolver = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );

    let landmarker;
    try {
      landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        outputFaceBlendshapes: false,
        runningMode: 'IMAGE',
        numFaces: 2,
      });
    } catch (gpuError) {
      console.warn('MediaPipe GPU delegate gagal, beralih ke CPU delegate:', gpuError);
      landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'CPU',
        },
        outputFaceBlendshapes: false,
        runningMode: 'IMAGE',
        numFaces: 2,
      });
    }

    cachedLandmarker = landmarker;
    return landmarker;
  })();

  return landmarkerLoadingPromise;
}

/**
 * Singleton Loader untuk MediaPipe Face Landmarker pada mode VIDEO (Real-Time AR Stream)
 */
let cachedVideoLandmarker: any = null;
let videoLandmarkerLoadingPromise: Promise<any> | null = null;

export async function getVideoFaceLandmarker() {
  if (cachedVideoLandmarker) {
    return cachedVideoLandmarker;
  }

  if (videoLandmarkerLoadingPromise) {
    return videoLandmarkerLoadingPromise;
  }

  videoLandmarkerLoadingPromise = (async () => {
    const vision = await import('@mediapipe/tasks-vision');
    const { FaceLandmarker, FilesetResolver } = vision;

    const filesetResolver = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
    );

    let landmarker;
    try {
      landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        outputFaceBlendshapes: false,
        runningMode: 'VIDEO',
        numFaces: 2,
      });
    } catch (gpuError) {
      console.warn('MediaPipe Video GPU delegate gagal, beralih ke CPU delegate:', gpuError);
      landmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'CPU',
        },
        outputFaceBlendshapes: false,
        runningMode: 'VIDEO',
        numFaces: 2,
      });
    }

    cachedVideoLandmarker = landmarker;
    return landmarker;
  })();

  return videoLandmarkerLoadingPromise;
}

/**
 * Mengekstrak 478 titik landmark wajah secara real-time dari elemen HTMLVideoElement
 */
export async function detectFaceLandmarksVideo(
  videoElement: HTMLVideoElement,
  timestampMs: number
): Promise<NormalizedLandmark[][]> {
  if (
    !videoElement ||
    videoElement.readyState < 2 ||
    videoElement.videoWidth === 0 ||
    videoElement.videoHeight === 0
  ) {
    return [];
  }

  const landmarker = await getVideoFaceLandmarker();
  const result = landmarker.detectForVideo(videoElement, timestampMs);
  return (result?.faceLandmarks as NormalizedLandmark[][]) || [];
}
