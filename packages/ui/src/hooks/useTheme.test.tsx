import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createThemeController, getThemeController } from '../theme/controller';
import { SCRIPT_OPTIONS_GLOBAL } from '../theme/rules';

import { useTheme } from './useTheme';

const KEY = 'k';
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;

afterEach(() => {
  cleanup();
  getThemeController()?.destroy();
  vi.restoreAllMocks();
  localStorage.clear();
  document.cookie = `${KEY}=; path=/; max-age=0`;
  html.removeAttribute('data-theme');
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
});

/** Lets pending `MutationObserver` callbacks run outside React's act scope. */
function flushObservers(): Promise<void> {
  return Promise.resolve();
}

describe('useTheme without a theme controller', () => {
  it('writes data-theme="light" for light and removes the attribute for dark', async () => {
    const error = vi.spyOn(console, 'error');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark');

    act(() => result.current.setTheme('light'));
    await flushObservers();
    expect(html.getAttribute('data-theme')).toBe('light');
    expect(result.current.theme).toBe('light');

    act(() => result.current.setTheme('dark'));
    await flushObservers();
    expect(html.hasAttribute('data-theme')).toBe(false);
    expect(result.current.theme).toBe('dark');

    expect(error).not.toHaveBeenCalled();
  });

  it('sees an outside change after setTheme("dark") on a page with no data-theme', async () => {
    const { result } = renderHook(() => useTheme());
    expect(html.hasAttribute('data-theme')).toBe(false);

    act(() => result.current.setTheme('dark'));
    html.setAttribute('data-theme', 'light');
    await act(async () => {});

    expect(result.current.theme).toBe('light');
  });
});

describe('useTheme with a running theme controller', () => {
  it('stores the choice through the controller and writes dark as data-theme="dark"', async () => {
    const controller = createThemeController({ storageKey: KEY });
    controller.start();
    const error = vi.spyOn(console, 'error');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('dark');

    act(() => result.current.setTheme('light'));
    await flushObservers();
    expect(localStorage.getItem(KEY)).toBe('light');
    expect(html.getAttribute('data-theme')).toBe('light');
    expect(controller.getMode()).toBe('light');
    expect(result.current.theme).toBe('light');

    act(() => result.current.toggle());
    await flushObservers();
    expect(html.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(KEY)).toBe('dark');
    expect(controller.getMode()).toBe('dark');
    expect(result.current.theme).toBe('dark');

    expect(error).not.toHaveBeenCalled();
  });

  it('sees an outside change after setTheme("dark") when data-theme is already dark', async () => {
    createThemeController({ storageKey: KEY }).start();
    const { result } = renderHook(() => useTheme());
    expect(html.getAttribute('data-theme')).toBe('dark');

    act(() => result.current.setTheme('dark'));
    html.setAttribute('data-theme', 'light');
    await act(async () => {});

    expect(result.current.theme).toBe('light');
  });
});
