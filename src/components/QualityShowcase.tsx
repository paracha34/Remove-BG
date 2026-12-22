import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SAMPLE_IMAGES, type SampleImage } from '../data/samples';
import { BeforeAfterLoop } from './BeforeAfterLoop';

interface QualityShowcaseProps {
  onTrySample: (sample: SampleImage) => void;
  loadingSampleId?: string | null;
}

export function QualityShowcase({
  onTrySample,
  loadingSampleId,
}: QualityShowcaseProps) {
  const [activeId, setActiveId] = useState(SAMPLE_IMAGES[0].id);
  const [isHovered, setIsHovered] = useState(false);

  const activeSample =
    SAMPLE_IMAGES.find((sample) => sample.id === activeId) ?? SAMPLE_IMAGES[0];

  useEffect(() => {
    if (isHovered) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveId((prev) => {
        const currentIndex = SAMPLE_IMAGES.findIndex((s) => s.id === prev);
        const nextIndex =
          currentIndex === -1 ? 0 : (currentIndex + 1) % SAMPLE_IMAGES.length;
        return SAMPLE_IMAGES[nextIndex].id;
      });
    }, 5200);
    return () => window.clearInterval(timer);
  }, [activeId, isHovered]);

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
        className="text-[32px] md:text-[46px] leading-[1.08] tracking-[-0.025em] font-semibold text-on-background text-center"
      >
        Stunning quality
      </h2>

      {/* Exact Bria category pill tabs */}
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
              onClick={() => setActiveId(sample.id)}
              className={`px-4 py-2 rounded-full text-[14px] leading-[20px] font-medium transition-all duration-200 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                isActive
                  ? 'bg-btn-bg text-btn-fg shadow-[0_8px_18px_-10px_rgba(35,18,63,0.45)]'
                  : 'bg-surface border border-outline text-on-surface-variant hover:text-on-surface hover:border-outline-strong hover:bg-surface-2'
              }`}
            >
              {sample.category}
            </button>
          );
        })}
      </div>

      {/* Large rounded Bria showcase frame with live With bg -> No bg wipe animation */}
      <div className="bria-stage group relative w-full max-w-[600px] aspect-square rounded-[26px] overflow-hidden p-2 transition-transform duration-300 ease-out hover:-translate-y-1">
        <div
          key={activeSample.id}
          className="showcase-fade-in relative w-full h-full rounded-[20px] overflow-hidden"
        >
          <BeforeAfterLoop
            beforeSrc={activeSample.src}
            afterSrc={activeSample.cutoutSrc}
            alt={activeSample.alt}
            className="w-full h-full"
            showPhaseLabel
            badgeLabel={activeSample.category}
            delaySec={0}
          />
        </div>

        {/* Bottom-right exact Bria 'Try this image' floating glass pill */}
        <button
          type="button"
          onClick={() => onTrySample(activeSample)}
          disabled={!!loadingSampleId}
          className="group absolute bottom-4 right-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface/92 backdrop-blur-md border border-outline text-on-surface text-[13.5px] leading-[18px] font-semibold shadow-[0_10px_26px_-10px_rgba(14,11,20,0.28)] transition-all duration-200 ease-out hover:bg-btn-bg hover:text-btn-fg hover:border-transparent active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer disabled:opacity-60"
        >
          <span>
            {loadingSampleId === activeSample.id
              ? 'Opening...'
              : 'Try this image in the demo'}
          </span>
          <ArrowRight
            className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
