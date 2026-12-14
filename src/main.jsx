// src/main.jsx — PulseGrid entry point
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './pages/App';
import { NavigationProvider } from './lib/navigation';

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('No #root element found in index.html');
}

createRoot(rootEl).render(
  <React.StrictMode>
    <NavigationProvider>
      <App />
    </NavigationProvider>
  </React.StrictMode>
);
