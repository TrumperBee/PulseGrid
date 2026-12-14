// Skeleton — loading shimmer
export function Skeleton({ className = '', width = '100%', height = '1rem' }) {
  return (
    <div className={`w-[${width}] h-[${height}] rounded bg-gradient-to-r from-surface-2 via-surface-1 to-surface-2 animate-pulse ${className}`} />
  );
}
