import { Loader2 } from 'lucide-react';

interface ProcessingViewProps {
  originalUrl: string;
  fileName: string;
  stage: 'loadingModel' | 'processing';
  modelProgress?: number;
  onCancel: () => void;
}

export function ProcessingView({
  originalUrl,
  fileName,
  stage,
  modelProgress,
  onCancel,
}: ProcessingViewProps) {
  const isDownloading =
    stage === 'loadingModel' && typeof modelProgress === 'number';

  return (
    <div className="container-max w-full mx-auto px-6 py-12 md:py-16 flex flex-col items-center justify-center">
      <article className="animate-screen-enter bria-stage w-full max-w-2xl rounded-[28px] p-6 md:p-8 flex flex-col gap-6">
        <div className="relative w-fit max-w-full mx-auto bg-surface-2 border border-outline rounded-[20px] overflow-hidden flex items-center justify-center">
          <img
            src={originalUrl}
            alt={`Processing ${fileName}`}
            className="img-processing-pulse block max-w-full max-h-72 md:max-h-96 object-contain"
          />

          {/* AI scanning grid, violet-rose laser beam, and breathing brackets */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="scan-grid-overlay absolute inset-0" />
            <div className="scan-beam">
              <div className="scan-wash" />
            </div>

            <span className="scan-corner absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 rounded-tl-sm" />
            <span className="scan-corner absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 rounded-tr-sm" />
            <span className="scan-corner absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 rounded-bl-sm" />
            <span className="scan-corner absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 rounded-br-sm" />
          </div>

          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative flex items-center justify-center">
              <span aria-hidden="true" className="radar-ring" />
              <span aria-hidden="true" className="radar-ring radar-ring-delayed" />
              <div className="relative w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface/95 border border-outline focal-shadow flex items-center justify-center text-accent">
                <Loader2
                  className="w-6 h-6 md:w-7 md:h-7 animate-spin"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        <div
          className="flex flex-col items-center text-center gap-4 md:py-1"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-col items-center gap-1">
            <p className="inline-flex items-center gap-2 text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
              <span>
                {stage === 'loadingModel'
                  ? 'Loading AI model'
                  : 'Removing background'}
              </span>
              <span aria-hidden="true" className="inline-flex items-center gap-1">
                <span className="thinking-dot" />
                <span className="thinking-dot thinking-dot-2" />
                <span className="thinking-dot thinking-dot-3" />
              </span>
            </p>
            <p className="text-[14px] leading-[20px] text-on-surface-variant text-pretty">
              {stage === 'loadingModel'
                ? 'Downloading once to your browser. Your image stays on your device.'
                : 'Processing locally in your browser. Your image never leaves your device.'}
            </p>
          </div>

          {isDownloading ? (
            <div className="w-full max-w-md flex flex-col gap-1.5">
              <div
                className="w-full h-2 rounded-full bg-surface-2 border border-outline overflow-hidden"
                role="progressbar"
                aria-label="Model download progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={modelProgress}
              >
                <div
                  className="progress-shimmer h-full rounded-full transition-[width] duration-150 ease-out"
                  style={{ width: `${modelProgress}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] leading-[18px] text-muted">
                  Model download
                </span>
                <span className="font-mono text-[13px] leading-[18px] font-medium text-on-surface tabular-nums">
                  {modelProgress}%
                </span>
              </div>
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="w-full max-w-md h-1.5 rounded-full bg-surface-2 border border-outline overflow-hidden"
            >
              <div className="indeterminate-bar h-full rounded-full" />
            </div>
          )}
        </div>

        <footer className="flex items-center justify-center pt-3 border-t border-outline">
          <button
            type="button"
            onClick={onCancel}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-11 px-7 py-2.5 rounded-full bg-transparent text-muted text-[15px] leading-[22px] font-medium transition-all duration-150 ease-out hover:text-on-surface hover:bg-surface-2 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            Cancel
          </button>
        </footer>
      </article>
    </div>
  );
}
