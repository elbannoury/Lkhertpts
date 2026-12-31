import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import './portal.css'
import './theme.css'
import './alien.css'

// Remove dark mode class addition
createRoot(document.getElementById("root")!).render(<App />);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}
