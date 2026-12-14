// Tabs — tab navigation
import { useState } from 'react';

export function Tabs({ items, value, onValueChange, className = '' }) {
  return (
    <div className={className}>
      <div className="flex border-b border-border">
        {items.map((item) => (
          <button
            key={item.value}
            onClick={() => onValueChange(item.value)}
            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 border-transparent transition-colors ${
              value === item.value ? 'border-accent text-accent' : 'text-text-muted hover:text-text'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
