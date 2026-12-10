import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/audiowide';
import '@fontsource/yellowtail';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import App from './App.jsx';
import { startPwa } from './pwa/pwa.js';

startPwa();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
