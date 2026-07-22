import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import faviconUrl from './assets/Beldex_logo.svg';
import './styles.css';

// Set the favicon from the bundled asset (hashed in production builds).
(() => {
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/x-icon';
  link.href = faviconUrl;
})();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
