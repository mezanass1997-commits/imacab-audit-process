import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { Capacitor } from '@capacitor/core';
import App from './App';
import { requestPersistence } from './lib/db';
import './index.css';

requestPersistence();
if (!Capacitor.isNativePlatform()) registerSW({ immediate: true });

if (Capacitor.isNativePlatform()) {
  // Bouton retour Android : revenir en arrière dans l'app plutôt que de la quitter
  import('@capacitor/app').then(({ App: CapApp }) => {
    CapApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack && location.hash !== '#/') history.back();
      else CapApp.exitApp();
    });
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
