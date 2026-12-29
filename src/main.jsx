import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/pixel.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Register offline-first PWA Service Worker in production builds
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        // Trigger background update check when app re-opens
        reg.update().catch(() => {});
      })
      .catch(() => {
        // Ignore registration errors in unsupported/restricted contexts
      });
  });
}
