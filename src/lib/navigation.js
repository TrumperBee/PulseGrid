// Navigation context — provides navigate, toast, user data, and confirm modal state
import { createContext, useContext, useState } from 'react';

export const NavigationContext = createContext(null);

export const useNavigation = () => {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used within a NavigationProvider');
  return ctx;
};

export function NavigationProvider({ children }) {
  const [toastQueue, setToastQueue] = useState([]);
  const [userData, setUserData] = useState(null);

  const toast = (type, message) => {
    const id = Date.now();
    setToastQueue(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToastQueue(prev => prev.filter(t => t.id !== id)), 5000);
  };

  const value = {
    toast,
    navigate: () => {},
    userData,
    setUserData,
    toastQueue,
  };
  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

export const ToastContext = NavigationContext;
export const useToast = () => useContext(NavigationContext).toast;
