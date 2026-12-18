export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDurationMs(ms) {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function getStatusMeta(status) {
  switch (status) {
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success' };
    case 'PARTIAL_FAILURE':
      return { label: 'Partial Results', tone: 'warning' };
    case 'RUNNING':
      return { label: 'Running', tone: 'info' };
    case 'PLAN_APPROVED':
      return { label: 'Plan Approved', tone: 'info' };
    case 'PLAN_READY':
      return { label: 'Plan Ready', tone: 'neutral' };
    case 'FAILED':
      return { label: 'Failed', tone: 'error' };
    default:
      return { label: status || 'Unknown', tone: 'neutral' };
  }
}

export function getEligibilityMeta(status) {
  switch (status) {
    case 'likely_eligible':
      return { label: 'Likely Matches Profile', tone: 'success' };
    case 'partially_matches':
      return { label: 'Partial Match — Verify Rules', tone: 'warning' };
    case 'insufficient_info':
      return { label: 'Insufficient Info', tone: 'neutral' };
    case 'ineligible_indicator':
      return { label: 'Ineligible Indicator', tone: 'error' };
    default:
      return { label: 'Unassessed', tone: 'neutral' };
  }
}
