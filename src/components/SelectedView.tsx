import { useRef } from 'react';
import { Image as ImageIcon, Sparkles } from 'lucide-react';
import { formatFileSize } from '../utils/imageValidation';
import { ErrorCard } from './ErrorCard';
import type { ErrorCode } from '../types';

interface SelectedViewProps {
  file: File;
  originalUrl: string;
  width?: number;
  height?: number;
  error?: ErrorCode;
  onRemoveBackground: () => void;
  onReplaceFile: (file: File) => void;
  onRemoveImage: () => void;
  onClearErrorAndBrowse: () => void;
}

export function SelectedView({
  file,
  originalUrl,
  width,
  height,
  error,
  onRemoveBackground,
  onReplaceFile,
  onRemoveImage,
  onClearErrorAndBrowse,
}: SelectedViewProps) {
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const handleReplaceClick = () => {
    replaceInputRef.current?.click();
  };

  const handleReplaceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextFile = event.target.files?.[0];
    event.target.value = '';
    if (nextFile) onReplaceFile(nextFile);
  };

  const metaParts = [formatFileSize(file.size)];
  if (width && height) {
    metaParts.push(`${width} × ${height} px`);
  }

  return (
    <div className="container-max w-full mx-auto px-6 py-12 md:py-16 flex flex-col items-center justify-center gap-6">
      <article className="animate-rise-in bria-card w-full max-w-2xl rounded-[28px] p-6 md:p-8 flex flex-col gap-6">
        <div className="w-fit max-w-full mx-auto bg-surface-2 border border-outline rounded-[20px] overflow-hidden flex items-center justify-center">
          <img
            src={originalUrl}
            alt={`Selected image preview: ${file.name}`}
            className="block max-w-full max-h-72 md:max-h-96 object-contain"
          />
        </div>

        <div className="flex items-center gap-3 min-w-0 md:px-1">
          <div className="w-10 h-10 rounded-full bg-primary-tint border border-outline text-accent flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col min-w-0">
            <p className="text-[17px] leading-[24px] font-semibold tracking-[-0.01em] text-on-surface truncate">
              {file.name}
            </p>
            <p className="font-mono text-[12.5px] leading-[18px] text-muted tabular-nums">
              {metaParts.join(' · ')}
            </p>
          </div>
        </div>

        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleReplaceChange}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          data-testid="replace-file-input"
        />

        <footer className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2.5 md:gap-4 pt-4 border-t border-outline">
          <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center gap-2.5 md:gap-3">
            <button
              type="button"
              onClick={onRemoveBackground}
              className="btn-browse-bria group w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 py-3 rounded-full text-[15.5px] leading-[22px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
            >
              <Sparkles className="btn-icon-twinkle relative z-10 w-4 h-4 transition-transform duration-300 ease-out group-hover:rotate-18 group-hover:scale-120" aria-hidden="true" />
              <span className="relative z-10">Remove background</span>
            </button>

            <button
              type="button"
              onClick={handleReplaceClick}
              className="btn-interactive btn-surface-shine w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-full bg-surface border border-outline-strong text-on-surface text-[15px] leading-[22px] font-medium hover:bg-btn2-hover hover:border-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
            >
              <span className="relative z-10">Replace image</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onRemoveImage}
            className="btn-interactive btn-surface-shine w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-full bg-transparent text-muted text-[14.5px] leading-[20px] font-medium hover:text-on-surface hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
          >
            <span className="relative z-10">Remove image</span>
          </button>
        </footer>
      </article>

      {error && <ErrorCard code={error} onRetry={onClearErrorAndBrowse} />}
    </div>
  );
}
