import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

// If a file of an older app version is gone after an update, load the new version.
window.addEventListener('vite:preloadError', () => window.location.reload());

// When a new app version takes over, reload once so the page and its files match.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloaded) {
      reloaded = true;
      window.location.reload();
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
