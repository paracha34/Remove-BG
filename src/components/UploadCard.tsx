import { useRef, useState } from 'react';
import { ArrowDown, Image as ImageIcon, ShieldCheck, Upload } from 'lucide-react';
import { SAMPLE_IMAGES, type SampleImage } from '../data/samples';
import { BeforeAfterLoop } from './BeforeAfterLoop';

interface UploadCardProps {
  onFileSelected: (file: File) => void;
  onSelectSample: (sample: SampleImage) => void;
  onBrowseIntent?: () => void;
  loadingSampleId?: string | null;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function UploadCard({
  onFileSelected,
  onSelectSample,
  onBrowseIntent,
  loadingSampleId,
  inputRef,
}: UploadCardProps) {
  const internalRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = inputRef ?? internalRef;
  const [isDragging, setIsDragging] = useState(false);

  const handleBrowse = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      onFileSelected(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <div className="w-full max-w-[540px] flex flex-col items-center gap-3.5">
      {/* Exact Bria segmented mode pill above dropzone card */}
      <div className="inline-flex items-center gap-1 p-1 rounded-[12px] bg-surface-2 border border-outline">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9px] bg-surface text-on-surface text-[13px] leading-[18px] font-medium shadow-[0_1px_2px_rgba(14,11,20,0.08)]">
          <ImageIcon className="w-3.5 h-3.5 text-on-surface" aria-hidden="true" />
          <span>Image</span>
        </span>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[13px] leading-[18px] font-medium text-muted">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Local AI</span>
        </span>
      </div>

      {/* Exact Bria rounded studio upload card */}
      <div
        id="drop-zone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`bria-card w-full rounded-[28px] p-3 sm:p-3.5 transition-transform duration-200 ease-out ${
          isDragging ? 'scale-[1.015] ring-4 ring-accent/20' : ''
        }`}
      >
        <div
          className={`rounded-[22px] border border-dashed px-5 py-11 sm:px-8 sm:py-14 xl:px-5 min-[1400px]:px-9 min-[1400px]:py-16 flex flex-col items-center justify-center text-center gap-5 transition-colors duration-150 ease-out ${
            isDragging
              ? 'bg-primary-tint/70 border-accent'
              : 'border-outline-strong hover:border-accent/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.jpg,.jpeg,.png,.webp,.avif,.gif,.bmp"
            onChange={handleInputChange}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            data-testid="image-file-input"
          />

          <button
            type="button"
            onClick={handleBrowse}
            onPointerEnter={onBrowseIntent}
            onPointerDown={onBrowseIntent}
            onFocus={onBrowseIntent}
            className="btn-browse-bria group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 min-h-[54px] px-10 py-3.5 rounded-full text-[17.5px] leading-[24px] font-semibold tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer"
          >
            <Upload
              className="btn-icon-float relative z-10 w-[18px] h-[18px] transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-115"
              aria-hidden="true"
            />
            <span className="relative z-10">Browse image</span>
          </button>

          <p className="text-[14.5px] leading-[21px] text-on-surface-variant">
            or drop a file, or{' '}
            <span className="underline decoration-outline-strong underline-offset-4">
              paste an image
            </span>
          </p>

          {/* Exact Bria sample thumbnails strip */}
          <div className="pt-2 flex flex-col items-center gap-3 w-full">
            <a
              href="#stunning-quality"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById('stunning-quality')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 text-[13.5px] leading-[19px] text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span>No image?</span>
              <span className="underline underline-offset-4 font-medium text-on-surface inline-flex items-center gap-0.5">
                Try an example
                <ArrowDown className="arrow-bob w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>

            <div className="flex items-center justify-center gap-2 sm:gap-2.5 xl:gap-2 min-[1400px]:gap-2.5 flex-wrap xl:flex-nowrap">
              {SAMPLE_IMAGES.map((sample, idx) => {
                const isLoading = loadingSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    disabled={!!loadingSampleId}
                    title={`Try ${sample.label}`}
                    aria-label={`Try example image: ${sample.label}`}
                    className={`relative w-13 h-13 sm:w-[58px] sm:h-[58px] xl:w-[52px] xl:h-[52px] min-[1400px]:w-[62px] min-[1400px]:h-[62px] shrink-0 rounded-[14px] overflow-hidden border border-outline bg-surface transition-all duration-200 ease-out hover:-translate-y-1.5 hover:scale-105 hover:border-accent/60 hover:shadow-[0_10px_22px_-8px_rgba(83,0,201,0.4)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 cursor-pointer disabled:opacity-60 ${
                      isLoading ? 'ring-2 ring-accent scale-95' : ''
                    }`}
                  >
                    <BeforeAfterLoop
                      beforeSrc={sample.src}
                      afterSrc={sample.cutoutSrc}
                      alt={sample.alt}
                      variant="thumb"
                      delaySec={idx * 0.55}
                      className="w-full h-full"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <p className="font-mono text-[11.5px] leading-[16px] text-muted tracking-[0.01em]">
            JPG · PNG · WebP · AVIF · GIF · BMP — up to 100 MB
          </p>
        </div>
      </div>
    </div>
  );
}
