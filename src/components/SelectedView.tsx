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
    if (nextFile) {
      onReplaceFile(nextFile);
    }
  };

  const metaParts = [formatFileSize(file.size)];
  if (width && height) {
    metaParts.push(`${width} × ${height} px`);
  }

  return (
    <div className="container-max w-full mx-auto px-6 py-12 md:py-20 flex flex-col items-center justify-center gap-6">
      <article className="animate-screen-enter w-full max-w-2xl bg-surface/95 backdrop-blur-sm border border-outline rounded-card p-6 md:p-8 focal-shadow flex flex-col gap-6">
        <div className="animate-image-settle w-fit max-w-full mx-auto bg-background border border-outline rounded-card overflow-hidden flex items-center justify-center">
          <img
            src={originalUrl}
            alt={`Selected image preview: ${file.name}`}
            className="block max-w-full max-h-72 md:max-h-96 object-contain"
          />
        </div>

        <div className="flex items-center gap-3 min-w-0 md:px-1">
          <div className="w-10 h-10 rounded-button bg-primary-tint text-primary flex items-center justify-center shrink-0">
            <ImageIcon className="icon-image-bob w-5 h-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col min-w-0">
            <p className="text-[18px] leading-[26px] font-semibold text-on-surface truncate">
              {file.name}
            </p>
            <p className="text-[14px] leading-[20px] text-on-surface-variant tabular-nums">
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

        <footer className="flex flex-col md:flex-row md:flex-wrap md:items-center md:justify-between gap-2 md:gap-4 pt-4 md:pt-2 border-t border-outline">
          <div className="flex flex-col md:flex-row md:flex-wrap items-stretch md:items-center gap-2 md:gap-4">
            <button
              type="button"
              onClick={onRemoveBackground}
              className="group btn-sheen w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-button bg-primary text-on-primary text-[16px] leading-[24px] font-semibold transition-all duration-150 ease-out hover:bg-primary-hover hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
            >
              <Sparkles
                className="icon-sparkle-twinkle w-5 h-5 transition-transform duration-200 ease-out group-hover:rotate-12 group-hover:scale-125"
                aria-hidden="true"
              />
              <span>Remove background</span>
            </button>

            <button
              type="button"
              onClick={handleReplaceClick}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 rounded-button bg-surface border border-outline text-on-surface text-[16px] leading-[24px] font-semibold transition-all duration-150 ease-out hover:bg-primary-tint hover:border-primary active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
            >
              Replace image
            </button>
          </div>

          <button
            type="button"
            onClick={onRemoveImage}
            className="w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-4 py-3 rounded-button bg-transparent text-on-surface-variant text-[16px] leading-[24px] font-semibold transition-colors duration-150 ease-out hover:text-on-surface hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            Remove image
          </button>
        </footer>
      </article>

      {error && <ErrorCard code={error} onRetry={onClearErrorAndBrowse} />}
    </div>
  );
}
