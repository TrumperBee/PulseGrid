// Toast — bottom-right toast, no emoji
import { useContext } from 'react';
import { NavigationContext } from '../../lib/navigation.js';

const variants = {
  success: 'bg-operational text-white',
  error: 'bg-down text-white',
  warning: 'bg-degraded text-black',
  info: 'bg-accent text-black',
};

export function Toast() {
  const { toastQueue } = useContext(NavigationContext);
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toastQueue.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-control border border-border text-sm font-medium flex items-center gap-2 ${variants[t.type] || variants.info} shadow-lg`}
          style={{ animation: 'fadeIn 200ms ease-out' }}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

export const useToast = () => {
  const { toast } = useContext(NavigationContext);
  return toast;
};
