import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/dm-sans/opsz.css';
import '@fontsource-variable/caveat/wght.css';
import './styles/index.css';
import App from './App';
import { initMusic } from './lib/music';
import { initSmoothScroll } from './lib/smooth';

const root = document.documentElement;
root.classList.add('js');

// Start the opening choreography once the (local) fonts are ready — or after 1.2 s at most.
const ready = () => root.classList.add('is-ready');
Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]).then(ready, ready);

initMusic();
initSmoothScroll();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
