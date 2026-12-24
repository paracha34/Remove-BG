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
      className="animate-rise-in bria-card w-full max-w-[540px] border-error/45 rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
    >
      <div className="flex items-start gap-3 min-w-0">
        <AlertCircle
          className="w-5 h-5 text-error shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-0.5 min-w-0">
          <p className="text-[15.5px] leading-[22px] font-semibold text-on-surface text-pretty">
            {details.title}
          </p>
          <p className="text-[13.5px] leading-[19px] text-on-surface-variant text-pretty">
            {details.nextStep}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onRetry}
        className="btn-interactive btn-surface-shine w-full sm:w-auto shrink-0 inline-flex items-center justify-center min-h-11 px-5 py-2 rounded-full bg-surface border border-outline-strong text-on-surface text-[14px] leading-[20px] font-semibold hover:bg-btn2-hover hover:border-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer"
      >
        <span className="relative z-10">{details.actionLabel}</span>
      </button>
    </article>
  );
}
