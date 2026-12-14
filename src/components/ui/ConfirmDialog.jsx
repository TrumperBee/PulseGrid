// ConfirmDialog — danger confirmation modal
export function ConfirmDialog({ open, title, message, onConfirm, onCancel, confirmText = 'Delete', cancelText = 'Cancel', danger = false }) {
  if (!open) return null;
  const confirmClass = danger
    ? 'bg-down text-down hover:bg-down/90'
    : 'bg-accent text-black hover:bg-accent-hover';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="bg-surface border border-border rounded-modal p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-text mb-2">{title}</h3>
        <p className="text-text-muted text-sm mb-6">{message}</p>
        <div className="flex gap-2">
          <button onClick={onCancel} className="flex-1 px-4 py-2 rounded-control border border-border text-text-muted hover:bg-surface">{cancelText}</button>
          <button onClick={onConfirm} className={`flex-1 px-4 py-2 rounded-control font-medium transition-colors ${confirmClass}`}>{confirmText}</button>
        </div>
      </div>
    </div>
  );
}
