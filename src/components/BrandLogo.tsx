import { useId } from 'react';

interface BrandLogoProps {
  size?: 'md' | 'sm';
  showWordmark?: boolean;
  showDivider?: boolean;
}

/**
 * Bespoke animated studio emblem ("Prism Cutout"):
 * A rounded squircle lens framed by a rotating iridescent ring, containing a
 * transparent checkerboard backing, a sculpted floating foreground plane, a
 * diagonal laser sweep, and a pulsing four-point studio sparkle.
 */
export function BrandLogo({
  size = 'md',
  showWordmark = true,
  showDivider = false,
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradBg = `logo-bg-${uid}`;
  const gradPlane = `logo-plane-${uid}`;
  const gradSlice = `logo-slice-${uid}`;
  const clipLens = `logo-clip-${uid}`;

  const isSmall = size === 'sm';
  const boxSize = isSmall ? 'w-8 h-8' : 'w-10 h-10';
  const iconSize = 'w-full h-full';
  const wordSize = isSmall
    ? 'text-[14px] leading-[20px]'
    : 'text-[15.5px] leading-[22px]';

  return (
    <span className="prism-logo group inline-flex items-center gap-2.5 sm:gap-3 shrink-0 select-none">
      {/* Rotating iridescent outer halo + sculpted squircle mark */}
      <span className={`prism-logo-shell relative inline-flex items-center justify-center rounded-[13px] ${boxSize} shrink-0`}>
        <span className="prism-logo-ring" aria-hidden="true" />
        <span className="prism-logo-core relative z-10 inline-flex items-center justify-center w-full h-full rounded-[11px] overflow-hidden">
          <svg
            viewBox="0 0 40 40"
            className={`${iconSize} block`}
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradBg} x1="4" y1="3" x2="36" y2="38" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#1B1035" />
                <stop offset="48%" stopColor="#3F0EA3" />
                <stop offset="100%" stopColor="#8325B8" />
              </linearGradient>
              <linearGradient id={gradPlane} x1="12" y1="9" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                <stop offset="55%" stopColor="#F5D0FE" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.92" />
              </linearGradient>
              <linearGradient id={gradSlice} x1="10" y1="31" x2="31" y2="8" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="65%" stopColor="#F472B6" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#5300C9" stopOpacity="0" />
              </linearGradient>
              <clipPath id={clipLens}>
                <rect x="1.5" y="1.5" width="37" height="37" rx="10" />
              </clipPath>
            </defs>

            <g clipPath={`url(#${clipLens})`}>
              {/* Studio violet backdrop */}
              <rect x="0" y="0" width="40" height="40" fill={`url(#${gradBg})`} />

              {/* Soft ambient radial bloom inside lens */}
              <circle cx="30" cy="9" r="14" fill="#F472B6" fillOpacity="0.34" />
              <circle cx="9" cy="33" r="13" fill="#38BDF8" fillOpacity="0.28" />

              {/* Subtle back checkerboard tiles (representing removed background) */}
              <g className="prism-back-plate" opacity="0.92">
                <rect x="9" y="14" width="16" height="16" rx="4.5" fill="#120926" fillOpacity="0.45" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1" />
                <rect x="11.5" y="16.5" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.28" />
                <rect x="18.5" y="16.5" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.28" />
                <rect x="15" y="20" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.28" />
                <rect x="11.5" y="23.5" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.28" />
                <rect x="18.5" y="23.5" width="3.5" height="3.5" rx="0.6" fill="#FFFFFF" fillOpacity="0.28" />
              </g>

              {/* Sculpted floating foreground subject silhouette (clean arch/diamond prism) */}
              <g className="prism-front-plane">
                <path
                  d="M16.5 11.5C16.5 9.84315 17.8431 8.5 19.5 8.5H27.5C29.1569 8.5 30.5 9.84315 30.5 11.5V19.5C30.5 23.6421 27.1421 27 23 27H19.5C17.8431 27 16.5 25.6569 16.5 24V11.5Z"
                  fill={`url(#${gradPlane})`}
                />
                {/* Crisp inner prism cutout aperture */}
                <path
                  d="M20.2 18.6L23.2 13.8L26.2 18.6L23.2 22.8L20.2 18.6Z"
                  fill="#4C1D95"
                  fillOpacity="0.88"
                />
                <circle cx="23.2" cy="18.3" r="1.35" fill="#FDE68A" />
              </g>

              {/* Animated diagonal laser cutout blade sweeping across mark */}
              <rect
                className="prism-scan-beam"
                x="6"
                y="0"
                width="3.2"
                height="46"
                rx="1.6"
                transform="rotate(24 20 20)"
                fill={`url(#${gradSlice})`}
              />

              {/* Crisp specular inner top rim */}
              <rect
                x="1.5"
                y="1.5"
                width="37"
                height="37"
                rx="10"
                stroke="#FFFFFF"
                strokeOpacity="0.26"
                strokeWidth="1"
              />
            </g>

            {/* Iconic pulsing 4-point studio sparkle at upper-right corner */}
            <g className="prism-sparkle">
              <path
                d="M32.5 5.2L33.4 8.1L36.3 9L33.4 9.9L32.5 12.8L31.6 9.9L28.7 9L31.6 8.1L32.5 5.2Z"
                fill="#FFFFFF"
              />
            </g>
          </svg>
        </span>
      </span>

      {showDivider && (
        <span
          className="h-5 w-px bg-outline-strong hidden sm:inline-block"
          aria-hidden="true"
        />
      )}

      {showWordmark && (
        <span
          className={`prism-wordmark ${wordSize} tracking-[-0.025em] font-semibold text-on-surface`}
        >
          Background Remover
        </span>
      )}
    </span>
  );
}
