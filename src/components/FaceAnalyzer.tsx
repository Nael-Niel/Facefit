// src/components/FaceAnalyzer.tsx
'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Camera,
  RefreshCw,
  Download,
  Eye,
  EyeOff,
  Sliders,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Timer,
  X,
  Loader2,
  Palette,
  User,
  Video,
  Square,
  Sun,
  Compass,
  CheckCircle2,
} from 'lucide-react';
import {
  ClassificationResult,
  FaceMetrics,
  FaceQualityStatus,
  FaceShapeStabilizer,
  ArPoseSmoother,
  assessFaceQuality,
  classifyFaceShape,
  extractFaceMetrics,
  getFaceLandmarker,
  getVideoFaceLandmarker,
  detectFaceLandmarksVideo,
} from '@/utils/faceGeometry';
import {
  loadImage,
  renderTryOnCanvas,
  downloadCanvasAsPng,
} from '@/utils/canvasRenderer';
import {
  EyewearModel,
  EYEWEAR_CATALOG,
  getRankedFramesForShape,
  FrameColorOption,
  LensTintOption,
  FRAME_COLOR_OPTIONS,
  LENS_TINT_OPTIONS,
} from '@/data/eyewearData';
import { SAMPLE_PHOTOS, SampleFace } from '@/data/samplePhotos';

interface FaceAnalyzerProps {
  onAnalysisComplete: (result: ClassificationResult, defaultEyewear: EyewearModel) => void;
  onReset?: () => void;
  selectedEyewear: EyewearModel | null;
  onSelectEyewear: (eyewear: EyewearModel) => void;
}

export type InputMode = 'upload' | 'snapshot' | 'ar';

export const FaceAnalyzer: React.FC<FaceAnalyzerProps> = ({
  onAnalysisComplete,
  onReset,
  selectedEyewear,
  onSelectEyewear,
}) => {
  // Input Mode State
  const [inputMode, setInputMode] = useState<InputMode>('upload');

  // Application State
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [analysisProgress, setAnalysisProgress] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Source Media State
  const [imageSource, setImageSource] = useState<HTMLImageElement | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraCountdown, setCameraCountdown] = useState<number | null>(null);
  const [isArActive, setIsArActive] = useState<boolean>(false);
  const [arStatusText, setArStatusText] = useState<string>('Menyiapkan AR Live Filter...');

  // Analysis & Render State
  const [currentMetrics, setCurrentMetrics] = useState<FaceMetrics | null>(null);
  const [showFaceMesh, setShowFaceMesh] = useState<boolean>(false);
  const [scaleAdjustment, setScaleAdjustment] = useState<number>(1.0);
  const [offsetYAdjustment, setOffsetYAdjustment] = useState<number>(0);
  const [showFineTune, setShowFineTune] = useState<boolean>(false);
  const [showStyleCustomizer, setShowStyleCustomizer] = useState<boolean>(true);
  const [selectedFrameColor, setSelectedFrameColor] = useState<FrameColorOption | null>(null);
  const [selectedLensTint, setSelectedLensTint] = useState<LensTintOption | null>(null);
  const [isRenderingCanvas, setIsRenderingCanvas] = useState<boolean>(false);
  const [failedThumbnails, setFailedThumbnails] = useState<Record<string, boolean>>({});
  const [faceQuality, setFaceQuality] = useState<FaceQualityStatus | null>(null);
  const [arStability, setArStability] = useState<{
    isStabilized: boolean;
    bufferCount: number;
    windowSize: number;
    stabilityPercent: number;
  } | null>(null);

  // DOM & AR Refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const arVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isArRunningRef = useRef<boolean>(false);
  const isProcessingArFrameRef = useRef<boolean>(false);
  const lastArClassifyTimeRef = useRef<number>(0);
  const lastQualityCheckTimeRef = useRef<number>(0);
  const hasSetArDefaultFrameRef = useRef<boolean>(false);
  const stabilizerRef = useRef<FaceShapeStabilizer>(new FaceShapeStabilizer(18));
  const poseSmootherRef = useRef<ArPoseSmoother>(new ArPoseSmoother(0.45));
  const arOptionsRef = useRef({
    selectedEyewear,
    showFaceMesh,
    scaleAdjustment,
    offsetYAdjustment,
    selectedFrameColor,
    selectedLensTint,
  });

  useEffect(() => {
    arOptionsRef.current = {
      selectedEyewear,
      showFaceMesh,
      scaleAdjustment,
      offsetYAdjustment,
      selectedFrameColor,
      selectedLensTint,
    };
  }, [
    selectedEyewear,
    showFaceMesh,
    scaleAdjustment,
    offsetYAdjustment,
    selectedFrameColor,
    selectedLensTint,
  ]);

  // Redraw canvas whenever imageSrc, eyewear, mesh toggle, analyzing state, or fine-tuning sliders change
  const triggerCanvasRender = useCallback(async () => {
    if (isArActive) return;
    const activeSource = imageSource || imageSrc;
    if (!canvasRef.current || !activeSource || analyzing) return;

    setIsRenderingCanvas(true);
    try {
      await renderTryOnCanvas({
        canvas: canvasRef.current,
        sourceImage: activeSource,
        metrics: currentMetrics,
        selectedEyewear,
        showFaceMesh,
        scaleAdjustment,
        offsetYAdjustment,
        frameColor: selectedFrameColor,
        lensTint: selectedLensTint,
      });
    } catch (err) {
      console.error('Gagal merender kanvas Try-On:', err);
    } finally {
      setIsRenderingCanvas(false);
    }
  }, [
    imageSource,
    imageSrc,
    analyzing,
    currentMetrics,
    selectedEyewear,
    showFaceMesh,
    scaleAdjustment,
    offsetYAdjustment,
    selectedFrameColor,
    selectedLensTint,
  ]);

  useEffect(() => {
    if (isArActive) return;
    let cancelled = false;
    const activeSource = imageSource || imageSrc;
    if (!canvasRef.current || !activeSource || analyzing) return;

    setIsRenderingCanvas(true);
    renderTryOnCanvas({
      canvas: canvasRef.current,
      sourceImage: activeSource,
      metrics: currentMetrics,
      selectedEyewear,
      showFaceMesh,
      scaleAdjustment,
      offsetYAdjustment,
      frameColor: selectedFrameColor,
      lensTint: selectedLensTint,
    })
      .catch((err) => {
        if (!cancelled) {
          console.error('Gagal merender kanvas Try-On:', err);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsRenderingCanvas(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    isArActive,
    imageSource,
    imageSrc,
    analyzing,
    currentMetrics,
    selectedEyewear,
    showFaceMesh,
    scaleAdjustment,
    offsetYAdjustment,
    selectedFrameColor,
    selectedLensTint,
  ]);

  // Window Resize
  useEffect(() => {
    const handleResize = () => triggerCanvasRender();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [triggerCanvasRender]);

  // Helper Cleanup: Hentikan requestAnimationFrame, timer countdown, dan seluruh track kamera
  const stopAllMediaAndAr = useCallback(() => {
    isArRunningRef.current = false;
    isProcessingArFrameRef.current = false;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (arVideoRef.current) {
      arVideoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsArActive(false);
    setCameraCountdown(null);
    stabilizerRef.current.reset();
    poseSmootherRef.current.reset();
    setArStability(null);
    setFaceQuality(null);
  }, []);

  // Cleanup camera stream & AR loop on unmount
  useEffect(() => {
    return () => {
      stopAllMediaAndAr();
    };
  }, [stopAllMediaAndAr]);

  // Callback ref untuk elemen video agar stream langsung terpasang begitu video di-mount
  const setVideoRef = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    if (el && streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch((err) => {
        console.warn('Gagal memutar video otomatis:', err);
      });
    }
  }, []);

  // Pastikan stream terpasang ketika isCameraActive bernilai true
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch((err) => {
        console.warn('Gagal memutar video otomatis:', err);
      });
    }
  }, [isCameraActive]);

  /**
   * Ekstraksi dan Analisis Landmark Wajah menggunakan MediaPipe
   */
  const processImageForLandmarks = async (
    imgElement: HTMLImageElement,
    fallbackHint?: SampleFace
  ) => {
    setAnalyzing(true);
    setErrorMessage(null);
    setAnalysisProgress('Menginisialisasi MediaPipe AI...');

    try {
      setAnalysisProgress('Memindai 478 titik landmark wajah...');
      const landmarker = await getFaceLandmarker();

      // Jalankan deteksi MediaPipe pada elemen gambar
      const detectionResult = landmarker.detect(imgElement);

      if (!detectionResult.faceLandmarks || detectionResult.faceLandmarks.length === 0) {
        if (fallbackHint) {
          useSyntheticFallbackAnalysis(imgElement, fallbackHint);
          return;
        }

        throw new Error(
          'Tidak ada wajah yang terdeteksi. Pastikan wajah Anda menghadap lurus ke depan, memiliki pencahayaan cukup, dan tidak tertutup kacamata/masker.'
        );
      }

      // Deteksi lebih dari 1 wajah
      if (detectionResult.faceLandmarks.length > 1) {
        throw new Error(
          'Terdeteksi lebih dari satu wajah. Harap gunakan foto yang hanya memuat 1 wajah pengguna agar hasil pengukuran akurat.'
        );
      }

      setAnalysisProgress('Menghitung rasio geometri & bentuk wajah...');
      const rawLandmarks = detectionResult.faceLandmarks[0];
      const metrics = extractFaceMetrics(
        rawLandmarks,
        imgElement.naturalWidth || 800,
        imgElement.naturalHeight || 800
      );

      const quality = assessFaceQuality(imgElement, metrics);
      setFaceQuality(quality);

      // Klasifikasi Bentuk Wajah
      const classification = classifyFaceShape(metrics);

      setCurrentMetrics(metrics);
      setImageSource(imgElement);

      // Pilih default kacamata peringkat #1 paling cocok untuk bentuk wajah ini
      const defaultFrame =
        getRankedFramesForShape(classification.shape)[0]?.frame || EYEWEAR_CATALOG[0];

      onSelectEyewear(defaultFrame);
      onAnalysisComplete(classification, defaultFrame);

      // Reset fine-tuning
      setScaleAdjustment(1.0);
      setOffsetYAdjustment(0);
    } catch (err: any) {
      console.error('Error saat analisis wajah:', err);
      setImageSource(null);
      setImageSrc(null);
      setErrorMessage(err.message || 'Terjadi kesalahan saat memproses gambar.');
    } finally {
      setAnalyzing(false);
      setAnalysisProgress('');
    }
  };

  /**
   * Fallback cerdas untuk Sample Photos bawaan jika environment WebGL terbatas
   */
  const useSyntheticFallbackAnalysis = (imgElement: HTMLImageElement, sample: SampleFace) => {
    const width = imgElement.naturalWidth || 400;
    const height = imgElement.naturalHeight || 500;

    const cx = width / 2;
    const cy = height * 0.49;
    const cheekWidth = sample.shapeHint === 'Round' ? width * 0.49 : width * 0.42;
    const faceHeight = cheekWidth * sample.fallbackRatios.lengthToWidth;
    const jawWidth = cheekWidth * sample.fallbackRatios.jawToCheek;
    const foreheadWidth = cheekWidth * sample.fallbackRatios.foreheadToCheek;
    const ipdPx = cheekWidth * 0.46;
    const jawAngleDeg = sample.shapeHint === 'Square' ? 122 : sample.shapeHint === 'Round' ? 139 : 134;

    const metrics: FaceMetrics = {
      faceHeight,
      foreheadWidth,
      cheekboneWidth: cheekWidth,
      jawWidth,
      jawAngleDeg,
      rawCheekboneWidth: cheekWidth,
      ipdPx,
      ipdNormalized: ipdPx,
      templeSpanPx: cheekWidth * 0.98,
      lengthToWidthRatio: sample.fallbackRatios.lengthToWidth,
      jawToCheekRatio: sample.fallbackRatios.jawToCheek,
      foreheadToCheekRatio: sample.fallbackRatios.foreheadToCheek,
      foreheadToJawRatio: sample.fallbackRatios.foreheadToJaw,
      pose: {
        rollRad: 0,
        yawRad: 0,
        pitchRad: 0,
        rollDeg: 0,
        yawDeg: 0,
        pitchDeg: 0,
      },
      isFrontalForClassification: true,
      points: {
        foreheadTop: { x: cx, y: cy - faceHeight * 0.5 },
        chinBottom: { x: cx, y: cy + faceHeight * 0.5 },
        templeLeft: { x: cx - foreheadWidth / 2, y: cy - faceHeight * 0.25 },
        templeRight: { x: cx + foreheadWidth / 2, y: cy - faceHeight * 0.25 },
        cheekLeft: { x: cx - cheekWidth / 2, y: cy },
        cheekRight: { x: cx + cheekWidth / 2, y: cy },
        jawLeft: { x: cx - jawWidth / 2, y: cy + faceHeight * 0.3 },
        jawRight: { x: cx + jawWidth / 2, y: cy + faceHeight * 0.3 },
        jawUpperLeft: { x: cx - cheekWidth * 0.48, y: cy + faceHeight * 0.08 },
        jawUpperRight: { x: cx + cheekWidth * 0.48, y: cy + faceHeight * 0.08 },
        chinLeft: { x: cx - jawWidth * 0.22, y: cy + faceHeight * 0.46 },
        chinRight: { x: cx + jawWidth * 0.22, y: cy + faceHeight * 0.46 },
        eyeLeftOuter: { x: cx - cheekWidth * 0.33, y: cy - faceHeight * 0.09 },
        eyeLeftInner: { x: cx - cheekWidth * 0.15, y: cy - faceHeight * 0.09 },
        eyeRightInner: { x: cx + cheekWidth * 0.15, y: cy - faceHeight * 0.09 },
        eyeRightOuter: { x: cx + cheekWidth * 0.33, y: cy - faceHeight * 0.09 },
        pupilLeft: { x: cx - ipdPx / 2, y: cy - faceHeight * 0.09 },
        pupilRight: { x: cx + ipdPx / 2, y: cy - faceHeight * 0.09 },
        noseBridge: { x: cx, y: cy - faceHeight * 0.11 },
        noseBridgeMid: { x: cx, y: cy - faceHeight * 0.085 },
        noseTip: { x: cx, y: cy + faceHeight * 0.08 },
        earLeft: { x: cx - cheekWidth * 0.47, y: cy - faceHeight * 0.08 },
        earRight: { x: cx + cheekWidth * 0.47, y: cy - faceHeight * 0.08 },
      },
      imageWidth: width,
      imageHeight: height,
    };

    setFaceQuality({
      isFrontal: true,
      isTilted: false,
      poseWarning: null,
      lightingStatus: 'good',
      avgLuminance: 165,
      lightingWarning: null,
    });

    const classification = classifyFaceShape(metrics);
    setCurrentMetrics(metrics);
    setImageSource(imgElement);

    const defaultFrame =
      getRankedFramesForShape(classification.shape)[0]?.frame || EYEWEAR_CATALOG[0];

    onSelectEyewear(defaultFrame);
    onAnalysisComplete(classification, defaultFrame);
  };

  /**
   * Handle File Upload (Picker & Drag Drop)
   */
  const handleFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Harap unggah file gambar yang valid (JPG, PNG, atau WEBP).');
      return;
    }

    if (onReset) onReset();

    const reader = new FileReader();
    reader.onload = async (e) => {
      const resultUrl = e.target?.result as string;
      if (!resultUrl) return;
      setImageSrc(resultUrl);

      try {
        const img = await loadImage(resultUrl);
        await processImageForLandmarks(img);
      } catch (err: any) {
        console.error('Gagal memuat foto unggahan:', err);
        setErrorMessage(err?.message || 'Gagal memuat file gambar yang dipilih.');
      }
    };
    reader.readAsDataURL(file);
  };

  const onFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  /**
   * Handle Built-in Sample Photos
   */
  const handleSelectSample = async (sample: SampleFace) => {
    setErrorMessage(null);
    if (onReset) onReset();
    setImageSrc(sample.url);

    try {
      const img = await loadImage(sample.url);
      await processImageForLandmarks(img, sample);
    } catch (err: any) {
      console.error('Gagal memuat foto sampel:', err);
      setErrorMessage(err?.message || 'Gagal memuat foto sampel.');
    }
  };

  /**
   * Webcam Integration (Snapshot Mode)
   */
  const startCamera = async () => {
    stopAllMediaAndAr();
    setInputMode('snapshot');
    setErrorMessage(null);
    setImageSource(null);
    setImageSrc(null);
    setCurrentMetrics(null);
    if (onReset) onReset();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      setIsCameraActive(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((err) => console.warn(err));
      }
    } catch (err: any) {
      console.error('Gagal mengakses kamera:', err);
      setErrorMessage(
        'Tidak dapat mengakses kamera. Pastikan Anda telah memberikan izin akses kamera di peramban Anda.'
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    stopAllMediaAndAr();
  };

  /**
   * AR Live Filter Mode (Real-Time Webcam Stream + requestAnimationFrame)
   */
  const setArVideoRef = useCallback((el: HTMLVideoElement | null) => {
    arVideoRef.current = el;
    if (el && streamRef.current && isArRunningRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch((err) => {
        console.warn('Gagal memutar stream AR:', err);
      });
    }
  }, []);

  const startArLiveFilter = async () => {
    stopAllMediaAndAr();
    setInputMode('ar');
    setErrorMessage(null);
    setImageSource(null);
    setImageSrc(null);
    setCurrentMetrics(null);
    setArStatusText('Menginisialisasi kamera & model AR...');
    hasSetArDefaultFrameRef.current = false;
    lastArClassifyTimeRef.current = 0;
    lastQualityCheckTimeRef.current = 0;
    stabilizerRef.current.reset();
    poseSmootherRef.current.reset();
    if (onReset) onReset();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      isArRunningRef.current = true;
      setIsArActive(true);
      setScaleAdjustment(1.0);
      setOffsetYAdjustment(0);

      // Pre-warm MediaPipe VIDEO mode landmarker
      await getVideoFaceLandmarker();

      if (!isArRunningRef.current) return;

      if (arVideoRef.current) {
        arVideoRef.current.srcObject = stream;
        await arVideoRef.current.play().catch((err) => console.warn(err));
      }

      setArStatusText('AR Live Aktif — Hadapkan wajah ke kamera');

      const renderArFrame = async () => {
        if (!isArRunningRef.current) return;

        const videoEl = arVideoRef.current;
        const canvasEl = canvasRef.current;

        if (
          videoEl &&
          canvasEl &&
          videoEl.readyState >= 2 &&
          videoEl.videoWidth > 0 &&
          videoEl.videoHeight > 0 &&
          !isProcessingArFrameRef.current
        ) {
          isProcessingArFrameRef.current = true;
          try {
            const now = performance.now();
            const faces = await detectFaceLandmarksVideo(videoEl, now);

            if (!isArRunningRef.current) return;

            let frameMetrics: FaceMetrics | null = null;

            if (faces.length === 1) {
              const rawMetrics = extractFaceMetrics(
                faces[0],
                videoEl.videoWidth,
                videoEl.videoHeight
              );
              frameMetrics = poseSmootherRef.current.smooth(rawMetrics);

              // Jalankan temporal smoothing / majority voting (18 frame saat menghadap lurus)
              const stabilized = stabilizerRef.current.pushFrame(rawMetrics);

              if (now - lastQualityCheckTimeRef.current > 350) {
                lastQualityCheckTimeRef.current = now;
                const quality = assessFaceQuality(videoEl, rawMetrics);
                setFaceQuality(quality);
                setArStability({
                  isStabilized: stabilized.isStabilized,
                  bufferCount: stabilized.bufferCount,
                  windowSize: stabilized.windowSize,
                  stabilityPercent: stabilized.stabilityPercent,
                });
              }

              if (!hasSetArDefaultFrameRef.current || now - lastArClassifyTimeRef.current > 650) {
                lastArClassifyTimeRef.current = now;
                setCurrentMetrics(frameMetrics);

                if (!hasSetArDefaultFrameRef.current) {
                  hasSetArDefaultFrameRef.current = true;
                  const defaultFrame =
                    getRankedFramesForShape(stabilized.result.shape)[0]?.frame ||
                    EYEWEAR_CATALOG[0];

                  onSelectEyewear(defaultFrame);
                  onAnalysisComplete(stabilized.result, defaultFrame);
                } else {
                  const activeFrame =
                    arOptionsRef.current.selectedEyewear || EYEWEAR_CATALOG[0];
                  onAnalysisComplete(stabilized.result, activeFrame);
                }
              }

              if (!rawMetrics.isFrontalForClassification) {
                setArStatusText('AR Live • Mode Putar Kepala (klasifikasi dijeda agar stabil)');
              } else if (stabilized.isStabilized) {
                setArStatusText('AR Live Aktif • Klasifikasi Stabil');
              } else {
                setArStatusText(`AR Live • Menstabilkan bentuk wajah (${stabilized.bufferCount}/${stabilized.windowSize})`);
              }
            } else if (faces.length > 1) {
              poseSmootherRef.current.reset();
              setArStatusText('Terdeteksi >1 wajah — pastikan hanya 1 wajah di kamera');
            } else {
              poseSmootherRef.current.reset();
              setArStatusText('Mencari wajah... hadap lurus ke kamera');
            }

            const opts = arOptionsRef.current;
            await renderTryOnCanvas({
              canvas: canvasEl,
              sourceImage: videoEl,
              metrics: frameMetrics,
              selectedEyewear: frameMetrics ? opts.selectedEyewear : null,
              showFaceMesh: frameMetrics ? opts.showFaceMesh : false,
              scaleAdjustment: opts.scaleAdjustment,
              offsetYAdjustment: opts.offsetYAdjustment,
              frameColor: opts.selectedFrameColor,
              lensTint: opts.selectedLensTint,
            });
          } catch (arErr) {
            console.error('Error pada loop frame AR:', arErr);
          } finally {
            isProcessingArFrameRef.current = false;
          }
        }

        if (isArRunningRef.current) {
          rafIdRef.current = requestAnimationFrame(renderArFrame);
        }
      };

      rafIdRef.current = requestAnimationFrame(renderArFrame);
    } catch (err: any) {
      console.error('Gagal memulai AR Live Filter:', err);
      stopAllMediaAndAr();
      setErrorMessage(
        'Tidak dapat memulai AR Live Filter. Pastikan izin kamera diberikan dan perangkat mendukung WebGL/Canvas.'
      );
    }
  };

  const switchInputMode = (mode: InputMode) => {
    if (mode === inputMode && (mode === 'upload' || isCameraActive || isArActive)) {
      return;
    }

    stopAllMediaAndAr();
    setErrorMessage(null);

    if (mode === 'upload') {
      setInputMode('upload');
      setImageSource(null);
      setImageSrc(null);
      setCurrentMetrics(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      if (onReset) onReset();
    } else if (mode === 'snapshot') {
      startCamera();
    } else if (mode === 'ar') {
      startArLiveFilter();
    }
  };

  // Snapshot from Webcam with 3-second countdown
  const triggerCameraCountdown = () => {
    if (cameraCountdown !== null) return;
    setCameraCountdown(3);

    countdownTimerRef.current = setInterval(() => {
      setCameraCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (countdownTimerRef.current) {
            clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          takeSnapshotNow();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const takeSnapshotNow = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCameraCountdown(null);

    const video = videoRef.current;
    if (!video) return;

    const vWidth = video.videoWidth || 640;
    const vHeight = video.videoHeight || 480;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = vWidth;
    tempCanvas.height = vHeight;

    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    // Flip horizontal agar hasil selfie sesuai dengan apa yang dilihat di preview kamera
    ctx.translate(vWidth, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, vWidth, vHeight);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const dataUrl = tempCanvas.toDataURL('image/png');

    stopCamera();
    setImageSrc(dataUrl);

    loadImage(dataUrl)
      .then((img) => {
        processImageForLandmarks(img);
      })
      .catch((err) => {
        console.error('Gagal memuat hasil tangkapan webcam:', err);
        setErrorMessage('Gagal memuat gambar hasil tangkapan kamera.');
      });
  };

  const resetAnalyzer = () => {
    stopAllMediaAndAr();
    setInputMode('upload');
    setImageSource(null);
    setImageSrc(null);
    setCurrentMetrics(null);
    setErrorMessage(null);
    setScaleAdjustment(1.0);
    setOffsetYAdjustment(0);
    setSelectedFrameColor(null);
    setSelectedLensTint(null);
    setIsRenderingCanvas(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (onReset) {
      onReset();
    }
  };

  const handleDownload = () => {
    if (!canvasRef.current) return;
    downloadCanvasAsPng(
      canvasRef.current,
      `facefit-virtual-tryon-${selectedEyewear?.category || 'frame'}.png`
    );
  };

  return (
    <div className="w-full">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={onFileInputChange}
        accept="image/png, image/jpeg, image/jpg, image/webp"
        className="hidden"
      />

      {/* Hidden Video Source for AR Live Filter */}
      {isArActive && (
        <video
          ref={setArVideoRef}
          autoPlay
          playsInline
          muted
          className="hidden"
        />
      )}

      {/* 3-MODE INPUT SELECTOR BAR */}
      {!analyzing && (
        <div className="mb-5 p-1.5 rounded-2xl bg-white border border-cream-300/80 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => switchInputMode('upload')}
            className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              inputMode === 'upload' && !isCameraActive && !isArActive
                ? 'bg-terracotta-600 text-white shadow-sm'
                : 'text-charcoal-700 hover:bg-cream-100'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>1. Upload Foto</span>
          </button>

          <button
            type="button"
            onClick={() => switchInputMode('snapshot')}
            className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              inputMode === 'snapshot'
                ? 'bg-terracotta-600 text-white shadow-sm'
                : 'text-charcoal-700 hover:bg-cream-100'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>2. Tangkap Foto (Snapshot)</span>
          </button>

          <button
            type="button"
            onClick={() => switchInputMode('ar')}
            className={`inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              inputMode === 'ar' || isArActive
                ? 'bg-olive-700 text-white shadow-sm'
                : 'text-charcoal-700 hover:bg-cream-100'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>3. AR Live Filter</span>
          </button>
        </div>
      )}

      {/* ERROR ALERT */}
      {errorMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start space-x-3 shadow-sm animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-bold">Deteksi Wajah Belum Berhasil</h4>
            <p className="text-xs mt-1 text-rose-700 leading-relaxed">{errorMessage}</p>
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => setErrorMessage(null)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition"
              >
                Tutup Pesan
              </button>
              <button
                onClick={() => handleSelectSample(SAMPLE_PHOTOS[0])}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-50 text-rose-800 transition"
              >
                Gunakan Contoh Foto Siap Pakai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. STATE AWAL: SELEKSI SUMBER FOTO */}
      {!imageSource && !imageSrc && !isCameraActive && !isArActive && !analyzing && (
        <div className="bg-white rounded-3xl border border-cream-300/80 shadow-lg p-6 sm:p-10 text-center">
          <div className="max-w-xl mx-auto">
            {/* Guide Icon */}
            <div className="w-16 h-16 rounded-2xl bg-terracotta-100 text-terracotta-600 mx-auto flex items-center justify-center mb-4 shadow-inner">
              <Upload className="w-8 h-8" />
            </div>

            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
              Unggah Foto atau Coba AR Live Filter
            </h3>
            <p className="text-xs sm:text-sm text-charcoal-500 mt-2 leading-relaxed">
              Untuk hasil presisi optimal: pastikan wajah menghadap lurus ke depan, pencahayaan merata,
              dan tanpa kacamata atau rambut yang menutupi dahi.
            </p>

            {/* Primary Action Buttons */}
            <div className="mt-8 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => {
                  setInputMode('upload');
                  fileInputRef.current?.click();
                }}
                disabled={analyzing}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-5 py-3.5 rounded-xl font-medium text-sm text-white bg-terracotta-600 hover:bg-terracotta-700 active:scale-[0.99] transition shadow-md shadow-terracotta-600/25"
              >
                <Upload className="w-4 h-4" />
                <span>Pilih Foto dari Galeri</span>
              </button>

              <button
                onClick={startCamera}
                disabled={analyzing}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-5 py-3.5 rounded-xl font-medium text-sm text-charcoal-800 bg-cream-100 hover:bg-cream-200 border border-cream-300 transition"
              >
                <Camera className="w-4 h-4 text-terracotta-600" />
                <span>Tangkap Foto (Snapshot)</span>
              </button>

              <button
                onClick={startArLiveFilter}
                disabled={analyzing}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 px-5 py-3.5 rounded-xl font-medium text-sm text-white bg-olive-700 hover:bg-olive-800 active:scale-[0.99] transition shadow-md shadow-olive-700/20"
              >
                <Video className="w-4 h-4" />
                <span>AR Live Filter</span>
              </button>
            </div>

            {/* Dropzone Divider */}
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-cream-300" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white text-charcoal-400 font-medium uppercase tracking-wider">
                  atau coba dengan contoh foto siap pakai
                </span>
              </div>
            </div>

            {/* 3 Built-in Sample Photos */}
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => handleSelectSample(sample)}
                    disabled={analyzing}
                    className="group relative p-3 rounded-2xl bg-cream-50 hover:bg-white border border-cream-200 hover:border-terracotta-300 hover:shadow-md transition text-left flex items-center space-x-3"
                  >
                    <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-stone-200 border border-cream-300 shadow-sm flex items-center justify-center">
                      {failedThumbnails[sample.id] ? (
                        <User className="w-6 h-6 text-stone-500" />
                      ) : (
                        <img
                          src={sample.url}
                          alt={sample.name}
                          className="w-full h-full object-cover"
                          onError={() =>
                            setFailedThumbnails((prev) => ({
                              ...prev,
                              [sample.id]: true,
                            }))
                          }
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-charcoal-800 group-hover:text-terracotta-600 transition truncate">
                        {sample.name}
                      </div>
                      <div className="text-[11px] text-charcoal-400 mt-0.5 truncate">
                        {sample.gender} • Demo Cepat
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-charcoal-400 mt-3">
                Klik salah satu contoh untuk langsung menguji sistem tanpa perlu mencari foto.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. STATE KAMERA AKTIF */}
      {isCameraActive && (
        <div className="bg-white rounded-3xl border border-cream-300/80 shadow-lg p-6 sm:p-8 text-center max-w-2xl mx-auto">
          {/* Header Status Kamera */}
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-cream-200">
            <div className="flex items-center space-x-2 text-xs font-bold text-charcoal-800 uppercase tracking-wider">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span>Kamera Aktif</span>
            </div>
            <span className="text-xs text-charcoal-500">Posisikan wajah Anda di dalam garis panduan</span>
          </div>

          <div className="relative rounded-2xl overflow-hidden bg-charcoal-900 aspect-[4/3] max-w-lg mx-auto shadow-inner flex items-center justify-center">
            <video
              ref={setVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {/* Countdown Overlay */}
            {cameraCountdown !== null && (
              <div className="absolute inset-0 bg-charcoal-950/70 backdrop-blur-xs flex flex-col items-center justify-center">
                <div className="text-white text-8xl font-serif font-bold animate-bounce drop-shadow-md">
                  {cameraCountdown}
                </div>
                <div className="text-cream-200 text-sm font-semibold tracking-wider mt-2 uppercase">
                  Siap-siap berpose...
                </div>
              </div>
            )}

            {/* Face Alignment Frame Guide */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-56 h-72 border-2 border-dashed border-white/70 rounded-full shadow-lg shadow-black/20" />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {/* Tombol Ambil Langsung */}
            <button
              onClick={takeSnapshotNow}
              disabled={cameraCountdown !== null}
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl font-bold text-sm text-white bg-terracotta-600 hover:bg-terracotta-700 active:scale-[0.99] transition shadow-md shadow-terracotta-600/25"
            >
              <Camera className="w-4 h-4" />
              <span>Ambil Foto Langsung</span>
            </button>

            {/* Tombol Countdown 3 Detik */}
            <button
              onClick={triggerCameraCountdown}
              disabled={cameraCountdown !== null}
              className="inline-flex items-center space-x-2 px-5 py-3 rounded-xl font-semibold text-sm text-charcoal-800 bg-cream-100 hover:bg-cream-200 border border-cream-300 transition"
            >
              <Timer className="w-4 h-4 text-terracotta-600" />
              <span>Hitung Mundur (3s)</span>
            </button>

            {/* Tombol Batal */}
            <button
              onClick={stopCamera}
              className="inline-flex items-center space-x-1.5 px-4 py-3 rounded-xl font-medium text-sm text-charcoal-700 hover:bg-cream-200 transition"
            >
              <X className="w-4 h-4" />
              <span>Batal</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. STATE SCANNING / ANALYZING ANIMATION */}
      {analyzing && (
        <div className="bg-white rounded-3xl border border-cream-300/80 shadow-lg p-10 sm:p-14 text-center max-w-xl mx-auto">
          <div className="relative w-24 h-24 mx-auto mb-6 flex items-center justify-center">
            {/* Pulsing rings */}
            <div className="absolute inset-0 rounded-full bg-terracotta-200/50 animate-ping" />
            <div className="relative w-20 h-20 rounded-full bg-terracotta-100 flex items-center justify-center text-terracotta-600 shadow-md">
              <Sparkles className="w-10 h-10 animate-spin stroke-[1.5]" />
            </div>
          </div>

          <h3 className="font-serif text-2xl font-bold text-charcoal-900">
            Menganalisis Geometri Wajah
          </h3>
          <p className="text-sm text-terracotta-600 font-medium mt-2 animate-pulse">
            {analysisProgress || 'Memproses MediaPipe Face Landmarker...'}
          </p>
          <div className="w-48 h-1.5 bg-cream-200 rounded-full mx-auto mt-4 overflow-hidden">
            <div className="w-full h-full bg-terracotta-500 rounded-full animate-[shimmer_1.5s_infinite]" />
          </div>
        </div>
      )}

      {/* 4. STATE HASIL: CANVAS INTERAKTIF & KONTROL VIRTUAL TRY-ON (STATIS & AR LIVE) */}
      {(imageSource || imageSrc || isArActive) && !analyzing && (
        <div className="bg-white rounded-3xl border border-cream-300/80 shadow-md p-4 sm:p-6 space-y-4">
          {/* Header Kontrol Canvas */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-cream-200">
            <div className="flex items-center space-x-2">
              <span
                className={`w-2.5 h-2.5 rounded-full animate-pulse ${
                  isArActive ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
              />
              <span className="text-xs font-bold uppercase tracking-wider text-charcoal-700">
                {isArActive ? 'LIVE AR Filter Canvas' : 'Interactive Try-On Canvas'}
              </span>
              {selectedEyewear && (
                <span className="text-xs text-charcoal-400 hidden sm:inline">
                  • {selectedEyewear.name}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Toggle Face Mesh */}
              <button
                onClick={() => setShowFaceMesh((prev) => !prev)}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  showFaceMesh
                    ? 'bg-terracotta-100 text-terracotta-800 border-terracotta-300'
                    : 'bg-cream-100 text-charcoal-700 border-cream-300 hover:bg-cream-200'
                }`}
                title="Tampilkan garis ukur dahi, tulang pipi, dan rahang"
              >
                {showFaceMesh ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showFaceMesh ? 'Sembunyikan Face Mesh' : 'Tampilkan Titik Geometri'}</span>
              </button>

              {/* Toggle Kustomisasi Gaya */}
              <button
                onClick={() => setShowStyleCustomizer((prev) => !prev)}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  showStyleCustomizer
                    ? 'bg-terracotta-100 text-terracotta-800 border-terracotta-300'
                    : 'bg-cream-100 text-charcoal-700 border-cream-300 hover:bg-cream-200'
                }`}
                title="Kustomisasi warna bingkai dan tint lensa"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Kustomisasi Gaya</span>
              </button>

              {/* Toggle Fine Tune */}
              <button
                onClick={() => setShowFineTune((prev) => !prev)}
                className={`inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                  showFineTune
                    ? 'bg-olive-100 text-olive-800 border-olive-300'
                    : 'bg-cream-100 text-charcoal-700 border-cream-300 hover:bg-cream-200'
                }`}
                title="Sesuaikan ukuran dan posisi kacamata secara manual"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Fine-Tuning</span>
              </button>
            </div>
          </div>

          {/* Kustomisasi Gaya Panel (Frame Colors & Lens Tints) */}
          {showStyleCustomizer && (
            <div className="p-4 rounded-xl bg-cream-50 border border-cream-300 text-xs space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between font-bold text-charcoal-800">
                <span className="flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-terracotta-600" />
                  <span>Kustomisasi Gaya (Real-Time Swatch)</span>
                </span>
                {(selectedFrameColor || selectedLensTint) && (
                  <button
                    onClick={() => {
                      setSelectedFrameColor(null);
                      setSelectedLensTint(null);
                    }}
                    className="text-[11px] text-terracotta-600 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Warna Default
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* Frame Color Swatches */}
                <div>
                  <div className="flex items-center justify-between text-charcoal-600 mb-2">
                    <span>Warna Bingkai:</span>
                    <span className="font-semibold text-charcoal-900">
                      {selectedFrameColor ? selectedFrameColor.name : 'Original'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {FRAME_COLOR_OPTIONS.map((color) => {
                      const isActive = selectedFrameColor?.id === color.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() =>
                            setSelectedFrameColor((prev) => (prev?.id === color.id ? null : color))
                          }
                          title={color.name}
                          aria-label={`Pilih warna bingkai ${color.name}`}
                          className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 ${
                            isActive
                              ? 'ring-2 ring-offset-2 ring-terracotta-600 border-white scale-110'
                              : 'border-charcoal-300/80'
                          }`}
                          style={{ backgroundColor: color.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Lens Tint Swatches */}
                <div>
                  <div className="flex items-center justify-between text-charcoal-600 mb-2">
                    <span>Tint Lensa:</span>
                    <span className="font-semibold text-charcoal-900">
                      {selectedLensTint ? selectedLensTint.name : 'Original'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {LENS_TINT_OPTIONS.map((tint) => {
                      const isActive = selectedLensTint?.id === tint.id;
                      const isClear = tint.id === 'clear';
                      return (
                        <button
                          key={tint.id}
                          type="button"
                          onClick={() =>
                            setSelectedLensTint((prev) => (prev?.id === tint.id ? null : tint))
                          }
                          title={tint.name}
                          aria-label={`Pilih tint lensa ${tint.name}`}
                          className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 ${
                            isActive
                              ? 'ring-2 ring-offset-2 ring-olive-600 border-white scale-110'
                              : 'border-charcoal-300/80'
                          }`}
                          style={{
                            backgroundColor: isClear ? '#F8FAFC' : tint.hex,
                            opacity: isClear ? 1 : 0.85,
                            backgroundImage: isClear
                              ? 'linear-gradient(135deg, #FFFFFF 45%, #CBD5E1 45%, #CBD5E1 55%, #FFFFFF 55%)'
                              : undefined,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Fine Tuning Panel (Collapsible) */}
          {showFineTune && (
            <div className="p-4 rounded-xl bg-cream-50 border border-cream-300 text-xs space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between font-bold text-charcoal-800">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-terracotta-600" />
                  <span>Koreksi Posisi & Skala Manual</span>
                </span>
                <button
                  onClick={() => {
                    setScaleAdjustment(1.0);
                    setOffsetYAdjustment(0);
                  }}
                  className="text-[11px] text-terracotta-600 hover:underline flex items-center gap-1 font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset ke Rekomendasi AI
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {/* Scale Slider */}
                <div>
                  <div className="flex justify-between text-charcoal-600 mb-1">
                    <span>Skala Ukuran Frame:</span>
                    <span className="font-bold text-charcoal-900">{Math.round(scaleAdjustment * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.80"
                    max="1.30"
                    step="0.01"
                    value={scaleAdjustment}
                    onChange={(e) => setScaleAdjustment(parseFloat(e.target.value))}
                    className="w-full accent-terracotta-600 cursor-pointer"
                  />
                </div>

                {/* Vertical Offset Slider */}
                <div>
                  <div className="flex justify-between text-charcoal-600 mb-1">
                    <span>Posisi Vertikal (Tinggi Bridge):</span>
                    <span className="font-bold text-charcoal-900">{offsetYAdjustment > 0 ? `+${offsetYAdjustment}` : offsetYAdjustment} px</span>
                  </div>
                  <input
                    type="range"
                    min="-40"
                    max="40"
                    step="1"
                    value={offsetYAdjustment}
                    onChange={(e) => setOffsetYAdjustment(parseInt(e.target.value, 10))}
                    className="w-full accent-terracotta-600 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Canvas Wrapper */}
          <div className="relative rounded-2xl overflow-hidden bg-charcoal-950 flex items-center justify-center shadow-inner min-h-[360px] sm:min-h-[460px]">
            <canvas
              ref={canvasRef}
              className="max-h-[560px] w-auto max-w-full object-contain mx-auto transition-transform"
            />
            {isArActive && (
              <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-charcoal-950/75 backdrop-blur-xs text-white text-[11px] font-semibold border border-white/15">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>{arStatusText}</span>
                </div>

                {arStability && (
                  <div
                    className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-xs ${
                      arStability.isStabilized
                        ? 'bg-emerald-950/75 text-emerald-200 border-emerald-400/30'
                        : 'bg-amber-950/75 text-amber-200 border-amber-400/30'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>
                      {arStability.isStabilized
                        ? 'Stabil (18-Frame Lock)'
                        : `Stabilisasi ${arStability.bufferCount}/${arStability.windowSize}`}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Indikator Posisi Wajah Miring / Pencahayaan Kurang */}
            {faceQuality && (faceQuality.poseWarning || faceQuality.lightingWarning) && (
              <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-1.5 pointer-events-none">
                {faceQuality.poseWarning && (
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-amber-950/85 backdrop-blur-xs text-amber-100 text-[11px] font-medium border border-amber-400/40 shadow-md self-start">
                    <Compass className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>{faceQuality.poseWarning}</span>
                  </div>
                )}
                {faceQuality.lightingWarning && (
                  <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-amber-950/85 backdrop-blur-xs text-amber-100 text-[11px] font-medium border border-amber-400/40 shadow-md self-start">
                    <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>{faceQuality.lightingWarning}</span>
                  </div>
                )}
              </div>
            )}

            {isRenderingCanvas && !isArActive && (
              <div className="absolute inset-0 bg-charcoal-950/60 backdrop-blur-[2px] flex items-center justify-center">
                <div className="inline-flex items-center space-x-2.5 px-4 py-2.5 rounded-xl bg-white/95 text-charcoal-900 text-xs font-semibold shadow-lg">
                  <Loader2 className="w-4 h-4 text-terracotta-600 animate-spin" />
                  <span>Rendering Try-On...</span>
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {isArActive ? (
              <button
                onClick={resetAnalyzer}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Hentikan AR</span>
              </button>
            ) : (
              <button
                onClick={resetAnalyzer}
                className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-charcoal-700 bg-cream-100 hover:bg-cream-200 border border-cream-300 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Ganti Foto / Ulangi</span>
              </button>
            )}

            <button
              onClick={handleDownload}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-terracotta-600 hover:bg-terracotta-700 active:scale-[0.99] transition shadow-md shadow-terracotta-600/20"
            >
              <Download className="w-4 h-4" />
              <span>{isArActive ? 'Ambil Screenshot AR (PNG)' : 'Download Hasil Try-On (PNG)'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
