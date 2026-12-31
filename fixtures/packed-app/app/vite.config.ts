import { themeScript } from '@ship-it-ui/ui/theme';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

import { theme } from './src/theme.config';

const themeScriptPlugin: Plugin = {
  name: 'ship-it-theme-script',
  transformIndexHtml: () => [
    { tag: 'script', children: themeScript(theme), injectTo: 'head-prepend' },
  ],
};

export default defineConfig({
  plugins: [react(), tailwindcss(), themeScriptPlugin],
  test: {
    environment: 'jsdom',
    setupFiles: ['@ship-it-ui/ui/test-setup'],
  },
});
