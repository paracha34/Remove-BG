import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Maximize2,
  MoveHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clampSliderPercent,
  stepZoom,
} from '../utils/imageMath';
import { getOutputFilename } from '../utils/imageValidation';

interface ResultViewProps {
  file: File;
  originalUrl: string;
  resultUrl: string;
  resultBlob: Blob;
  onReset: () => void;
}

const REVEAL_DURATION_MS = 1450;
const RESTING_SPLIT = 50;

export function ResultView({
  file,
  originalUrl,
  resultUrl,
  resultBlob,
  onReset,
}: ResultViewProps) {
  const [sliderPercent, setSliderPercent] = useState(100);
  const [isRevealing, setIsRevealing] = useState(true);
  const [revealFinished, setRevealFinished] = useState(false);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [isDragging, setIsDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopReveal = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsRevealing(false);
  }, []);

  // Automatic glowing wipe reveal from full original (100%) down to 50% split
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setSliderPercent(RESTING_SPLIT);
      setIsRevealing(false);
      setRevealFinished(true);
      return;
    }

    const startTime = performance.now();
    const startVal = 100;
    const endVal = RESTING_SPLIT;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / REVEAL_DURATION_MS);
      // Cubic ease-out for calm, buttery settle
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + (endVal - startVal) * eased);
      setSliderPercent(next);

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        setIsRevealing(false);
        setRevealFinished(true);
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [resultUrl]);

  const updateFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const rawPercent = ((clientX - rect.left) / rect.width) * 100;
    setSliderPercent(clampSliderPercent(rawPercent));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    stopReveal();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateFromClientX(event.clientX);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    stopReveal();
    const step = event.shiftKey ? 10 : 5;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSliderPercent((prev) => clampSliderPercent(prev - step));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSliderPercent((prev) => clampSliderPercent(prev + step));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSliderPercent(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSliderPercent(100);
    }
  };

  const handleDownload = () => {
    const url = URL.createObjectURL(resultBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = getOutputFilename(file.name);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const outputName = getOutputFilename(file.name);

  return (
    <div className="container-max w-full mx-auto md:px-6 py-6 md:py-8 flex flex-col items-center justify-center flex-1">
      <article className="animate-screen-enter w-full max-w-4xl bg-surface/95 backdrop-blur-sm md:border border-outline md:rounded-card md:p-8 md:focal-shadow flex flex-col gap-6">
        {/* Top bar: Status + Zoom controls */}
        <div className="px-6 md:px-0 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="icon-check-pulse w-4 h-4 text-success shrink-0"
              aria-hidden="true"
            />
            <p className="text-[14px] leading-[20px] text-on-surface-variant truncate">
              <span className="hidden sm:inline">Background removed — </span>
              <span className="text-on-surface font-medium">{outputName}</span>
            </p>
          </div>

          <div
            className="flex items-center gap-1 shrink-0"
            role="group"
            aria-label="Zoom controls"
          >
            <button
              type="button"
              onClick={() => setZoom((prev) => stepZoom(prev, 'out'))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="group inline-flex items-center justify-center w-10 h-10 rounded-button bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <ZoomOut className="icon-zoom-pop w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((prev) => stepZoom(prev, 'in'))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="group inline-flex items-center justify-center w-10 h-10 rounded-button bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <ZoomIn className="icon-zoom-pop w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(stepZoom(zoom, 'fit'))}
              className="group inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-button bg-surface border border-outline text-on-surface text-[14px] leading-[20px] font-medium transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <Maximize2 className="icon-zoom-pop icon-fit-expand w-4 h-4" aria-hidden="true" />
              <span>Fit</span>
            </button>
          </div>
        </div>

        {/* Before / After Comparison Slider */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          data-testid="comparison-slider"
          className="animate-cutout-settle relative w-full h-80 md:h-[440px] checkerboard border-y md:border border-outline md:rounded-card overflow-hidden select-none touch-none cursor-ew-resize"
        >
          {/* After layer (transparent PNG over checkerboard) */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-150 ease-out"
            style={{ transform: `scale(${zoom})` }}
          >
            <img
              src={resultUrl}
              alt="Image with background removed"
              draggable={false}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Before layer (original image clipped by slider position) */}
          <div
            className="absolute inset-0 pointer-events-none overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPercent}% 0 0)` }}
          >
            <div
              className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
              style={{ transform: `scale(${zoom})` }}
            >
              <img
                src={originalUrl}
                alt="Original image"
                draggable={false}
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* Corner labels */}
          <span className="absolute top-3 left-3 px-2 py-0.5 rounded-sm bg-surface/90 border border-outline text-[12px] font-medium text-on-surface pointer-events-none">
            Before
          </span>
          <span className="absolute top-3 right-3 px-2 py-0.5 rounded-sm bg-surface/90 border border-outline text-[12px] font-medium text-on-surface pointer-events-none">
            After
          </span>

          {/* Vertical divider line & accessible drag handle */}
          <div
            className={`absolute inset-y-0 w-0.5 bg-surface pointer-events-none ${
              isRevealing ? 'reveal-glow-line' : ''
            }`}
            style={{ left: `${sliderPercent}%`, transform: 'translateX(-50%)' }}
          >
            <div className="absolute inset-y-0 -left-px w-[2px] bg-primary/85" />
            <div
              role="slider"
              tabIndex={0}
              aria-label="Before and after comparison"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sliderPercent}
              onKeyDown={handleKeyDown}
              className={`pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-surface border border-outline focal-shadow flex items-center justify-center text-primary transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
                isDragging ? 'scale-110' : ''
              } ${revealFinished && !isDragging ? 'animate-handle-halo' : ''}`}
            >
              <MoveHorizontal
                className={`w-5 h-5 ${!isDragging ? 'icon-handle-nudge' : ''}`}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Celebratory sparkle pops as cutout reveal settles */}
          {revealFinished && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <Sparkles className="reveal-sparkle-pop absolute top-[26%] right-[22%] w-6 h-6 text-primary" />
              <Sparkles className="reveal-sparkle-pop reveal-sparkle-pop-2 absolute top-[38%] left-[56%] w-5 h-5 text-success" />
              <Sparkles className="reveal-sparkle-pop reveal-sparkle-pop-3 absolute bottom-[28%] right-[30%] w-4 h-4 text-primary/80" />
            </div>
          )}
        </div>

        {/* Actions */}
        <footer className="px-6 md:px-0 flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-between gap-2 md:gap-4 pt-2 md:border-t md:border-outline">
          <button
            type="button"
            onClick={handleDownload}
            className="btn-sheen w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-button bg-primary text-on-primary text-[16px] leading-[24px] font-semibold transition-all duration-150 ease-out hover:bg-primary-hover hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            <Download className="icon-download-bounce w-5 h-5" aria-hidden="true" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-button bg-surface border border-outline text-on-surface text-[16px] leading-[24px] font-semibold transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            Process another image
          </button>
        </footer>
      </article>
    </div>
  );
}
