import { useMemo } from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';

export interface AdBannerConfig {
  readonly name: string;
  readonly zoneId: string;
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly scriptSrc: string;
}

export interface AdSmartlinkConfig {
  readonly name: string;
  readonly zoneId: string;
  readonly url: string;
}

export const ADSTERRA_UNITS = {
  banner160x300: {
    name: '160x300_1',
    zoneId: '33125390',
    key: '4a74f0c81ec20dd6a70f1f2a9998700d',
    width: 160,
    height: 300,
    scriptSrc: 'https://bicea.org/22/4a74f0c81ec20dd6a70f1f2a9998700d',
  },
  banner160x600: {
    name: '160x600_1',
    zoneId: '33125391',
    key: '6f12488e4f435603c6f207914a9859e5',
    width: 160,
    height: 600,
    scriptSrc: 'https://bicea.org/22/6f12488e4f435603c6f207914a9859e5',
  },
  smartlink: {
    name: 'Smartlink_1',
    zoneId: '33125389',
    url: 'https://arwf.org/4/16ff6c8452fa90923c08099c83680db1',
  },
} as const satisfies {
  banner160x300: AdBannerConfig;
  banner160x600: AdBannerConfig;
  smartlink: AdSmartlinkConfig;
};

function buildBannerSrcDoc(unit: AdBannerConfig): string {
  const safeKey = unit.key.replace(/[^a-f0-9]/gi, '');
  const safeSrc = unit.scriptSrc.startsWith('https://') ? unit.scriptSrc : '';
  const safeWidth = Math.trunc(unit.width);
  const safeHeight = Math.trunc(unit.height);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="referrer" content="strict-origin-when-cross-origin" />
    <meta name="color-scheme" content="light" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: ${safeWidth}px;
        height: ${safeHeight}px;
        overflow: hidden;
        background: transparent;
      }
      iframe {
        display: block;
        border: 0;
      }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key': '${safeKey}',
        'format': 'iframe',
        'height': ${safeHeight},
        'width': ${safeWidth},
        'params': {}
      };
    </script>
    <script data-cfasync="false" src="${safeSrc}"></script>
  </body>
</html>`;
}

interface AdBannerProps {
  unit: AdBannerConfig;
}

export function AdBanner({ unit }: AdBannerProps) {
  const srcDoc = useMemo(() => buildBannerSrcDoc(unit), [unit]);

  return (
    <div
      data-ad-unit={unit.name}
      data-ad-zone={unit.zoneId}
      className="bria-card shrink-0 w-[176px] rounded-[18px] p-2 flex flex-col items-center gap-1.5"
    >
      <span className="font-mono text-[9.5px] leading-[13px] uppercase tracking-[0.08em] text-muted">
        Advertisement
      </span>

      <div
        className={`relative overflow-hidden rounded-[12px] bg-surface-2/70 border border-outline/80 flex items-center justify-center shrink-0 ${
          unit.height === 600 ? 'w-[160px] h-[600px]' : 'w-[160px] h-[300px]'
        }`}
      >
        <iframe
          title={`Advertisement ${unit.width}x${unit.height}`}
          srcDoc={srcDoc}
          width={unit.width}
          height={unit.height}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          className="adsterra-frame block border-0 bg-transparent"
          data-testid={`adsterra-iframe-${unit.zoneId}`}
        />
      </div>
    </div>
  );
}

interface AdSmartlinkCardProps {
  unit: AdSmartlinkConfig;
}

export function AdSmartlinkCard({ unit }: AdSmartlinkCardProps) {
  const safeHref = unit.url.startsWith('https://') ? unit.url : '#';

  return (
    <div
      data-ad-unit={unit.name}
      data-ad-zone={unit.zoneId}
      className="bria-card shrink-0 w-[176px] rounded-[18px] p-3 flex flex-col gap-2.5"
    >
      <div className="flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 font-mono text-[10px] leading-[14px] uppercase tracking-[0.06em] text-muted">
          <Sparkles className="w-3 h-3 text-accent" aria-hidden="true" />
          <span>Sponsored</span>
        </span>
      </div>

      <p className="text-[12.5px] leading-[17px] text-on-surface-variant">
        Explore partner offers that help keep this tool free.
      </p>

      <a
        href={safeHref}
        target="_blank"
        rel="sponsored noopener noreferrer"
        data-testid={`adsterra-smartlink-${unit.zoneId}`}
        className="btn-interactive group inline-flex items-center justify-center gap-1.5 w-full min-h-[38px] px-3 py-2 rounded-full bg-surface-2 border border-outline-strong text-[12.5px] leading-[16px] font-semibold text-on-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      >
        <span className="relative z-10">Open link</span>
        <ArrowUpRight
          className="relative z-10 w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </a>
    </div>
  );
}
