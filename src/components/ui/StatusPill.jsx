// StatusPill — dot + label for the five status states
const STATUS_COLORS = {
  operational: 'bg-operational/10 text-operational border border-operational/30',
  degraded: 'bg-degraded/10 text-degraded border border-degraded/30',
  down: 'bg-down/10 text-down border border-down/30',
  paused: 'bg-paused/10 text-paused border border-paused/30',
  pending: 'bg-paused/10 text-paused border border-paused/30',
};

export function StatusPill({ status, label }) {
  const color = STATUS_COLORS[status] || STATUS_COLORS.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs border ${color}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}

export function StatusDot({ status, className = '' }) {
  const colors = {
    operational: 'text-operational',
    degraded: 'text-degraded',
    down: 'text-down',
    paused: 'text-paused',
    pending: 'text-paused',
  };
  return (
    <span className={`w-2 h-2 rounded-full ${colors[status] || colors.pending} ${className}`} />
  );
}
