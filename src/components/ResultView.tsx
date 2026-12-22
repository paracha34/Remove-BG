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
  const [backdrop, setBackdrop] = useState<'checker' | 'white' | 'dark'>('checker');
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
    <div className="container-max w-full mx-auto md:px-6 py-6 md:py-10 flex flex-col items-center justify-center flex-1">
      <article className="animate-screen-enter bria-stage w-full max-w-4xl md:rounded-[28px] md:p-8 flex flex-col gap-6">
        {/* Top bar: Status + Zoom circular controls */}
        <div className="px-6 pt-5 md:p-0 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="icon-check-pulse w-4 h-4 text-success shrink-0"
              aria-hidden="true"
            />
            <p className="text-[14px] leading-[20px] text-on-surface-variant truncate">
              <span className="hidden sm:inline">Background removed — </span>
              <span className="font-mono text-[13px] text-on-surface font-medium">
                {outputName}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-full bg-surface-2 border border-outline"
              role="group"
              aria-label="Preview backdrop"
            >
              {(
                [
                  { id: 'checker', label: 'Transparent checkerboard', className: 'checkerboard' },
                  { id: 'white', label: 'White background', className: 'bg-white' },
                  { id: 'dark', label: 'Dark background', className: 'bg-[#111216]' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setBackdrop(option.id)}
                  aria-label={option.label}
                  aria-pressed={backdrop === option.id}
                  title={option.label}
                  className={`w-6 h-6 rounded-full border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    option.className
                  } ${
                    backdrop === option.id
                      ? 'border-accent ring-2 ring-accent/35 scale-105'
                      : 'border-outline-strong opacity-80 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            <div
              className="flex items-center gap-1.5 shrink-0"
              role="group"
              aria-label="Zoom controls"
            >
            <button
              type="button"
              onClick={() => setZoom((prev) => stepZoom(prev, 'out'))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="group inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-surface-2 hover:border-outline-strong active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              <ZoomOut className="icon-zoom-pop w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((prev) => stepZoom(prev, 'in'))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="group inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-outline text-on-surface transition-all duration-150 ease-out hover:bg-surface-2 hover:border-outline-strong active:scale-95 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              <ZoomIn className="icon-zoom-pop w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(stepZoom(zoom, 'fit'))}
              className="group inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-surface border border-outline text-on-surface text-[13px] leading-[18px] font-medium transition-all duration-150 ease-out hover:bg-surface-2 hover:border-outline-strong active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
            >
              <Maximize2 className="icon-zoom-pop icon-fit-expand w-3.5 h-3.5" aria-hidden="true" />
              <span>Fit</span>
            </button>
            </div>
          </div>
        </div>

        {/* Before / After Comparison Slider matching Bria's clean stage */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          data-testid="comparison-slider"
          className={`animate-cutout-settle relative w-full h-80 md:h-[460px] ${
            backdrop === 'white'
              ? 'bg-white'
              : backdrop === 'dark'
              ? 'bg-[#111216]'
              : 'checkerboard'
          } border-y md:border border-outline md:rounded-[22px] overflow-hidden select-none touch-none cursor-ew-resize transition-colors duration-200`}
        >
          {/* After layer (transparent PNG over chosen backdrop) */}
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-150 ease-out"
            style={{ transform: `scale(${zoom})` }}
          >
            <img
              src={resultUrl}
              alt="Image with background removed"
              draggable={false}
              className={`w-full h-full object-contain ${
                revealFinished && !isDragging && zoom === MIN_ZOOM
                  ? 'img-cutout-float'
                  : ''
              }`}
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

          {/* Glass pill corner labels */}
          <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-surface/85 backdrop-blur-md border border-outline text-[12px] font-medium text-on-surface pointer-events-none">
            Before
          </span>
          <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-surface/85 backdrop-blur-md border border-outline text-[12px] font-medium text-on-surface pointer-events-none">
            After
          </span>

          {/* Crisp vertical divider & accessible circular handle */}
          <div
            className={`absolute inset-y-0 w-[2px] bg-white/95 pointer-events-none ${
              isRevealing ? 'reveal-glow-line' : ''
            }`}
            style={{ left: `${sliderPercent}%`, transform: 'translateX(-50%)' }}
          >
            <div
              role="slider"
              tabIndex={0}
              aria-label="Before and after comparison"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sliderPercent}
              onKeyDown={handleKeyDown}
              className={`pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-surface/95 backdrop-blur-md border border-outline-strong focal-shadow flex items-center justify-center text-on-surface transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                isDragging ? 'scale-110' : ''
              } ${revealFinished && !isDragging ? 'animate-handle-halo' : ''}`}
            >
              <MoveHorizontal
                className={`w-4 h-4 ${!isDragging ? 'icon-handle-nudge' : ''}`}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Celebratory sparkle pops as cutout reveal settles */}
          {revealFinished && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <Sparkles className="reveal-sparkle-pop absolute top-[26%] right-[22%] w-6 h-6 text-accent" />
              <Sparkles className="reveal-sparkle-pop reveal-sparkle-pop-2 absolute top-[38%] left-[56%] w-5 h-5 text-[#C86FD8]" />
              <Sparkles className="reveal-sparkle-pop reveal-sparkle-pop-3 absolute bottom-[28%] right-[30%] w-4 h-4 text-[#EE9CC0]" />
            </div>
          )}
        </div>

        {/* Actions */}
        <footer className="px-6 pb-6 md:p-0 flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-between gap-2.5 md:gap-4 pt-2 md:border-t md:border-outline md:pt-5">
          <button
            type="button"
            onClick={handleDownload}
            className="btn-sheen w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-8 py-3 rounded-full text-[15.5px] leading-[22px] font-semibold transition-all duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <Download className="icon-download-bounce w-4 h-4" aria-hidden="true" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 py-3 rounded-full bg-surface border border-outline-strong text-on-surface text-[15px] leading-[22px] font-medium transition-all duration-150 ease-out hover:bg-btn2-hover active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            Process another image
          </button>
        </footer>
      </article>
    </div>
  );
}
