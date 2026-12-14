// DropdownMenu — simple dropdown with items
import { useState } from 'react';

export function DropdownMenu({ children, items, onItemSelect, className = '' }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => setOpen(!open)} className={className}>
        {children}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-lg shadow-lg p-1 z-50">
          {items.map((item) => (
            <button
              key={item.label}
              onClick={() => { setOpen(false); onItemSelect(item); }}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-text hover:bg-surface-2"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
