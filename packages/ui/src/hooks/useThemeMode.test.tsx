import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createThemeController, getThemeController } from '../theme/controller';
import {
  DEFAULT_THEME_OPTIONS,
  PREFERS_DARK_QUERY,
  SCRIPT_OPTIONS_GLOBAL,
  THEME_ATTRIBUTE,
} from '../theme/rules';

import { useThemeMode } from './useThemeMode';

const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  getThemeController()?.destroy();
  localStorage.clear();
  document.cookie = `${KEY}=; path=/; max-age=0`;
  html.removeAttribute(THEME_ATTRIBUTE);
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** Shows what the hook returns, with a button that asks for dark. */
function ThemePanel({ label }: { label: string }) {
  const { mode, resolved, setMode } = useThemeMode();
  return (
    <div>
      <output aria-label={`${label} mode`}>{String(mode)}</output>
      <output aria-label={`${label} resolved`}>{String(resolved)}</output>
      <button type="button" onClick={() => setMode('dark')}>
        {`${label}: use dark`}
      </button>
    </div>
  );
}

function shownMode(label: string): HTMLElement {
  return screen.getByRole('status', { name: `${label} mode` });
}

function shownResolved(label: string): HTMLElement {
  return screen.getByRole('status', { name: `${label} resolved` });
}

/** Starts the document's controller over a stored mode. */
function startWithStored(mode: 'light' | 'dark' | 'system') {
  localStorage.setItem(KEY, mode);
  const controller = createThemeController();
  controller.start();
  return controller;
}

/**
 * Installs a fresh `matchMedia` whose list prefers dark, or not, and plays a change of the
 * system theme to the `change` listeners attached to it.
 */
function mockMatchMedia(prefersDark: boolean) {
  const changeListeners = new Set<(event: MediaQueryListEvent) => void>();
  const list = {
    matches: prefersDark,
    media: PREFERS_DARK_QUERY,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') changeListeners.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') changeListeners.delete(listener);
    }),
    dispatchEvent: vi.fn(),
  };
  const matchMedia = vi.fn((query: string) => {
    list.media = query;
    return list as unknown as MediaQueryList;
  });
  window.matchMedia = matchMedia;
  function change(nextPrefersDark: boolean): void {
    list.matches = nextPrefersDark;
    const event = { matches: nextPrefersDark, media: list.media } as MediaQueryListEvent;
    for (const listener of [...changeListeners]) listener(event);
  }
  return { matchMedia, change };
}

describe('useThemeMode', () => {
  it('renders the undefined state on the server, although a started controller holds light', () => {
    startWithStored('light');
    expect(getThemeController()?.getSnapshot()).toEqual({ mode: 'light', resolved: 'light' });
    const markup = renderToString(<ThemePanel label="Server" />);
    expect(markup).toContain('aria-label="Server mode">undefined</output>');
    expect(markup).toContain('aria-label="Server resolved">undefined</output>');
    expect(markup).not.toContain('light');
  });

  it("shows a started controller's mode and resolved theme once mounted", () => {
    startWithStored('light');
    render(<ThemePanel label="Panel" />);
    expect(shownMode('Panel')).toHaveTextContent('light');
    expect(shownResolved('Panel')).toHaveTextContent('light');
  });

  it('reads nothing itself before a controller exists, and picks up one created and started after mount', () => {
    localStorage.setItem(KEY, 'light');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    render(<ThemePanel label="Panel" />);
    expect(shownMode('Panel')).toHaveTextContent('undefined');
    expect(shownResolved('Panel')).toHaveTextContent('undefined');
    expect(getItem).not.toHaveBeenCalled();

    act(() => {
      createThemeController().start();
    });
    expect(shownMode('Panel')).toHaveTextContent('light');
    expect(shownResolved('Panel')).toHaveTextContent('light');
  });

  it('updates two mounted components at once when one calls setMode, and writes the theme on <html>', async () => {
    const user = userEvent.setup();
    startWithStored('light');
    render(
      <>
        <ThemePanel label="First" />
        <ThemePanel label="Second" />
      </>,
    );
    expect(shownMode('First')).toHaveTextContent('light');
    expect(shownMode('Second')).toHaveTextContent('light');

    await user.click(screen.getByRole('button', { name: 'First: use dark' }));

    for (const label of ['First', 'Second']) {
      expect(shownMode(label)).toHaveTextContent('dark');
      expect(shownResolved(label)).toHaveTextContent('dark');
    }
    expect(html).toHaveAttribute(THEME_ATTRIBUTE, 'dark');
    expect(localStorage.getItem(KEY)).toBe('dark');
  });

  it('follows a change of the system theme while the mode is system', () => {
    const { change } = mockMatchMedia(true);
    startWithStored('system');
    render(<ThemePanel label="Panel" />);
    expect(shownMode('Panel')).toHaveTextContent('system');
    expect(shownResolved('Panel')).toHaveTextContent('dark');

    act(() => change(false));
    expect(shownMode('Panel')).toHaveTextContent('system');
    expect(shownResolved('Panel')).toHaveTextContent('light');
    expect(html).toHaveAttribute(THEME_ATTRIBUTE, 'light');

    act(() => change(true));
    expect(shownResolved('Panel')).toHaveTextContent('dark');
  });

  it('warns once and changes nothing when setMode is called with no controller', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemePanel label="Panel" />);

    await user.click(screen.getByRole('button', { name: 'Panel: use dark' }));

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('createThemeController(options).start()');
    expect(shownMode('Panel')).toHaveTextContent('undefined');
    expect(shownResolved('Panel')).toHaveTextContent('undefined');
    expect(getThemeController()).toBeUndefined();
    expect(html).not.toHaveAttribute(THEME_ATTRIBUTE);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('does not warn about a missing controller in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<ThemePanel label="Panel" />);

    await user.click(screen.getByRole('button', { name: 'Panel: use dark' }));

    expect(warn).not.toHaveBeenCalled();
    expect(shownMode('Panel')).toHaveTextContent('undefined');
  });

  it('returns the same object until the snapshot changes, and the same setMode throughout', () => {
    const { result, rerender } = renderHook(() => useThemeMode());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);

    act(() => {
      startWithStored('light');
    });
    const second = result.current;
    expect(second).not.toBe(first);
    expect(second).toMatchObject({ mode: 'light', resolved: 'light' });
    expect(second.setMode).toBe(first.setMode);
    rerender();
    expect(result.current).toBe(second);
  });
});
