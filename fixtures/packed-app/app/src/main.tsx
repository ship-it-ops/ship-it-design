/// <reference types="vite/client" />
import { createThemeController } from '@ship-it-ui/ui/theme';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './App';
import { theme } from './theme.config';

import './app.css';

createThemeController(theme).start();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
