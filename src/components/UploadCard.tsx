import { useRef, useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';

interface UploadCardProps {
  onFileSelected: (file: File) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

export function UploadCard({ onFileSelected, inputRef }: UploadCardProps) {
  const internalRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = inputRef ?? internalRef;
  const [isDragging, setIsDragging] = useState(false);

  const handleBrowse = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so selecting the same file again still fires onChange
    event.target.value = '';
    if (file) {
      onFileSelected(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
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
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-full max-w-2xl bg-surface/95 backdrop-blur-sm border border-outline rounded-card p-4 md:p-8 focal-shadow transition-all duration-200 ease-out ${
        isDragging ? 'scale-[1.02] border-primary ring-4 ring-primary/15' : 'hover:border-primary/40'
      }`}
    >
      <div
        className={`group border-2 border-dashed rounded-card px-4 py-8 md:p-8 flex flex-col items-center justify-center text-center gap-4 md:gap-6 transition-all duration-200 ease-out ${
          isDragging
            ? 'bg-primary-tint border-primary'
            : 'border-outline hover:bg-primary-tint/70 hover:border-primary'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <span aria-hidden="true" className="upload-ring-pulse" />
          <span
            aria-hidden="true"
            className="upload-ring-pulse upload-ring-pulse-delayed"
          />
          <div
            className={`relative w-12 h-12 md:w-14 md:h-14 rounded-full bg-primary-tint text-primary flex items-center justify-center shrink-0 transition-transform duration-200 ${
              isDragging ? 'scale-115' : 'animate-gentle-float'
            }`}
          >
            <Upload
              className="icon-upload-bounce w-6 h-6 transition-transform duration-200 ease-out group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <p className="text-[18px] leading-[26px] font-semibold text-on-surface">
            Drag and drop your image here
          </p>
          <p className="text-[14px] leading-[20px] text-on-surface-variant">
            JPG, PNG or WebP, up to 20 MB
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          onChange={handleInputChange}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          data-testid="image-file-input"
        />

        <button
          type="button"
          onClick={handleBrowse}
          className="btn-browse-live w-full md:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 py-3 rounded-button text-on-primary text-[16px] leading-[24px] font-semibold transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
        >
          <ImagePlus
            className="icon-browse-pop relative z-10 w-5 h-5 transition-transform duration-200 ease-out"
            aria-hidden="true"
          />
          <span className="relative z-10">Browse image</span>
        </button>
      </div>
    </div>
  );
}
