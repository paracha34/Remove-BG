interface BeforeAfterLoopProps {
  beforeSrc: string;
  afterSrc: string;
  alt: string;
  className?: string;
  objectFitClass?: string;
  /** Optional animation delay in seconds to stagger multiple loops (e.g. thumbnails) */
  delaySec?: number;
  /** Show compact animated Before / No background status label */
  showPhaseLabel?: boolean;
  /** Keep wipe subtle and compact for small sample thumbnails */
  variant?: 'full' | 'thumb';
  /** Optional label prefix such as "Products sample" */
  badgeLabel?: string;
}

export function BeforeAfterLoop({
  beforeSrc,
  afterSrc,
  alt,
  className = '',
  objectFitClass = 'object-cover',
  delaySec = 0,
  showPhaseLabel = false,
  variant = 'full',
  badgeLabel,
}: BeforeAfterLoopProps) {
  const delayStyle =
    delaySec > 0 ? ({ '--ba-delay': `${delaySec}s` } as React.CSSProperties) : undefined;

  return (
    <div
      style={delayStyle}
      className={`ba-loop relative overflow-hidden checkerboard ${
        variant === 'thumb' ? 'ba-loop-thumb' : ''
      } ${className}`}
    >
      {/* After layer: pixel-exact transparent cutout sitting on crisp checkerboard */}
      <img
        src={afterSrc}
        alt={alt}
        draggable={false}
        className={`ba-after-img w-full h-full ${objectFitClass} select-none pointer-events-none`}
      />

      {/* Before layer: original photo WITH background, wiped smoothly away & back */}
      <div
        aria-hidden="true"
        className="ba-before-clip absolute inset-0 overflow-hidden pointer-events-none"
      >
        <img
          src={beforeSrc}
          alt=""
          draggable={false}
          className={`w-full h-full ${objectFitClass} select-none`}
        />
      </div>

      {/* Glowing violet-rose laser wipe divider following the exact clip position */}
      <div
        aria-hidden="true"
        className={`ba-wipe-line pointer-events-none absolute inset-y-0 ${
          variant === 'thumb' ? 'w-[1.5px]' : 'w-[2.5px]'
        }`}
      >
        {variant === 'full' && (
          <span className="ba-wipe-knob absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/95 border border-[#7C65D0]/50 shadow-[0_6px_20px_-4px_rgba(83,0,201,0.5)] flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-gradient-to-tr from-[#5300C9] via-[#C86FD8] to-[#EE9CC0]" />
          </span>
        )}
      </div>

      {/* Optional animated phase indicator pill */}
      {showPhaseLabel && variant === 'full' && (
        <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16121D]/82 text-white border border-white/15 backdrop-blur-md font-mono text-[11px] leading-[14px] font-medium tracking-[0.02em] shadow-md pointer-events-none">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#C86FD8] animate-pulse"
          />
          <span className="relative inline-grid">
            <span className="ba-phase-before col-start-1 row-start-1">
              {badgeLabel ? `${badgeLabel} · With bg` : 'With background'}
            </span>
            <span className="ba-phase-after col-start-1 row-start-1">
              {badgeLabel ? `${badgeLabel} · No bg` : 'Background removed'}
            </span>
          </span>
        </span>
      )}
    </div>
  );
}
