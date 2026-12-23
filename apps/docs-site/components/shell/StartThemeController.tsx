'use client';

import { createThemeController } from '@ship-it-ui/ui/theme';
import { useEffect } from 'react';

import { THEME_OPTIONS } from '@/lib/theme';

/**
 * Starts the page's theme controller once on the client, with the options the root layout's
 * `<ThemeScript>` uses, and stops it on unmount. Renders nothing.
 */
export function StartThemeController() {
  useEffect(() => {
    const controller = createThemeController(THEME_OPTIONS);
    controller.start();
    return () => controller.stop();
  }, []);

  return null;
}
