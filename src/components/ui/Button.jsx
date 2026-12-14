// Button — primary/secondary/ghost/danger, sm/md, loading state
import { useState } from 'react';

export function Button({ children, variant = 'primary', size = 'md', disabled = false, loading = false, icon, onClick, className = '' }) {
  const variants = {
    primary: 'bg-accent text-black font-medium hover:bg-accent-hover',
    secondary: 'bg-surface-2 border border-border text-text hover:bg-surface',
    ghost: 'text-text-muted hover:bg-surface hover:text-text',
    danger: 'bg-down/10 border border-down/30 text-down hover:bg-down/20',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded radius-control font-medium transition-colors ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      aria-disabled={disabled || loading}
    >
      {loading && <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />}
      {icon && <span className="flex-shrink-0">{icon}</span>}
      {children}
    </button>
  );
}
