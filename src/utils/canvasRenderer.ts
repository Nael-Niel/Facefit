// src/utils/canvasRenderer.ts

import { EyewearModel } from '@/data/eyewearData';
import { FaceMetrics } from './faceGeometry';

export interface RenderOptions {
  canvas: HTMLCanvasElement;
  sourceImage: HTMLImageElement | string;
  metrics: FaceMetrics | null;
  selectedEyewear: EyewearModel | null;
  showFaceMesh: boolean;
  scaleAdjustment?: number;
  offsetYAdjustment?: number;
}

const svgImageCache = new Map<string, HTMLImageElement>();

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
 * Mendapatkan elemen HTMLImageElement dari string SVG kacamata dengan penanganan error Blob URL.
 */
export function getOrCreateSvgImage(eyewear: EyewearModel): Promise<HTMLImageElement> {
  const cached = svgImageCache.get(eyewear.id);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }

  return new Promise((resolve, reject) => {
    let blobUrl: string | null = null;
    try {
      const blob = new Blob([eyewear.svgString], { type: 'image/svg+xml;charset=utf-8' });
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
      svgImageCache.set(eyewear.id, img);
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
 * Fungsi utama render canvas dengan urutan ketat:
 * 1. Clear Canvas
 * 2. Draw Base Image
 * 3. Draw Mesh / Landmark Lines (jika showFaceMesh === true)
 * 4. Draw Glasses Overlay (Auto-Scaling 1.15 * L_pipi, Auto-Rotation theta, Center Snapping Landmark 168)
 */
export async function renderTryOnCanvas({
  canvas,
  sourceImage,
  metrics,
  selectedEyewear,
  showFaceMesh,
  scaleAdjustment = 1.0,
  offsetYAdjustment = 0,
}: RenderOptions): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const baseImg =
    typeof sourceImage === 'string' ? await loadImage(sourceImage) : sourceImage;

  if (!baseImg.complete || baseImg.naturalWidth === 0 || baseImg.naturalHeight === 0) {
    throw new Error('Foto dasar belum siap atau memiliki dimensi tidak valid.');
  }

  const width = baseImg.naturalWidth;
  const height = baseImg.naturalHeight;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // 1. Clear Canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. Draw Base Image
  ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);

  if (!metrics) return;

  // 3. Draw Mesh / Landmark Lines (Jika showFaceMesh aktif)
  if (showFaceMesh) {
    drawFaceGeometryMesh(ctx, metrics);
  }

  // 4. Draw Glasses Overlay
  if (selectedEyewear) {
    try {
      const eyewearImg = await getOrCreateSvgImage(selectedEyewear);

      const { eyeLeftOuter, eyeRightOuter, noseBridge, cheekLeft, cheekRight } = metrics.points;

      // Auto-Rotation: theta = atan2(y263 - y33, x263 - x33)
      const dEyeX = eyeRightOuter.x - eyeLeftOuter.x;
      const dEyeY = eyeRightOuter.y - eyeLeftOuter.y;
      const angle = Math.atan2(dEyeY, dEyeX);

      // Auto-Scaling: 1.15 * L_pipi dikalikan faktor fine-tuning
      const cheekWidth = Math.sqrt(
        Math.pow(cheekRight.x - cheekLeft.x, 2) + Math.pow(cheekRight.y - cheekLeft.y, 2)
      );
      const baseWidth = cheekWidth * 1.15;
      const glassesWidth = baseWidth * scaleAdjustment;
      const aspectRatio = selectedEyewear.frameHeight / selectedEyewear.frameWidth;
      const glassesHeight = glassesWidth * aspectRatio;

      // Center Snapping pada Landmark 168 (Nose Bridge) + fine-tuning offset Y lokal
      const perpX = -Math.sin(angle);
      const perpY = Math.cos(angle);
      const naturalBridgeOffset = -glassesHeight * 0.04;
      const totalOffsetY = naturalBridgeOffset + offsetYAdjustment;

      const centerX = noseBridge.x + perpX * totalOffsetY;
      const centerY = noseBridge.y + perpY * totalOffsetY;

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle);
      ctx.drawImage(
        eyewearImg,
        -glassesWidth / 2,
        -glassesHeight / 2,
        glassesWidth,
        glassesHeight
      );
      ctx.restore();
    } catch (err) {
      console.error('Error saat merender kacamata di canvas:', err);
    }
  }
}

/**
 * Menggambar visualisasi garis pengukuran geometri wajah dan titik-titik landmark
 */
function drawFaceGeometryMesh(ctx: CanvasRenderingContext2D, metrics: FaceMetrics) {
  const { points } = metrics;
  const scale = Math.max(1, ctx.canvas.width / 800);

  ctx.save();

  const drawMeasureLine = (
    p1: { x: number; y: number },
    p2: { x: number; y: number },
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

  function drawPoint(p: { x: number; y: number }, color: string, radius: number) {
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

  // E. Titik Nose Bridge & Mata
  drawPoint(points.noseBridge, '#EF4444', 5 * scale);
  drawPoint(points.eyeLeftOuter, '#10B981', 3.5 * scale);
  drawPoint(points.eyeRightOuter, '#10B981', 3.5 * scale);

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
