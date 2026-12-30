import type { ThemeControllerOptions } from '@ship-it-ui/ui/theme';

export const theme = {
  storageKey: 'my-app-theme',
  defaultMode: 'system',
} as const satisfies ThemeControllerOptions;
