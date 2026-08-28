import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safely catch benign cross-origin iframe / audio stream errors
window.addEventListener('error', (event) => {
  if (event.message === 'Script error.' || !event.message) {
    // Cross-origin script error from external iframe or media element
    event.preventDefault();
    console.warn('Suppressed cross-origin script error:', event);
    return true;
  }
});

window.addEventListener('unhandledrejection', (event) => {
  if (event.reason?.name === 'AbortError' || String(event.reason).includes('interrupted')) {
    event.preventDefault();
    return;
  }
  console.warn('Unhandled promise rejection:', event.reason);
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

