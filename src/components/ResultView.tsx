import { useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronsLeftRight,
  Download,
  Maximize2,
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
  processingDurationMs?: number;
  onReset: () => void;
}

export function ResultView({
  file,
  originalUrl,
  resultUrl,
  resultBlob,
  processingDurationMs,
  onReset,
}: ResultViewProps) {
  const [sliderPercent, setSliderPercent] = useState(50);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [isDragging, setIsDragging] = useState(false);
  const [backdrop, setBackdrop] = useState<'checker' | 'white' | 'dark'>('checker');
  const stageRef = useRef<HTMLDivElement | null>(null);

  const updateFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    setSliderPercent(
      clampSliderPercent(((clientX - rect.left) / rect.width) * 100)
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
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
      <article className="animate-rise-in bria-card w-full max-w-4xl md:rounded-[28px] md:p-8 flex flex-col gap-6">
        {/* Top bar: Status + Backdrop switcher + Zoom circular controls */}
        <div className="px-6 pt-5 md:p-0 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="w-4 h-4 text-success shrink-0"
              aria-hidden="true"
            />
            <p className="text-[14px] leading-[20px] text-on-surface-variant truncate">
              <span className="hidden sm:inline">Background removed — </span>
              <span className="font-mono text-[13px] text-on-surface font-medium">
                {outputName}
              </span>
              {typeof processingDurationMs === 'number' && (
                <span className="ml-2 inline-flex items-center rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success">
                  Processed in {(processingDurationMs / 1000).toFixed(1)}s
                </span>
              )}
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
                  className={`btn-icon-animated w-6 h-6 rounded-full border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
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
                className="btn-icon-animated group inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-outline text-on-surface hover:bg-surface-2 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
              >
                <ZoomOut className="w-4 h-4 transition-transform duration-200 group-hover:scale-90" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((prev) => stepZoom(prev, 'in'))}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="btn-icon-animated group inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface border border-outline text-on-surface hover:bg-surface-2 disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
              >
                <ZoomIn className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(stepZoom(zoom, 'fit'))}
                className="btn-interactive btn-surface-shine group inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-surface border border-outline text-on-surface text-[13px] leading-[18px] font-medium hover:bg-surface-2 hover:border-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
              >
                <Maximize2 className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:scale-110" aria-hidden="true" />
                <span className="relative z-10">Fit</span>
              </button>
            </div>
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
          className={`relative w-full h-80 md:h-[460px] ${
            backdrop === 'white'
              ? 'bg-white'
              : backdrop === 'dark'
              ? 'bg-[#111216]'
              : 'checkerboard'
          } border-y md:border border-outline md:rounded-[22px] overflow-hidden select-none touch-none cursor-ew-resize transition-colors duration-200`}
        >
          {/* After layer (razor-sharp transparent PNG cutout) */}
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

          {/* Before layer */}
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
                alt="Original image before background removal"
                draggable={false}
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-black/10 text-[12px] font-medium text-[#0E0B14] pointer-events-none">
            Before
          </span>
          <span className="absolute top-3.5 right-3.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-black/10 text-[12px] font-medium text-[#0E0B14] pointer-events-none">
            After
          </span>

          {/* Crisp white divider & accessible handle */}
          <div
            className="absolute inset-y-0 w-[2px] bg-white/95 shadow-[0_0_10px_rgba(14,11,20,0.22)] pointer-events-none"
            style={{ left: `${sliderPercent}%`, transform: 'translateX(-50%)' }}
          >
            <div
              role="slider"
              tabIndex={0}
              aria-label="Before and after comparison slider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sliderPercent}
              onKeyDown={handleKeyDown}
              className={`pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 md:w-10 md:h-10 rounded-full bg-white/95 border border-black/10 shadow-[0_8px_22px_-6px_rgba(14,11,20,0.3)] flex items-center justify-center text-[#0E0B14] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                isDragging ? 'scale-110' : 'hover:scale-105'
              }`}
            >
              <ChevronsLeftRight className="w-5 h-5 md:w-4 md:h-4" aria-hidden="true" />
            </div>
          </div>
        </div>

        <footer className="px-6 pb-6 md:p-0 flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center justify-between gap-2.5 md:gap-4 pt-2 md:border-t md:border-outline md:pt-5">
          <button
            type="button"
            onClick={handleDownload}
            className="btn-browse-bria group w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-8 py-3 rounded-full text-[15.5px] leading-[22px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <Download className="btn-icon-float relative z-10 w-4 h-4 transition-transform duration-300 ease-out group-hover:translate-y-1 group-hover:scale-115" aria-hidden="true" />
            <span className="relative z-10">Download PNG</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="btn-interactive btn-surface-shine w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 py-3 rounded-full bg-surface border border-outline-strong text-on-surface text-[15px] leading-[22px] font-medium hover:bg-btn2-hover hover:border-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            <span className="relative z-10">Process another image</span>
          </button>
        </footer>
      </article>
    </div>
  );
}
