import {useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

declare global {
  interface Window {
    __RUVYQO_MOUNTED__?: boolean;
  }
}

window.__RUVYQO_MOUNTED__ = true;
try {
  sessionStorage.removeItem('ruvyqo_boot_retry');
} catch {
  // Ignore storage restrictions
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  window.location.reload();
});

if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    try {
      if (sessionStorage.getItem('ruvyqo_sw_reloaded') === '1') return;
      sessionStorage.setItem('ruvyqo_sw_reloaded', '1');
    } catch {
      // Ignore storage restrictions
    }
    window.location.reload();
  });
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    window.setInterval(() => {
      void registration.update().catch(() => {});
    }, 60 * 60 * 1000);
  },
});

function Root() {
  useEffect(() => {
    window.__RUVYQO_MOUNTED__ = true;
    try {
      sessionStorage.removeItem('ruvyqo_sw_reloaded');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}

createRoot(document.getElementById('root')!).render(<Root />);
