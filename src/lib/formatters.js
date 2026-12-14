const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Format a date for display: "13 Dec 2026" or "13 Dec, 20:33"
export function formatDate(value, opts = {}) {
  if (!value) return '—';
  let d;
  if (typeof value === 'number') d = new Date(value);
  else if (value.toMillis) d = value.toDate();
  else d = new Date(value);
  if (!d || isNaN(d.getTime())) return '—';
  const timePart = opts.time ? ', ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + timePart;
}

// Format a relative time: "2 min ago" with absolute time in tooltip
export function formatRelativeTime(value) {
  if (!value) return '—';
  let d;
  if (typeof value === 'number') d = new Date(value);
  else if (value.toMillis) d = value.toDate();
  else d = new Date(value);
  if (!d || isNaN(d.getTime())) return '—';
  const now = Date.now();
  const diff = now - d.getTime();
  const absDiff = Math.abs(diff);
  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let relative;
  if (seconds < 60) relative = 'just now';
  else if (minutes < 60) relative = minutes + ' min ago';
  else if (hours < 24) relative = hours + ' hour' + (hours !== 1 ? 's' : '') + ' ago';
  else relative = days + ' day' + (days !== 1 ? 's' : '') + ' ago';

  return relative + ' (' + formatDate(d, { time: true }) + ')';
}

// Uptime percentage with null guard
export function formatUptime(checks, passed) {
  if (!checks || checks <= 0) return '—';
  return Math.round((passed / checks) * 10000) / 100 + '%';
}

// Right-align a number for tabular display
export function formatNumber(n, decimals = 0) {
  if (n == null || n === '') return '—';
  return Number(n).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

// Format response time in ms
export function formatResponseTime(ms) {
  if (ms == null) return '—';
  return Math.round(ms) + 'ms';
}

// Map internal status values to the five public status states
export function mapStatus(value) {
  if (!value || value === 'up' || value === 'pending') return { state: 'Operational', label: 'UP', severity: 'operational' };
  if (value === 'down') return { state: 'Down', label: 'DOWN', severity: 'down' };
  if (value === 'slow') return { state: 'Degraded', label: 'SLOW', severity: 'degraded' };
  if (value === 'degraded') return { state: 'Degraded', label: 'DEGRADED', severity: 'degraded' };
  if (value === 'critical_warning') return { state: 'Degraded', label: 'CRITICAL', severity: 'degraded' };
  if (value === 'paused') return { state: 'Paused', label: 'PAUSED', severity: 'paused' };
  return { state: 'Pending', label: 'CHECKING…', severity: 'pending' };
}
