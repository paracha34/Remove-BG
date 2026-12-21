import { AlertCircle } from 'lucide-react';
import type { ErrorCode } from '../types';
import { ERROR_MESSAGES } from '../utils/imageValidation';

interface ErrorCardProps {
  code: ErrorCode;
  onRetry: () => void;
}

export function ErrorCard({ code, onRetry }: ErrorCardProps) {
  const details = ERROR_MESSAGES[code];

  return (
    <article
      role="alert"
      aria-live="assertive"
      className="animate-error-enter w-full max-w-2xl bg-surface border border-error rounded-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6 text-left"
    >
      <div className="flex items-start gap-3 md:gap-4 min-w-0">
        <AlertCircle
          className="icon-alert-wobble w-6 h-6 text-error shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1 min-w-0">
          <p className="text-[18px] leading-[26px] font-semibold text-on-surface text-pretty">
            {details.title}
          </p>
          <p className="text-[14px] leading-[20px] text-on-surface-variant text-pretty">
            {details.nextStep}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="w-full md:w-auto shrink-0 inline-flex items-center justify-center min-h-12 px-6 py-3 rounded-button bg-surface border border-outline text-on-surface text-[16px] leading-[24px] font-semibold transition-colors duration-150 ease-out hover:bg-primary-tint hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
      >
        {details.actionLabel}
      </button>
    </article>
  );
}
