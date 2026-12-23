import { afterEach, describe, expect, it, vi } from 'vitest';

import { createThemeController, getThemeController } from './controller';
import { DEFAULT_THEME_OPTIONS, SCRIPT_OPTIONS_GLOBAL, THEME_ATTRIBUTE } from './rules';
import { themeScript } from './script';
import type { ThemeControllerOptions, ThemeMode, ThemeStorage } from './types';

/*
 * The pre-paint script and the controller must agree on every page: the theme the script
 * writes before the first paint is the one `start()` writes, or the page flashes when the
 * controller starts. Each case runs both against the same storage and `matchMedia`.
 */
const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;
const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

function denied(): never {
  throw new DOMException('denied', 'SecurityError');
}

interface StoredValue {
  label: string;
  seed: () => void;
}

/** Stores `value` where the storage keeps it. */
function stored(storage: ThemeStorage, value: string): StoredValue {
  return {
    label: JSON.stringify(value),
    seed: () => {
      if (storage === 'local') localStorage.setItem(KEY, value);
      else document.cookie = `${KEY}=${value}; path=/`;
    },
  };
}

const ABSENT: StoredValue = { label: 'absent', seed: () => {} };

/** Cookies whose names only contain the key: neither reader may take their value. */
const DECOY_COOKIES = [`x${KEY}`, `${KEY}-x`];

const LOCAL_VALUES: StoredValue[] = [
  ABSENT,
  ...['light', 'dark', 'system', 'blue', ''].map((value) => stored('local', value)),
  {
    label: 'a throwing window.localStorage getter',
    seed: () => {
      localStorage.setItem(KEY, 'light');
      Object.defineProperty(window, 'localStorage', { configurable: true, get: denied });
    },
  },
  {
    label: 'a throwing getItem',
    seed: () => {
      localStorage.setItem(KEY, 'light');
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    },
  },
];

const COOKIE_VALUES: StoredValue[] = [
  ABSENT,
  ...['light', 'dark', 'system', 'blue', ''].map((value) => stored('cookie', value)),
  ...DECOY_COOKIES.map((name) => ({
    label: `only a cookie ${name}=light`,
    seed: () => {
      document.cookie = `${name}=light; path=/`;
    },
  })),
  {
    label: 'a throwing document.cookie getter',
    seed: () => {
      document.cookie = `${KEY}=light; path=/`;
      Object.defineProperty(document, 'cookie', { configurable: true, get: denied });
    },
  },
];

type MatchMedia = 'missing' | 'throwing' | 'matching dark' | 'not matching' | 'matches undefined';

/** Installs a fresh `matchMedia`, one that throws, or removes it. */
function seedMatchMedia(kind: MatchMedia): void {
  if (kind === 'missing') {
    (window as unknown as Record<string, unknown>).matchMedia = undefined;
    return;
  }
  if (kind === 'throwing') {
    window.matchMedia = vi.fn(denied);
    return;
  }
  const matches = kind === 'matches undefined' ? undefined : kind === 'matching dark';
  window.matchMedia = vi.fn(
    (query: string) =>
      ({
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}

interface Case {
  name: string;
  options: ThemeControllerOptions;
  seed: () => void;
}

const MATCH_MEDIA: MatchMedia[] = [
  'missing',
  'throwing',
  'matching dark',
  'not matching',
  'matches undefined',
];
const DEFAULT_MODES: ThemeMode[] = ['light', 'dark', 'system'];

function casesFor(storage: ThemeStorage, values: StoredValue[]): Case[] {
  return values.flatMap((value) =>
    MATCH_MEDIA.flatMap((matchMedia) =>
      DEFAULT_MODES.map((defaultMode) => ({
        name: `${storage} | stored ${value.label} | matchMedia ${matchMedia} | default ${defaultMode}`,
        options: { storage, defaultMode },
        seed: () => {
          value.seed();
          seedMatchMedia(matchMedia);
        },
      })),
    ),
  );
}

const LOCAL_CASES = casesFor('local', LOCAL_VALUES);
const COOKIE_CASES = casesFor('cookie', COOKIE_VALUES);
const CASES = [...LOCAL_CASES, ...COOKIE_CASES];

function cleanUp(): void {
  getThemeController()?.destroy();
  vi.restoreAllMocks();
  if (localStorageDescriptor) Object.defineProperty(window, 'localStorage', localStorageDescriptor);
  delete (document as unknown as Record<string, unknown>).cookie;
  localStorage.clear();
  for (const name of [KEY, ...DECOY_COOKIES]) document.cookie = `${name}=; path=/; max-age=0`;
  html.removeAttribute(THEME_ATTRIBUTE);
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
}

afterEach(cleanUp);

describe('the script and the controller', () => {
  it('cover 255 cases: 120 for localStorage and 135 for the cookie', () => {
    expect(LOCAL_CASES).toHaveLength(120);
    expect(COOKIE_CASES).toHaveLength(135);
    expect(CASES).toHaveLength(255);
    expect(new Set(CASES.map(({ name }) => name)).size).toBe(255);
  });

  it.each(CASES)('agree for $name', ({ options, seed }) => {
    cleanUp();
    seed();

    new Function(themeScript(options))();
    const fromScript = html.getAttribute(THEME_ATTRIBUTE);
    html.removeAttribute(THEME_ATTRIBUTE);

    getThemeController()?.destroy();
    const controller = createThemeController(options);
    controller.start();
    const fromController = html.getAttribute(THEME_ATTRIBUTE);

    expect(fromScript === 'light' || fromScript === 'dark').toBe(true);
    expect(fromController).toBe(fromScript);
    expect(controller.getResolved()).toBe(fromScript);
  });
});
