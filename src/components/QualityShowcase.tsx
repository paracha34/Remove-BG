import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronsLeftRight, Columns2 } from 'lucide-react';
import { SAMPLE_IMAGES, type SampleImage } from '../data/samples';
import { clampSliderPercent } from '../utils/imageMath';

interface QualityShowcaseProps {
  onTrySample: (sample: SampleImage) => void;
}

export function QualityShowcase({ onTrySample }: QualityShowcaseProps) {
  const [activeId, setActiveId] = useState(SAMPLE_IMAGES[0].id);
  const [sliderPercent, setSliderPercent] = useState(50);
  const [cutoutOnly, setCutoutOnly] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeSample =
    SAMPLE_IMAGES.find((sample) => sample.id === activeId) ?? SAMPLE_IMAGES[0];

  // Auto-cycle categories smoothly when idle (pauses on hover/drag/cutout-only)
  useEffect(() => {
    if (isHovered || isDragging || cutoutOnly) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const idx = SAMPLE_IMAGES.findIndex((s) => s.id === prev);
        return SAMPLE_IMAGES[(idx + 1) % SAMPLE_IMAGES.length].id;
      });
    }, 5200);
    return () => window.clearInterval(timer);
  }, [activeId, isHovered, isDragging, cutoutOnly]);

  const updateFromClientX = (clientX: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    setSliderPercent(clampSliderPercent(((clientX - rect.left) / rect.width) * 100));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (cutoutOnly) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    updateFromClientX(event.clientX);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || cutoutOnly) return;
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
    }
  };

  return (
    <section
      id="stunning-quality"
      aria-labelledby="quality-heading"
      className="flex flex-col items-center gap-7 md:gap-8"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h2
        id="quality-heading"
        className="text-[34px] md:text-[46px] leading-[1.06] tracking-[-0.03em] font-semibold text-on-background text-center"
      >
        Stunning quality
      </h2>

      {/* Exact Bria pill category tabs */}
      <div
        role="tablist"
        aria-label="Example categories"
        className="flex flex-wrap items-center justify-center gap-2"
      >
        {SAMPLE_IMAGES.map((sample) => {
          const isActive = sample.id === activeId;
          return (
            <button
              key={sample.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => {
                setActiveId(sample.id);
                setCutoutOnly(false);
                setSliderPercent(50);
              }}
              className={`btn-tab-animated px-4 py-2 rounded-full text-[14px] leading-[20px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                isActive
                  ? 'bg-btn-bg text-btn-fg shadow-[0_8px_18px_-10px_rgba(35,18,63,0.45)]'
                  : 'bg-surface border border-outline text-on-surface-variant hover:text-on-surface hover:border-accent/40'
              }`}
            >
              {sample.category}
            </button>
          );
        })}
      </div>

      {/* Exact Bria large rounded interactive before/after comparison card */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`bria-card relative w-full max-w-[600px] aspect-square rounded-[28px] overflow-hidden checkerboard select-none touch-none ${
          cutoutOnly ? '' : 'cursor-ew-resize'
        }`}
      >
        {/* Cutout layer on crisp checkerboard */}
        <img
          key={`after-${activeSample.id}`}
          src={activeSample.cutoutSrc}
          alt={activeSample.alt}
          draggable={false}
          className="showcase-fade-in w-full h-full object-cover pointer-events-none"
        />

        {/* Original layer clipped by interactive slider */}
        {!cutoutOnly && (
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none"
            style={{ clipPath: `inset(0 ${100 - sliderPercent}% 0 0)` }}
          >
            <img
              key={`before-${activeSample.id}`}
              src={activeSample.src}
              alt=""
              draggable={false}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Crisp white vertical divider + circular < > handle matching live Bria */}
        {!cutoutOnly && (
          <div
            className="absolute inset-y-0 w-[2px] bg-white/95 shadow-[0_0_10px_rgba(14,11,20,0.2)] pointer-events-none"
            style={{ left: `${sliderPercent}%`, transform: 'translateX(-50%)' }}
          >
            <div
              role="slider"
              tabIndex={0}
              aria-label="Compare the original and the cutout"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={sliderPercent}
              onKeyDown={handleKeyDown}
              className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 border border-black/10 shadow-[0_8px_22px_-6px_rgba(14,11,20,0.3)] flex items-center justify-center text-[#0E0B14] transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <ChevronsLeftRight className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
        )}

        {/* Top-left subtle glass label pill matching live Bria's top-left pill */}
        <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-black/5 text-[#0E0B14] text-[13px] leading-[18px] font-medium shadow-sm">
          <span
            aria-hidden="true"
            className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#5300C9] via-[#A855D8] to-[#EE9CC0]"
          />
          {activeSample.category}
        </span>

        {/* Top-right circular toggle cutout-only button matching live Bria */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setCutoutOnly((prev) => !prev)}
          aria-label={cutoutOnly ? 'Show before and after slider' : 'Show the cutout'}
          aria-pressed={cutoutOnly}
          title={cutoutOnly ? 'Show before and after' : 'Show cutout only'}
          className={`btn-icon-animated absolute top-4 right-4 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            cutoutOnly
              ? 'bg-btn-bg text-btn-fg border-transparent'
              : 'bg-white/88 text-[#0E0B14] border-black/10 hover:bg-white'
          }`}
        >
          <Columns2 className="icon-spin-pop w-4 h-4" aria-hidden="true" />
        </button>

        {/* Bottom-right exact Bria 'Try this image in the demo →' floating glass pill */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onTrySample(activeSample)}
          className="btn-interactive group absolute bottom-4 right-4 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/92 backdrop-blur-md border border-black/10 text-[#0E0B14] text-[13.5px] leading-[18px] font-semibold shadow-[0_10px_26px_-10px_rgba(14,11,20,0.28)] hover:bg-btn-bg hover:text-btn-fg hover:border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
        >
          <span className="relative z-10">Try this image in the demo</span>
          <ArrowRight
            className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
