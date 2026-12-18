import { AlertCircle, Database, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { SAMPLE_DATA_NOTICE } from '../../data/sampleResearchData';
import Button from './Button';

export function SampleDataBanner({ compact = false, className = '' }) {
  return (
    <div
      role="note"
      aria-label="Sample data notice"
      className={`flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50/90 px-4 py-3 text-sky-950 ${className}`}
    >
      <Database
        className="mt-0.5 h-4 w-4 shrink-0 text-sky-700"
        aria-hidden="true"
      />
      <div className="text-xs sm:text-sm leading-relaxed">
        <span className="inline-flex items-center rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-900 mr-2">
          {SAMPLE_DATA_NOTICE.badge}
        </span>
        <span className="font-semibold">{SAMPLE_DATA_NOTICE.title}:</span>{' '}
        {!compact && (
          <span className="text-sky-900/90">
            {SAMPLE_DATA_NOTICE.description}
          </span>
        )}
        {compact && (
          <span className="text-sky-900/90">
            Illustrative mock data for UI preview only — not live verified research.
          </span>
        )}
      </div>
    </div>
  );
}

export function LoadingState({
  title = 'Loading research data...',
  description = 'Please wait while we prepare your workspace.',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-card"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
        <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
    </div>
  );
}

export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing here yet',
  description = 'Start a new scholarship research question to populate this view.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-5">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this resource right now.',
  onRetry,
  retryLabel = 'Try Again',
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-4 rounded-xl border border-red-200 bg-red-50/80 p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle
          className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="mt-0.5 text-sm text-red-800">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="shrink-0 border-red-200 text-red-900 hover:bg-red-100"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
