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
      <article className="animate-rise-in bria-card w-full max-w-2xl rounded-[28px] p-6 md:p-8 flex flex-col gap-6">
        <div className="relative w-fit max-w-full mx-auto bg-surface-2 border border-outline rounded-[20px] overflow-hidden flex items-center justify-center">
          <img
            src={originalUrl}
            alt={`Processing ${fileName}`}
            className="block max-w-full max-h-72 md:max-h-96 object-contain opacity-35"
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full bg-surface/95 border border-outline shadow-lg flex items-center justify-center text-accent">
              <Loader2 className="w-7 h-7 animate-spin" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div
          className="flex flex-col items-center text-center gap-4 py-1"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-col items-center gap-1">
            <p className="text-[19px] leading-[26px] tracking-[-0.015em] font-semibold text-on-surface">
              {stage === 'loadingModel'
                ? 'Loading AI model'
                : 'Removing background'}
            </p>
            <p className="text-[14px] leading-[20px] text-on-surface-variant text-pretty">
              {stage === 'loadingModel'
                ? 'Downloading once to your browser. Your image stays on your device.'
                : 'Processing locally in your browser. Your image never leaves your device.'}
            </p>
          </div>

          {stage === 'loadingModel' && (
            <div className="w-full max-w-md flex flex-col gap-1.5">
              <div className="w-full h-2 rounded-full bg-surface-2 border border-outline overflow-hidden" role="progressbar" aria-label="AI model loading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={isDownloading ? modelProgress : undefined}>
                <div
                  className={`h-full rounded-full bg-gradient-to-r from-[#5300C9] via-[#A855D8] to-[#EE9CC0] ${isDownloading ? 'transition-[width] duration-150 ease-out' : 'w-1/3 animate-pulse'}`}
                  style={isDownloading ? { width: `${modelProgress}%` } : undefined}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[13px] leading-[18px] text-muted">
                  {isDownloading ? 'Downloading AI model (about 44 MB)' : 'Preparing AI model…'}
                </span>
                <span className="font-mono text-[13px] leading-[18px] font-medium text-on-surface tabular-nums">
                  {isDownloading ? `${modelProgress}%` : 'Please wait'}
                </span>
              </div>
            </div>
          )}

          {false && isDownloading && (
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
                  className="h-full rounded-full bg-gradient-to-r from-[#5300C9] via-[#A855D8] to-[#EE9CC0] transition-[width] duration-150 ease-out"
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
          )}
        </div>

        <footer className="flex items-center justify-center pt-3 border-t border-outline">
          <button
            type="button"
            onClick={onCancel}
            className="btn-interactive btn-surface-shine w-full md:w-auto inline-flex items-center justify-center min-h-12 px-7 py-2.5 rounded-full bg-transparent text-muted text-[15px] leading-[22px] font-medium hover:text-on-surface hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            <span className="relative z-10">Cancel</span>
          </button>
        </footer>
      </article>
    </div>
  );
}
