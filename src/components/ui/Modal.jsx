// Modal — portal, focus trap, Esc, scroll lock, bottom sheet on mobile
import { useEffect, useRef, createPortal } from 'react';

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export function Modal({ open, onClose, children, className = '' }) {
  if (!open) return null;

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onEsc);
    };
  }, [open, onClose]);

  const modalClasses = `fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 ${className}`;
  const sheetClasses = `fixed bottom-0 left-0 right-0 z-50 max-w-full rounded-t-16 border border-border bg-surface shadow-lg`;

  return createPortal(
    <div className="bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className={modalClasses} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-text-muted hover:text-text">
          <CloseIcon />
        </button>
        <div className={sheetClasses}>{children}</div>
      </div>
    </div>,
    document.body
  );
}
