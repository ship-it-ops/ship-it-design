import type { ThemeControllerOptions } from '@ship-it-ui/ui/theme';

/**
 * The docs site's theme options, shared by the pre-paint script in the root layout and the
 * controller that starts on the client. `theme` is the localStorage key readers already have
 * their choice under, and a first visit is dark, as before.
 */
export const THEME_OPTIONS = {
  storageKey: 'theme',
  defaultMode: 'dark',
} as const satisfies ThemeControllerOptions;
