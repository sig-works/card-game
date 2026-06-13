import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import CardGameApp from './CardGameApp.tsx';
import './global.css';
import './card-game.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CardGameApp />
  </StrictMode>
);
