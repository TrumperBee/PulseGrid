// Tooltip — text tooltip on hover
import { useState } from 'react';

export function Tooltip({ children, content, className = '' }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative inline-block" onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <div className="absolute z-50 mt-1 px-2 py-1 rounded bg-[#0B0D12] border border-border text-xs text-text text-center whitespace-nowrap shadow-lg">
          {content}
        </div>
      )}
    </div>
  );
}
