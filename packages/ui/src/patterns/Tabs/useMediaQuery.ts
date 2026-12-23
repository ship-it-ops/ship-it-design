'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** `window.matchMedia` can be called here: not on the server, nor in a test environment without it. */
function canMatchMedia(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function';
}

function unsubscribeNothing() {}

/** The server cannot know the viewport, so it renders as if no query matches. */
function getServerSnapshot(): boolean {
  return false;
}

/**
 * Whether the media `query` matches the window, kept up to date as it changes.
 * A `null` query asks nothing: `matchMedia` is never called and the result is
 * `false`, as it is wherever `matchMedia` does not exist. Internal to Tabs.
 */
export function useMediaQuery(query: string | null): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (query === null || !canMatchMedia()) return unsubscribeNothing;
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  const getSnapshot = () => query !== null && canMatchMedia() && window.matchMedia(query).matches;
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
