// EmptyState — tinted icon circle + title + one line + action
export function EmptyState({ icon, title, description, action, actionLabel }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-full bg-surface-2 border border-border flex items-center justify-center text-text-muted mb-4">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-text mb-2">{title}</h3>
      <p className="text-text-muted text-sm mb-8 max-w-sm">{description}</p>
      {action && actionLabel && (
        <button onClick={action} className="px-4 py-2 rounded-control bg-accent text-black font-medium hover:bg-accent-hover">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
