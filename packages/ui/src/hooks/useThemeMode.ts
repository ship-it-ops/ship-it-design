'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import {
  getServerThemeSnapshot,
  getThemeController,
  getThemeStoreSnapshot,
  subscribeThemeStore,
} from '../theme/controller';
import { isDevelopment } from '../theme/rules';
import type { Theme, ThemeMode } from '../theme/types';

export interface UseThemeModeResult {
  /** The chosen mode; `undefined` on the server and until a controller has started. */
  mode: ThemeMode | undefined;
  /** The theme on <html>; `undefined` when `mode` is. */
  resolved: Theme | undefined;
  /** Store and apply a mode through the page's theme controller, started or not. */
  setMode: (mode: ThemeMode) => void;
}

/**
 * The theme mode the page's theme controller holds, the theme it shows on `<html>`, and a
 * `setMode` that stores and applies a new mode through that controller.
 *
 * The hook starts nothing and reads no storage, `matchMedia` or `document` itself: the app
 * calls `createThemeController(options).start()` from `@ship-it-ui/ui/theme` once on the
 * client, and every component using this hook follows that one controller, including one
 * started after the component mounted. Until a controller has started, or been given a mode
 * with `setMode`, `mode` and `resolved` are `undefined`; with no controller on the page, `setMode`
 * does nothing (in development it warns).
 *
 * Safe in server rendering: the server, and the first client render that hydrates it, see
 * `undefined` for both values, so the markup matches whatever theme the page ends up showing.
 *
 * `setMode` keeps its identity for the component's life, and the returned object changes only
 * when the mode or the resolved theme does.
 */
export function useThemeMode(): UseThemeModeResult {
  const snapshot = useSyncExternalStore(
    subscribeThemeStore,
    getThemeStoreSnapshot,
    getServerThemeSnapshot,
  );

  const setMode = useCallback((mode: ThemeMode) => {
    const controller = getThemeController();
    if (controller) {
      controller.setMode(mode);
      return;
    }
    if (isDevelopment()) {
      console.warn(
        `[useThemeMode] setMode(${JSON.stringify(mode)}) did nothing: no theme controller runs on this page. Call createThemeController(options).start() from '@ship-it-ui/ui/theme' once on the client.`,
      );
    }
  }, []);

  return useMemo(
    () => ({ mode: snapshot.mode, resolved: snapshot.resolved, setMode }),
    [snapshot, setMode],
  );
}
