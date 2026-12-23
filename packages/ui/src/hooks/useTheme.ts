'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { getThemeController } from '../theme/controller';
import type { Theme } from '../theme/types';

export type { Theme };

/**
 * Read and toggle the active theme (`[data-theme]` on `<html>`).
 *
 * `dark` is the default — when the attribute is absent, dark theme applies.
 * `light` is the opt-in: setting it adds `data-theme="light"` to the document root.
 *
 * When the page has a theme controller (made with `createThemeController` from
 * `@ship-it-ui/ui/theme`, even one not yet started), `setTheme` and `toggle` go through it:
 * the choice is stored, and dark is written as `data-theme="dark"`. Without one, they write
 * the attribute themselves, as above.
 *
 * Usage:
 *   const { theme, setTheme, toggle } = useTheme();
 *   <Switch on={theme === 'light'} onChange={toggle} />
 */
export function useTheme(): {
  theme: Theme;
  setTheme: (next: Theme) => void;
  toggle: () => void;
} {
  // Initialize to 'dark' on both server and client to avoid SSR hydration mismatch.
  // The real DOM value is read post-mount in the effect below.
  const [theme, setThemeState] = useState<Theme>('dark');
  // Flag the MutationObserver to skip the mutation it's about to see from our
  // own setter — otherwise the microtask-scheduled observer callback fires
  // after the click handler returns and trips an act() warning in tests for
  // a state update that would be a no-op anyway.
  const internalMutation = useRef(false);

  const setTheme = useCallback((next: Theme) => {
    const controller = getThemeController();
    if (controller) {
      // The controller writes `light` or `dark`, and only when the attribute differs.
      if (document.documentElement.getAttribute('data-theme') !== next) {
        internalMutation.current = true;
      }
      controller.setMode(next);
      setThemeState(next);
      return;
    }
    if (typeof document === 'undefined') {
      setThemeState(next);
      return;
    }
    // Set the flag only when the write queues a mutation: removing an absent attribute
    // queues none, and a flag left set would swallow the next outside change.
    const root = document.documentElement;
    if (next === 'light') {
      internalMutation.current = true;
      root.setAttribute('data-theme', 'light');
    } else if (root.hasAttribute('data-theme')) {
      internalMutation.current = true;
      root.removeAttribute('data-theme');
    }
    setThemeState(next);
  }, []);

  const toggle = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  // Sync state with the actual DOM attribute on mount, then keep it in sync if
  // something else flips the attribute (e.g., a test, a parent app).
  useEffect(() => {
    const initial = document.documentElement.getAttribute('data-theme');
    setThemeState(initial === 'light' ? 'light' : 'dark');
    const observer = new MutationObserver(() => {
      if (internalMutation.current) {
        internalMutation.current = false;
        return;
      }
      const attr = document.documentElement.getAttribute('data-theme');
      setThemeState(attr === 'light' ? 'light' : 'dark');
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  return { theme, setTheme, toggle };
}
