// src/utils/canvasRenderer.ts

import { EyewearModel, FrameColorOption, LensTintOption } from '@/data/eyewearData';
import { FaceMetrics, Point2D } from './faceGeometry';

export interface RenderOptions {
  canvas: HTMLCanvasElement;
  sourceImage: HTMLImageElement | HTMLVideoElement | string;
  metrics: FaceMetrics | null;
  selectedEyewear: EyewearModel | null;
  showFaceMesh: boolean;
  scaleAdjustment?: number;
  offsetYAdjustment?: number;
  frameColor?: FrameColorOption | null;
  lensTint?: LensTintOption | null;
}

const svgImageCache = new Map<string, HTMLImageElement>();

/**
 * Menggeser kecerahan warna hex agar gradasi 3D bingkai tetap terlihat realistis.
 */
function adjustHexBrightness(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;

  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Menerapkan kustomisasi warna bingkai dan tint lensa pada SVG kacamata secara client-side.
 */
function customizeEyewearSvg(
  svgString: string,
  frameColor?: FrameColorOption | null,
  lensTint?: LensTintOption | null
): string {
  if (!frameColor && !lensTint) return svgString;

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');
    const svgEl = doc.documentElement;

    if (svgEl.querySelector('parsererror')) {
      return svgString;
    }

    if (frameColor) {
      const baseHex = frameColor.hex;
      const highlightHex = adjustHexBrightness(baseHex, 1.35);
      const shadowHex = adjustHexBrightness(baseHex, 0.65);

      const allGradients = svgEl.querySelectorAll('linearGradient');
      allGradients.forEach((grad) => {
        const gradId = grad.getAttribute('id') || '';
        if (!gradId.endsWith('-rim')) return;
        const stops = grad.querySelectorAll('stop');
        stops.forEach((stop, index) => {
          if (index === 0) {
            stop.setAttribute('stop-color', highlightHex);
          } else if (index === stops.length - 1) {
            stop.setAttribute('stop-color', shadowHex);
          } else {
            stop.setAttribute('stop-color', baseHex);
          }
        });
      });

      // Sesuaikan overlay motif tortoise bila user memilih warna solid non-tortoise
      const tortoiseOverlays = svgEl.querySelectorAll('[data-tortoise-overlay="true"]');
      tortoiseOverlays.forEach((overlay) => {
        overlay.setAttribute('opacity', frameColor.id === 'espresso-tortoise' ? '0.78' : '0.08');
      });

      // Perbarui stroke bingkai luar (tanpa menyentuh highlight putih, kawat nilon, atau groove lensa)
      const strokeElements = svgEl.querySelectorAll('path[stroke], rect[stroke], circle[stroke], ellipse[stroke]');
      strokeElements.forEach((el) => {
        const strokeVal = el.getAttribute('stroke') || '';
        const fillVal = el.getAttribute('fill') || '';
        const isWhiteHighlight = strokeVal.toUpperCase() === '#FFFFFF';
        const isLensElement = fillVal.includes('-lens');
        const isSiliconePad = fillVal.toUpperCase() === '#F7F9FA';
        if (
          !isWhiteHighlight &&
          strokeVal !== 'none' &&
          !isLensElement &&
          !isSiliconePad &&
          !strokeVal.startsWith('url(#')
        ) {
          el.setAttribute('stroke', shadowHex);
        }
      });
    }

    if (lensTint) {
      const allGradients = svgEl.querySelectorAll('linearGradient');
      allGradients.forEach((grad) => {
        const gradId = grad.getAttribute('id') || '';
        if (!gradId.endsWith('-lens')) return;
        const stops = grad.querySelectorAll('stop');
        stops.forEach((stop, index) => {
          stop.setAttribute('stop-color', lensTint.hex);
          const factor = index === 0 ? 1.0 : index === stops.length - 1 ? 0.55 : 0.78;
          const stopAlpha = Math.min(0.85, Math.max(0.03, Number((lensTint.alpha * factor).toFixed(3))));
          stop.setAttribute('stop-opacity', String(stopAlpha));
        });
      });
    }

    const serializer = new XMLSerializer();
    return serializer.serializeToString(svgEl);
  } catch (err) {
    console.warn('Gagal memproses kustomisasi warna SVG, menggunakan aset bawaan:', err);
    return svgString;
  }
}

/**
 * Memastikan gambar (foto dasar maupun data URL) termuat 100% sebelum diproses di canvas.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img);
      } else {
        reject(new Error('Gambar berhasil dimuat tetapi memiliki dimensi 0x0.'));
      }
    };
    img.onerror = () => {
      reject(new Error('Gagal memuat sumber gambar untuk dirender di kanvas.'));
    };
    img.src = src;
  });
}

/**
 * Mendapatkan elemen HTMLImageElement dari string SVG kacamata dengan dukungan warna bingkai & tint lensa.
 */
export function getOrCreateSvgImage(
  eyewear: EyewearModel,
  frameColor?: FrameColorOption | null,
  lensTint?: LensTintOption | null
): Promise<HTMLImageElement> {
  const cacheKey = `${eyewear.id}__${frameColor?.id || 'default'}__${lensTint?.id || 'default'}`;
  const cached = svgImageCache.get(cacheKey);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    let blobUrl: string | null = null;
    try {
      const customizedSvg = customizeEyewearSvg(eyewear.svgString, frameColor, lensTint);
      const blob = new Blob([customizedSvg], { type: 'image/svg+xml;charset=utf-8' });
      blobUrl = URL.createObjectURL(blob);
    } catch (err) {
      console.error('Gagal membuat Blob URL untuk SVG kacamata:', eyewear.name, err);
      reject(err instanceof Error ? err : new Error('Gagal membuat Blob URL SVG kacamata.'));
      return;
    }

    const img = new Image();
    img.onload = () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      svgImageCache.set(cacheKey, img);
      resolve(img);
    };
    img.onerror = () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      const error = new Error(`Gagal memuat aset SVG kacamata: ${eyewear.name}`);
      console.error(error.message);
      reject(error);
    };
    img.src = blobUrl;
  });
}

/**
 * Mengonversi titik koordinat kanvas global ke koordinat lokal frame kacamata
 * (berpusat di anchorX, anchorY dan diputar sebesar -angle).
 */
function toLocalFrameCoord(
  pt: Point2D,
  originX: number,
  originY: number,
  angle: number
): Point2D {
  const dx = pt.x - originX;
  const dy = pt.y - originY;
  const cos = Math.cos(-angle);
  const sin = Math.sin(-angle);
  return {
    x: dx * cos - dy * sin,
    y: dx * sin + dy * cos,
  };
}

/**
 * Menggambar soft drop shadow realistis pada kulit wajah di bawah nose pads dan bingkai bawah.
 */
function drawFacialDropShadows(
  ctx: CanvasRenderingContext2D,
  glassesWidth: number,
  glassesHeight: number,
  eyewear: EyewearModel,
  yawRad: number
) {
  ctx.save();
  const yawShiftX = -Math.sin(yawRad) * glassesWidth * 0.014;
  const dropY = glassesHeight * 0.035;
  const optOffsetY = (0.5 - eyewear.opticalCenterYRatio) * glassesHeight;

  // 1. Bayangan halus di pangkal hidung (di bawah bridge & nose pads)
  const drawSoftRadial = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / Math.max(1, rx));
    const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, `rgba(22, 12, 8, ${alpha})`);
    grad.addColorStop(0.6, `rgba(22, 12, 8, ${alpha * 0.42})`);
    grad.addColorStop(1, 'rgba(22, 12, 8, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Bayangan bridge & kedua nose pads pada sisi batang hidung
  drawSoftRadial(yawShiftX, optOffsetY - glassesHeight * 0.18 + dropY, glassesWidth * 0.038, glassesHeight * 0.042, 0.16);
  drawSoftRadial(-glassesWidth * 0.036 + yawShiftX, optOffsetY - glassesHeight * 0.06 + dropY, glassesWidth * 0.022, glassesHeight * 0.048, 0.17);
  drawSoftRadial(glassesWidth * 0.036 + yawShiftX, optOffsetY - glassesHeight * 0.06 + dropY, glassesWidth * 0.022, glassesHeight * 0.048, 0.17);

  // 2. Bayangan tipis rim bawah di area tulang pipi atas
  const lowerRimY = optOffsetY + glassesHeight * 0.34 + dropY;
  drawSoftRadial(-glassesWidth * 0.22 + yawShiftX, lowerRimY, glassesWidth * 0.14, glassesHeight * 0.055, 0.10);
  drawSoftRadial(glassesWidth * 0.22 + yawShiftX, lowerRimY, glassesWidth * 0.14, glassesHeight * 0.055, 0.10);

  ctx.restore();
}

/**
 * Menggambar gagang samping (temple arms) secara 3D-proyektif dengan occlusion otomatis
 * mengikuti sudut yaw & pitch kepala serta kontur pelipis/telinga.
 */
function drawProjectedTempleArms(
  ctx: CanvasRenderingContext2D,
  glassesWidth: number,
  glassesHeight: number,
  eyewear: EyewearModel,
  metrics: FaceMetrics,
  anchorX: number,
  anchorY: number,
  angle: number,
  frameHex: string
) {
  const { yawRad, pitchRad } = metrics.pose;
  const earLeftLocal = toLocalFrameCoord(metrics.points.earLeft, anchorX, anchorY, angle);
  const earRightLocal = toLocalFrameCoord(metrics.points.earRight, anchorX, anchorY, angle);

  const highlightHex = adjustHexBrightness(frameHex, 1.32);
  const shadowHex = adjustHexBrightness(frameHex, 0.58);
  const isMetal = eyewear.materialStyle === 'metal';

  const drawSingleTemple = (side: -1 | 1) => {
    // nearness > 0 berarti sisi ini menghadap kamera; < 0 berarti membelakangi kamera (tersembunyi di balik wajah)
    const nearness = side * Math.sin(yawRad);

    // Hitung faktor occlusion: jika sisi ini menjauh di balik wajah (nearness < -0.04), sembunyikan secara halus
    let occlusionOpacity = 1.0;
    if (nearness < -0.04) {
      occlusionOpacity = Math.max(0, 1 - (-nearness - 0.04) / 0.14);
    }
    if (occlusionOpacity <= 0.02) return;

    // Titik pangkal engsel (endpiece) pada frame depan
    const hingeX = side * glassesWidth * (0.5 - eyewear.hingeInsetRatio);
    const hingeY = (eyewear.hingeYRatio - eyewear.opticalCenterYRatio) * glassesHeight;

    // Proyeksi 3D gagang ke arah belakang kepala (+Z) dengan rotasi yaw & pitch
    const templeLength3D = glassesWidth * 0.62;
    const earDrop3D = glassesHeight * 0.06;

    // Ketika yaw ≈ 0 (wajah lurus), temple arm mengarah sedikit ke belakang pelipis & terpotong kontur pelipis/telinga
    const projDx = templeLength3D * Math.sin(yawRad);
    const projDy = -templeLength3D * Math.sin(pitchRad) * 0.85 + earDrop3D * Math.cos(pitchRad);

    // Target landmark telinga/pelipis aktual untuk sisi ini
    const earTarget = side === -1 ? earLeftLocal : earRightLocal;

    // Pastikan gagang pada sisi yang terlihat memanjang rapi ke arah telinga tanpa memotong masuk ke wajah
    let endX = hingeX + projDx;
    let endY = hingeY + projDy;

    if (nearness >= -0.02) {
      // Pada sisi yang menghadap kamera atau lurus, blend ujung gagang menuju kontur telinga aktual
      const minOutwardSpan = glassesWidth * 0.04 * (1 - Math.min(1, Math.abs(Math.sin(yawRad)) * 2));
      const desiredEarX =
        side === -1
          ? Math.min(earTarget.x, hingeX - minOutwardSpan)
          : Math.max(earTarget.x, hingeX + minOutwardSpan);

      const blendWeight = Math.min(0.65, 0.25 + Math.max(0, nearness) * 0.9);
      endX = endX * (1 - blendWeight) + desiredEarX * blendWeight;
      endY = endY * (1 - blendWeight * 0.6) + (earTarget.y - glassesHeight * 0.02) * (blendWeight * 0.6);

      // Pastikan sisi jauh tidak pernah menyilang masuk ke dalam lensa/wajah
      if (side === -1 && endX > hingeX) endX = hingeX;
      if (side === 1 && endX < hingeX) endX = hingeX;
    } else {
      // Sisi yang mulai tersembunyi: jepit/potong gagang tepat pada batas luar pelipis agar tidak menembus wajah
      const maxInward = glassesWidth * 0.015;
      if (side === -1 && endX > hingeX + maxInward) endX = hingeX + maxInward;
      if (side === 1 && endX < hingeX - maxInward) endX = hingeX - maxInward;
    }

    const spanDist = Math.hypot(endX - hingeX, endY - hingeY);
    if (spanDist < 2) return;

    // Ketebalan gagang di pangkal engsel dan di ujung telinga
    const baseThick = isMetal ? Math.max(2.0, glassesHeight * 0.026) : Math.max(3.2, glassesHeight * 0.056);
    const tipThick = isMetal ? Math.max(1.5, glassesHeight * 0.02) : Math.max(2.2, glassesHeight * 0.036);

    // Titik kontrol kurva halus ke arah belakang & sedikit melengkung di ujung telinga (ear hook)
    const hookX = endX + side * Math.min(glassesWidth * 0.02, spanDist * 0.08);
    const hookY = endY + glassesHeight * 0.14;
    const midX = (hingeX + endX) * 0.52;
    const midY = (hingeY + endY) * 0.48 - glassesHeight * 0.015;

    ctx.save();
    ctx.globalAlpha = occlusionOpacity;

    // Bayangan halus gagang di atas pelipis
    ctx.shadowColor = 'rgba(15, 10, 6, 0.28)';
    ctx.shadowBlur = Math.max(2, glassesWidth * 0.012);
    ctx.shadowOffsetY = Math.max(1.5, glassesHeight * 0.02);

    // Bentuk badan gagang tapered dengan bezier atas & bawah
    const grad = ctx.createLinearGradient(hingeX, hingeY, endX, endY);
    grad.addColorStop(0, highlightHex);
    grad.addColorStop(0.45, frameHex);
    grad.addColorStop(1, shadowHex);

    ctx.beginPath();
    ctx.moveTo(hingeX, hingeY - baseThick / 2);
    ctx.quadraticCurveTo(midX, midY - (baseThick + tipThick) * 0.25, endX, endY - tipThick / 2);
    ctx.lineTo(hookX, hookY - tipThick * 0.35);
    ctx.lineTo(hookX, hookY + tipThick * 0.45);
    ctx.lineTo(endX, endY + tipThick / 2);
    ctx.quadraticCurveTo(midX, midY + (baseThick + tipThick) * 0.25, hingeX, hingeY + baseThick / 2);
    ctx.closePath();

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = shadowHex;
    ctx.lineWidth = Math.max(0.8, glassesHeight * 0.008);
    ctx.stroke();

    // Highlight metalik tipis di sisi atas gagang
    ctx.beginPath();
    ctx.moveTo(hingeX, hingeY - baseThick * 0.28);
    ctx.quadraticCurveTo(midX, midY - (baseThick + tipThick) * 0.14, endX, endY - tipThick * 0.22);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = Math.max(0.7, glassesHeight * 0.008);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Metal hinge barrel pin di titik sambungan endpiece
    ctx.beginPath();
    ctx.arc(hingeX, hingeY, Math.max(1.4, baseThick * 0.32), 0, Math.PI * 2);
    ctx.fillStyle = '#E7C96B';
    ctx.fill();

    ctx.restore();
  };

  drawSingleTemple(-1);
  drawSingleTemple(1);
}

/**
 * Fungsi utama render canvas dengan urutan ketat:
 * 1. Clear Canvas
 * 2. Draw Base Image
 * 3. Draw Mesh / Landmark Lines (jika showFaceMesh === true)
 * 4. Draw Facial Drop Shadows + 3D Temple Arms (Occlusion) + Glasses Front Overlay
 *    (Kalibrasi IPD + Nose Bridge + Pupil Midpoint + Roll/Yaw/Pitch)
 */
export async function renderTryOnCanvas({
  canvas,
  sourceImage,
  metrics,
  selectedEyewear,
  showFaceMesh,
  scaleAdjustment = 1.0,
  offsetYAdjustment = 0,
  frameColor = null,
  lensTint = null,
}: RenderOptions): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let baseSource: HTMLImageElement | HTMLVideoElement;
  let width = 0;
  let height = 0;

  if (typeof sourceImage === 'string') {
    const loadedImg = await loadImage(sourceImage);
    baseSource = loadedImg;
    width = loadedImg.naturalWidth;
    height = loadedImg.naturalHeight;
  } else if (sourceImage instanceof HTMLVideoElement) {
    if (sourceImage.readyState < 2 || sourceImage.videoWidth === 0 || sourceImage.videoHeight === 0) {
      return;
    }
    baseSource = sourceImage;
    width = sourceImage.videoWidth;
    height = sourceImage.videoHeight;
  } else {
    if (!sourceImage.complete || sourceImage.naturalWidth === 0 || sourceImage.naturalHeight === 0) {
      throw new Error('Foto dasar belum siap atau memiliki dimensi tidak valid.');
    }
    baseSource = sourceImage;
    width = sourceImage.naturalWidth;
    height = sourceImage.naturalHeight;
  }

  if (width === 0 || height === 0) return;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // 1. Clear Canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. Draw Base Image / Video Frame
  ctx.drawImage(baseSource, 0, 0, canvas.width, canvas.height);

  if (!metrics) return;

  // 3. Draw Mesh / Landmark Lines (Jika showFaceMesh aktif)
  if (showFaceMesh) {
    drawFaceGeometryMesh(ctx, metrics);
  }

  // 4. Draw Glasses Overlay
  if (selectedEyewear) {
    try {
      const eyewearImg = await getOrCreateSvgImage(selectedEyewear, frameColor, lensTint);

      const {
        pupilLeft,
        pupilRight,
        noseBridge,
        noseBridgeMid,
        cheekLeft,
        cheekRight,
      } = metrics.points;

      // Auto-Rotation mengikuti garis pupil mata
      const dEyeX = pupilRight.x - pupilLeft.x;
      const dEyeY = pupilRight.y - pupilLeft.y;
      const angle = Math.atan2(dEyeY, dEyeX);

      // Kalibrasi Skala Proporsional Optik Modern:
      // Engsel kiri ke kanan mencakup ~94%-98% lebar wajah bagian atas (pelipis ke pelipis / bizygomatic width)
      const cheekWidth2D = Math.hypot(cheekRight.x - cheekLeft.x, cheekRight.y - cheekLeft.y);
      const templeSpan2D = metrics.templeSpanPx > 10 ? metrics.templeSpanPx : cheekWidth2D;
      const bizygomaticWidth = Math.max(cheekWidth2D, templeSpan2D);

      const ipd2D = metrics.ipdPx > 5 ? metrics.ipdPx : Math.hypot(dEyeX, dEyeY);
      const ipdIdealWidth = ipd2D / (selectedEyewear.lensSpanRatio || 0.465);

      // Dalam SVG, jarak engsel terluar ke engsel terluar adalah ~0.94 dari frameWidth
      const targetOuterCoverage = 0.96;
      const outerSpanInSvg = 0.94;
      const bizyIdealWidth = (bizygomaticWidth * targetOuterCoverage) / outerSpanInSvg;

      const blendedWidth = 0.72 * bizyIdealWidth + 0.28 * ipdIdealWidth;
      const minClampWidth = bizygomaticWidth * 0.98;
      const maxClampWidth = bizygomaticWidth * 1.07;
      const calibratedBaseWidth = Math.max(minClampWidth, Math.min(maxClampWidth, blendedWidth));

      const glassesWidth = calibratedBaseWidth * scaleAdjustment;
      const aspectRatio = selectedEyewear.frameHeight / selectedEyewear.frameWidth;
      const glassesHeight = glassesWidth * aspectRatio;

      // Kalibrasi Titik Jangkar (Pupil Midpoint + Nose Bridge 168 & 6)
      // agar bridge duduk pas di batang hidung, rim atas tepat di bawah alis, dan rim bawah turun ke atas pipi
      const pupilMidX = (pupilLeft.x + pupilRight.x) / 2;
      const pupilMidY = (pupilLeft.y + pupilRight.y) / 2;

      const rawAnchorX = 0.56 * pupilMidX + 0.30 * noseBridgeMid.x + 0.14 * noseBridge.x;
      const rawAnchorY = 0.56 * pupilMidY + 0.30 * noseBridgeMid.y + 0.14 * noseBridge.y;

      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      const naturalBridgeLift = -glassesHeight * 0.015;
      const totalOffsetY = naturalBridgeLift + offsetYAdjustment;

      const anchorX = rawAnchorX + perpX * totalOffsetY;
      const anchorY = rawAnchorY + perpY * totalOffsetY;

      const activeFrameHex = frameColor?.hex || selectedEyewear.defaultFrameHex;

      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(angle);

      // 4A. Soft Drop Shadow di pangkal hidung & di bawah rim pada kulit wajah
      drawFacialDropShadows(ctx, glassesWidth, glassesHeight, selectedEyewear, metrics.pose.yawRad);

      // 4B. Temple Arms 3D dengan occlusion otomatis sesuai sudut rotasi yaw/pitch
      drawProjectedTempleArms(
        ctx,
        glassesWidth,
        glassesHeight,
        selectedEyewear,
        metrics,
        anchorX,
        anchorY,
        angle,
        activeFrameHex
      );

      // 4C. Gambar Front Frame & Lensa (diposisikan tepat di opticalCenterYRatio)
      const drawY = -glassesHeight * selectedEyewear.opticalCenterYRatio;
      ctx.save();
      ctx.shadowColor = 'rgba(15, 10, 6, 0.24)';
      ctx.shadowBlur = Math.max(3, glassesWidth * 0.018);
      ctx.shadowOffsetY = Math.max(2, glassesHeight * 0.03);
      ctx.drawImage(
        eyewearImg,
        -glassesWidth / 2,
        drawY,
        glassesWidth,
        glassesHeight
      );
      ctx.restore();

      ctx.restore();
    } catch (err) {
      console.error('Error saat merender kacamata di canvas:', err);
    }
  }
}

/**
 * Menggambar visualisasi garis pengukuran geometri wajah, pupil, bridge, dan sudut rahang
 */
function drawFaceGeometryMesh(ctx: CanvasRenderingContext2D, metrics: FaceMetrics) {
  const { points } = metrics;
  const scale = Math.max(1, ctx.canvas.width / 800);

  ctx.save();

  const drawMeasureLine = (
    p1: Point2D,
    p2: Point2D,
    color: string,
    lineWidth: number,
    label: string,
    valText: string
  ) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth * scale;
    ctx.setLineDash([4 * scale, 3 * scale]);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    drawPoint(p1, color, 4 * scale);
    drawPoint(p2, color, 4 * scale);

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;

    const text = `${label} (${valText})`;
    ctx.font = `600 ${Math.round(11 * scale)}px Inter, sans-serif`;
    const textMetrics = ctx.measureText(text);
    const boxW = textMetrics.width + 12 * scale;
    const boxH = 18 * scale;

    ctx.fillStyle = 'rgba(30, 30, 30, 0.85)';
    ctx.beginPath();
    ctx.roundRect(midX - boxW / 2, midY - boxH / 2, boxW, boxH, 4 * scale);
    ctx.fill();

    ctx.fillStyle = '#FAF9F6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, midX, midY);
  };

  function drawPoint(p: Point2D, color: string, radius: number) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5 * scale;
    ctx.stroke();
  }

  // A. Garis Tinggi Wajah P (Landmark 10 -> 152)
  drawMeasureLine(
    points.foreheadTop,
    points.chinBottom,
    '#7C432B',
    2.5,
    'Tinggi Wajah (P)',
    `${Math.round(metrics.faceHeight)}px`
  );

  // B. Garis Lebar Dahi (Landmark 103 -> 332)
  drawMeasureLine(
    points.templeLeft,
    points.templeRight,
    '#D4AF37',
    2,
    'Lebar Dahi (L_dahi)',
    `${Math.round(metrics.foreheadWidth)}px`
  );

  // C. Garis Lebar Pipi (Landmark 234 -> 454)
  drawMeasureLine(
    points.cheekLeft,
    points.cheekRight,
    '#6B7F5E',
    2.5,
    'Lebar Pipi (L_pipi)',
    `${Math.round(metrics.cheekboneWidth)}px`
  );

  // D. Garis Lebar Rahang (Landmark 172 -> 397)
  drawMeasureLine(
    points.jawLeft,
    points.jawRight,
    '#3B82F6',
    2,
    'Lebar Rahang (L_rahang)',
    `${Math.round(metrics.jawWidth)}px`
  );

  // E. Garis Sudut Rahang (Jaw Angle) di sisi kiri & kanan
  ctx.beginPath();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.8 * scale;
  ctx.moveTo(points.jawUpperLeft.x, points.jawUpperLeft.y);
  ctx.lineTo(points.jawLeft.x, points.jawLeft.y);
  ctx.lineTo(points.chinLeft.x, points.chinLeft.y);
  ctx.moveTo(points.jawUpperRight.x, points.jawUpperRight.y);
  ctx.lineTo(points.jawRight.x, points.jawRight.y);
  ctx.lineTo(points.chinRight.x, points.chinRight.y);
  ctx.stroke();

  // F. Garis IPD & Titik Jangkar (Pupil, Nose Bridge 168/6, & Pelipis)
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.8)';
  ctx.lineWidth = 1.5 * scale;
  ctx.setLineDash([2 * scale, 2 * scale]);
  ctx.moveTo(points.pupilLeft.x, points.pupilLeft.y);
  ctx.lineTo(points.pupilRight.x, points.pupilRight.y);
  ctx.stroke();
  ctx.setLineDash([]);

  drawPoint(points.noseBridge, '#EF4444', 4.5 * scale);
  drawPoint(points.noseBridgeMid, '#F97316', 4.5 * scale);
  drawPoint(points.pupilLeft, '#10B981', 3.5 * scale);
  drawPoint(points.pupilRight, '#10B981', 3.5 * scale);
  drawPoint(points.earLeft, '#8B5CF6', 3.5 * scale);
  drawPoint(points.earRight, '#8B5CF6', 3.5 * scale);

  ctx.restore();
}

/**
 * Mengunduh isi canvas saat ini sebagai file gambar PNG
 */
export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename = 'facefit-virtual-tryon.png'): void {
  try {
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Gagal mengunduh gambar canvas:', error);
    alert('Maaf, gagal menyimpan gambar. Pastikan gambar tidak terkena batasan CORS.');
  }
}
