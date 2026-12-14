// Badge — small status/label indicator
export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-surface-2 border border-border text-text-muted',
    accent: 'bg-accent/10 border border-accent/30 text-accent',
    success: 'bg-operational/10 border border-operational/30 text-operational',
    warning: 'bg-degraded/10 border border-degraded/30 text-degraded',
    error: 'bg-down/10 border border-down/30 text-down',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
