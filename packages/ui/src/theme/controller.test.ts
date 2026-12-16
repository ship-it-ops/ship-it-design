import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createThemeController,
  getServerThemeSnapshot,
  getThemeController,
  getThemeStoreSnapshot,
  subscribeThemeStore,
} from './controller';
import {
  DEFAULT_THEME_OPTIONS,
  PREFERS_DARK_QUERY,
  SCRIPT_OPTIONS_GLOBAL,
  THEME_ATTRIBUTE,
  readCookieValue,
} from './rules';
import type { ThemeController, ThemeControllerOptions } from './types';

const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const OTHER_KEY = 'app.theme:v1';
const HUB = Symbol.for('@ship-it-ui/theme-controller');
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;
const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

/** Functions that unsubscribe what a test subscribed, called before the controller is destroyed. */
let unsubscribers: Array<() => void> = [];

afterEach(() => {
  for (const unsubscribe of unsubscribers) unsubscribe();
  unsubscribers = [];
  getThemeController()?.destroy();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  if (localStorageDescriptor) Object.defineProperty(window, 'localStorage', localStorageDescriptor);
  delete (document as unknown as Record<string, unknown>).cookie;
  localStorage.clear();
  for (const name of [KEY, OTHER_KEY]) document.cookie = `${name}=; path=/; max-age=0`;
  html.removeAttribute(THEME_ATTRIBUTE);
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
});

/** What the document-wide slot holds. */
function hubSlot(): unknown {
  return (globalThis as unknown as Record<symbol, unknown>)[HUB];
}

function theme(): string | null {
  return html.getAttribute(THEME_ATTRIBUTE);
}

/** Subscribes a fresh mock to the controller, unsubscribed after the test. */
function listen(controller: ThemeController) {
  const listener = vi.fn();
  unsubscribers.push(controller.subscribe(listener));
  return listener;
}

/** Lets a `MutationObserver` callback run. */
function flushObservers(): Promise<void> {
  return Promise.resolve();
}

function denied(): never {
  throw new DOMException('denied', 'SecurityError');
}

function setCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/`;
}

/** Announces a change of localStorage, as another tab of the same origin would. */
function storageEvent(key: string | null, newValue: string | null = null): void {
  window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
}

/**
 * Installs a fresh `matchMedia` whose list prefers dark, or not, and keeps the `change`
 * listeners attached to it, so a test can count them and play a change of the system theme.
 */
function mockMatchMedia(matches: boolean) {
  const changeListeners = new Set<EventListenerOrEventListenerObject>();
  const list = {
    matches,
    media: PREFERS_DARK_QUERY,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') changeListeners.add(listener);
    }),
    removeEventListener: vi.fn((type: string, listener: EventListenerOrEventListenerObject) => {
      if (type === 'change') changeListeners.delete(listener);
    }),
    dispatchEvent: vi.fn(),
  };
  const matchMedia = vi.fn((query: string) => {
    list.media = query;
    return list as unknown as MediaQueryList;
  });
  window.matchMedia = matchMedia;
  /** Plays a change of the system theme to every attached listener. */
  function change(prefersDark: boolean): void {
    list.matches = prefersDark;
    const event = { matches: prefersDark, media: list.media } as MediaQueryListEvent;
    for (const listener of [...changeListeners]) {
      if (typeof listener === 'function') listener(event);
      else listener.handleEvent(event);
    }
  }
  return { matchMedia, list, changeListeners, change };
}

/**
 * Installs a fresh `matchMedia` whose list lacks `addEventListener`: with `'addListener'` it
 * has only the older `addListener` and `removeListener` (Safari before 14), with `'neither'`
 * it has no way to listen at all. Keeps the attached listeners, as `mockMatchMedia` does.
 */
function mockOlderMatchMedia(matches: boolean, api: 'addListener' | 'neither') {
  const changeListeners = new Set<(event: MediaQueryListEvent) => void>();
  const list: Record<string, unknown> = { matches, media: PREFERS_DARK_QUERY, onchange: null };
  const addListener = vi.fn((listener: (event: MediaQueryListEvent) => void) => {
    changeListeners.add(listener);
  });
  const removeListener = vi.fn((listener: (event: MediaQueryListEvent) => void) => {
    changeListeners.delete(listener);
  });
  if (api === 'addListener') Object.assign(list, { addListener, removeListener });
  window.matchMedia = vi.fn(() => list as unknown as MediaQueryList);
  /** Plays a change of the system theme to every attached listener. */
  function change(prefersDark: boolean): void {
    list.matches = prefersDark;
    const event = { matches: prefersDark, media: PREFERS_DARK_QUERY } as MediaQueryListEvent;
    for (const listener of [...changeListeners]) listener(event);
  }
  return { addListener, removeListener, changeListeners, change };
}

/**
 * Installs a stand-in for `BroadcastChannel` and returns every channel made with it, in order.
 * A test reads what a channel posted and whether it was closed, and plays a message another
 * tab posted with `receive` (two controllers cannot share one page's slot, so the other tab is
 * played on the channel itself). A closed channel hears nothing and cannot post, as in a
 * browser.
 */
function mockBroadcastChannel() {
  const channels: FakeBroadcastChannel[] = [];
  class FakeBroadcastChannel {
    readonly posted: unknown[] = [];
    readonly listeners = new Set<EventListenerOrEventListenerObject>();
    onmessage: ((event: MessageEvent) => void) | null = null;
    closed = false;
    constructor(readonly name: string) {
      channels.push(this);
    }
    postMessage(data: unknown): void {
      if (this.closed) throw new DOMException('closed', 'InvalidStateError');
      this.posted.push(data);
    }
    addEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
      if (type === 'message') this.listeners.add(listener);
    }
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject): void {
      if (type === 'message') this.listeners.delete(listener);
    }
    close(): void {
      this.closed = true;
    }
    /** A message another tab posted on a channel of the same name. */
    receive(data: unknown): void {
      if (this.closed) return;
      const event = new MessageEvent('message', { data });
      this.onmessage?.(event);
      for (const listener of [...this.listeners]) {
        if (typeof listener === 'function') listener(event);
        else listener.handleEvent(event);
      }
    }
  }
  vi.stubGlobal('BroadcastChannel', FakeBroadcastChannel);
  return channels;
}

/** Keeps the `storage` listeners attached to `window`, by watching add and remove. */
function trackStorageListeners(): Set<unknown> {
  const live = new Set<unknown>();
  const add = window.addEventListener;
  const remove = window.removeEventListener;
  vi.spyOn(window, 'addEventListener').mockImplementation(function (
    this: Window,
    ...args: Parameters<Window['addEventListener']>
  ) {
    if (args[0] === 'storage') live.add(args[1]);
    add.apply(window, args);
  });
  vi.spyOn(window, 'removeEventListener').mockImplementation(function (
    this: Window,
    ...args: Parameters<Window['removeEventListener']>
  ) {
    if (args[0] === 'storage') live.delete(args[1]);
    remove.apply(window, args);
  });
  return live;
}

/** Keeps the `MutationObserver`s watching `<html>`, by watching observe and disconnect. */
function trackObservers(): Set<MutationObserver> {
  const live = new Set<MutationObserver>();
  const observe = MutationObserver.prototype.observe;
  const disconnect = MutationObserver.prototype.disconnect;
  vi.spyOn(MutationObserver.prototype, 'observe').mockImplementation(function (
    this: MutationObserver,
    target: Node,
    init?: MutationObserverInit,
  ) {
    if (target === html) live.add(this);
    observe.call(this, target, init);
  });
  vi.spyOn(MutationObserver.prototype, 'disconnect').mockImplementation(function (
    this: MutationObserver,
  ) {
    live.delete(this);
    disconnect.call(this);
  });
  return live;
}

/** Calls `createThemeController` with a value the types would refuse, as plain JavaScript could. */
function createUntyped(options: Record<string, unknown>): ThemeController {
  return createThemeController(options as ThemeControllerOptions);
}

describe('start and set', () => {
  it.each<[string, Record<string, unknown>, string]>([
    ['an empty storageKey', { storageKey: '' }, 'storageKey'],
    ['a storageKey with a __Host- prefix', { storageKey: '__Host-x' }, 'storageKey'],
    [
      'a storageKey that is an object with a toString',
      { storageKey: { toString: () => 'ok' } },
      'storageKey',
    ],
    ['a storageKey that is a number', { storageKey: 42 }, 'storageKey'],
    ['an unknown storage', { storage: 'session' }, 'storage'],
    ['an unknown defaultMode', { defaultMode: 'blue' }, 'defaultMode'],
  ])(
    'throws a TypeError naming the option for %s, and registers nothing',
    (_label, options, name) => {
      let error: unknown;
      try {
        createUntyped(options);
      } catch (caught) {
        error = caught;
      }
      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).toContain(`option ${name}:`);
      expect(getThemeController()).toBeUndefined();
    },
  );

  it('registers a controller made with valid options', () => {
    const controller = createThemeController({ storage: 'cookie', storageKey: OTHER_KEY });
    expect(getThemeController()).toBe(controller);
    expect(controller.options).toEqual({
      storage: 'cookie',
      storageKey: OTHER_KEY,
      defaultMode: 'dark',
    });
  });

  it('does nothing on creation: no storage read, no attribute, no listener', () => {
    localStorage.setItem(KEY, 'light');
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const controller = createThemeController();
    expect(getItem).not.toHaveBeenCalled();
    expect(theme()).toBeNull();
    expect(storageListeners.size).toBe(0);
    expect(observers.size).toBe(0);
    expect(controller.getMode()).toBeUndefined();
  });

  it('applies a light mode kept in localStorage', () => {
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    controller.start();
    expect(theme()).toBe('light');
    expect(controller.getMode()).toBe('light');
    expect(controller.getResolved()).toBe('light');
  });

  it('applies a dark mode kept in localStorage over a light default, under the key it is given', () => {
    localStorage.setItem(KEY, 'light');
    localStorage.setItem(OTHER_KEY, 'dark');
    const controller = createThemeController({ storageKey: OTHER_KEY, defaultMode: 'light' });
    controller.start();
    expect(theme()).toBe('dark');
    expect(controller.getMode()).toBe('dark');
  });

  it('applies a light mode kept in the cookie', () => {
    setCookie(KEY, 'light');
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    expect(theme()).toBe('light');
    expect(controller.getMode()).toBe('light');
  });

  it.each([
    ['dark', undefined],
    ['light', 'light'],
  ] as const)('applies the default, %s, when nothing is stored', (expected, defaultMode) => {
    const controller = createThemeController({ defaultMode });
    controller.start();
    expect(theme()).toBe(expected);
    expect(controller.getMode()).toBe(expected);
  });

  it.each(['blue', '', 'Light'])('applies the default for a stored %j', (stored) => {
    localStorage.setItem(KEY, stored);
    const controller = createThemeController({ defaultMode: 'light' });
    controller.start();
    expect(theme()).toBe('light');
    expect(controller.getMode()).toBe('light');
  });

  it('applies the default when getItem throws, and setMode still applies', () => {
    localStorage.setItem(KEY, 'dark');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    const controller = createThemeController({ defaultMode: 'light' });
    expect(() => controller.start()).not.toThrow();
    expect(theme()).toBe('light');
    expect(() => controller.setMode('dark')).not.toThrow();
    expect(theme()).toBe('dark');
  });

  it('applies the default when reading window.localStorage throws, and setMode does not throw', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: denied });
    const controller = createThemeController({ defaultMode: 'light' });
    expect(() => controller.start()).not.toThrow();
    expect(theme()).toBe('light');
    expect(() => controller.setMode('dark')).not.toThrow();
    expect(theme()).toBe('dark');
  });

  it('applies the default when reading document.cookie throws, and setMode does not throw', () => {
    setCookie(KEY, 'dark');
    Object.defineProperty(document, 'cookie', { configurable: true, get: denied });
    const controller = createThemeController({ storage: 'cookie', defaultMode: 'light' });
    expect(() => controller.start()).not.toThrow();
    expect(theme()).toBe('light');
    expect(() => controller.setMode('dark')).not.toThrow();
    expect(theme()).toBe('dark');
  });

  it('setMode writes localStorage under the key, and the cookie not at all', () => {
    const controller = createThemeController({ storageKey: OTHER_KEY });
    controller.setMode('light');
    expect(localStorage.getItem(OTHER_KEY)).toBe('light');
    expect(readCookieValue(document.cookie, OTHER_KEY)).toBeUndefined();
    expect(theme()).toBe('light');
  });

  it('setMode with cookie storage writes a cookie that reads back, and localStorage not at all', () => {
    const controller = createThemeController({ storage: 'cookie', storageKey: OTHER_KEY });
    controller.setMode('system');
    expect(readCookieValue(document.cookie, OTHER_KEY)).toBe('system');
    expect(localStorage.getItem(OTHER_KEY)).toBeNull();
  });

  it('writes the cookie in the stated format', () => {
    const writes: string[] = [];
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => '',
      set: (value: string) => writes.push(value),
    });
    createThemeController({ storage: 'cookie' }).setMode('light');
    expect(writes).toEqual([`${KEY}=light; path=/; max-age=31536000; samesite=lax`]);
  });

  it('writes light or dark on <html>, and never removes the attribute', () => {
    const removeAttribute = vi.spyOn(html, 'removeAttribute');
    mockMatchMedia(false);
    const controller = createThemeController();
    controller.start();
    expect(theme()).toBe('dark');
    for (const [mode, expected] of [
      ['light', 'light'],
      ['dark', 'dark'],
      ['system', 'light'],
    ] as const) {
      controller.setMode(mode);
      expect(theme()).toBe(expected);
    }
    controller.stop();
    expect(removeAttribute).not.toHaveBeenCalled();
    expect(theme()).toBe('light');
  });

  it('leaves the attribute untouched when start() finds the value already there', () => {
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    localStorage.setItem(KEY, 'light');
    const observer = new MutationObserver(() => {});
    observer.observe(html, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });
    createThemeController().start();
    const records = observer.takeRecords();
    observer.disconnect();
    expect(records).toHaveLength(0);
    expect(theme()).toBe('light');
  });

  it('writes the attribute when start() finds another value, which shows the observer above can see one', () => {
    html.setAttribute(THEME_ATTRIBUTE, 'dark');
    localStorage.setItem(KEY, 'light');
    const observer = new MutationObserver(() => {});
    observer.observe(html, { attributes: true, attributeFilter: [THEME_ATTRIBUTE] });
    createThemeController().start();
    const records = observer.takeRecords();
    observer.disconnect();
    expect(records).toHaveLength(1);
  });

  it('calls subscribers once per change, not when nothing changed, and still after stop() then start()', async () => {
    const controller = createThemeController();
    const listener = listen(controller);
    controller.start();
    expect(listener).toHaveBeenCalledTimes(1);
    controller.setMode('light');
    expect(listener).toHaveBeenCalledTimes(2);
    controller.setMode('light');
    expect(listener).toHaveBeenCalledTimes(2);
    await flushObservers();
    expect(listener).toHaveBeenCalledTimes(2);
    controller.stop();
    controller.start();
    expect(listener).toHaveBeenCalledTimes(2);
    controller.setMode('dark');
    expect(listener).toHaveBeenCalledTimes(3);
    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('stops calling a subscriber once it unsubscribed', () => {
    const controller = createThemeController();
    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);
    controller.setMode('light');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    controller.setMode('dark');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('returns the same snapshot while nothing changed, and a new frozen one after a change', () => {
    const controller = createThemeController();
    controller.start();
    const first = controller.getSnapshot();
    expect(controller.getSnapshot()).toBe(first);
    controller.setMode('dark');
    expect(controller.getSnapshot()).toBe(first);
    expect(first).toEqual({ mode: 'dark', resolved: 'dark' });
    expect(Object.isFrozen(first)).toBe(true);
    controller.setMode('light');
    const second = controller.getSnapshot();
    expect(second).not.toBe(first);
    expect(second).toEqual({ mode: 'light', resolved: 'light' });
    expect(Object.isFrozen(second)).toBe(true);
  });

  it('holds the empty snapshot before start(), and the server snapshot stays empty after it', () => {
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    const empty = controller.getSnapshot();
    expect(empty).toEqual({ mode: undefined, resolved: undefined });
    expect(Object.isFrozen(empty)).toBe(true);
    expect(controller.getMode()).toBeUndefined();
    expect(controller.getResolved()).toBeUndefined();
    expect(getServerThemeSnapshot()).toBe(empty);
    controller.start();
    expect(controller.getSnapshot()).toEqual({ mode: 'light', resolved: 'light' });
    expect(getServerThemeSnapshot()).toBe(empty);
    expect(getServerThemeSnapshot()).toEqual({ mode: undefined, resolved: undefined });
  });

  it('fills the snapshot on setMode() before start()', () => {
    const controller = createThemeController();
    controller.setMode('light');
    expect(controller.getSnapshot()).toEqual({ mode: 'light', resolved: 'light' });
  });

  it('applies the mode, and throws nothing, when setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    const controller = createThemeController();
    expect(() => controller.setMode('light')).not.toThrow();
    expect(theme()).toBe('light');
    expect(controller.getMode()).toBe('light');
  });

  it('ignores an invalid mode and warns in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    controller.start();
    const before = controller.getSnapshot();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    controller.setMode('blue' as never);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('"blue"');
    expect(controller.getSnapshot()).toBe(before);
    expect(theme()).toBe('light');
    expect(setItem).not.toHaveBeenCalled();
    controller.setMode('dark');
    expect(warn).toHaveBeenCalledTimes(1);
    expect(theme()).toBe('dark');
  });

  it('ignores an invalid mode without a warning in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const controller = createThemeController();
    controller.setMode('blue' as never);
    expect(warn).not.toHaveBeenCalled();
    expect(controller.getMode()).toBeUndefined();
  });

  it('attaches one observer and one storage listener when start() is called twice', () => {
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const controller = createThemeController();
    controller.start();
    controller.start();
    expect(storageListeners.size).toBe(1);
    expect(observers.size).toBe(1);
    expect(window.addEventListener).toHaveBeenCalledTimes(1);
  });

  it('attaches no storage listener with cookie storage', () => {
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    createThemeController({ storage: 'cookie' }).start();
    expect(storageListeners.size).toBe(0);
    expect(observers.size).toBe(1);
  });

  it('removes its listeners on stop()', () => {
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const controller = createThemeController();
    controller.start();
    controller.stop();
    expect(storageListeners.size).toBe(0);
    expect(observers.size).toBe(0);
  });

  it('after start(), stop(), start() has one storage listener and one observer, and applies both', async () => {
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const controller = createThemeController();
    const listener = listen(controller);
    controller.start();
    controller.stop();
    localStorage.setItem(KEY, 'light');
    controller.start();
    expect(theme()).toBe('light');
    expect(storageListeners.size).toBe(1);
    expect(observers.size).toBe(1);

    localStorage.setItem(KEY, 'dark');
    storageEvent(KEY, 'dark');
    expect(theme()).toBe('dark');
    expect(controller.getMode()).toBe('dark');

    listener.mockClear();
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    await flushObservers();
    expect(controller.getResolved()).toBe('light');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('applies neither a storage event nor an outside change while stopped', async () => {
    const controller = createThemeController();
    controller.start();
    controller.stop();
    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    await flushObservers();
    expect(controller.getMode()).toBe('dark');
    expect(controller.getResolved()).toBe('dark');
  });
});

describe('system', () => {
  it('does not call matchMedia while the mode is light or dark', () => {
    localStorage.setItem(KEY, 'light');
    const { matchMedia } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    controller.setMode('dark');
    controller.setMode('light');
    expect(matchMedia).not.toHaveBeenCalled();
    controller.setMode('system');
    expect(matchMedia).toHaveBeenCalledWith(PREFERS_DARK_QUERY);
  });

  it.each([
    [true, 'dark'],
    [false, 'light'],
  ] as const)('resolves system when the system prefers dark is %s', (prefersDark, expected) => {
    localStorage.setItem(KEY, 'system');
    mockMatchMedia(prefersDark);
    const controller = createThemeController();
    controller.start();
    expect(controller.getMode()).toBe('system');
    expect(controller.getResolved()).toBe(expected);
    expect(theme()).toBe(expected);
  });

  it('follows a change of the system theme while the mode is system', () => {
    localStorage.setItem(KEY, 'system');
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    const listener = listen(controller);
    controller.start();
    expect(changeListeners.size).toBe(1);
    expect(theme()).toBe('dark');
    listener.mockClear();
    change(false);
    expect(controller.getResolved()).toBe('light');
    expect(theme()).toBe('light');
    expect(controller.getMode()).toBe('system');
    expect(listener).toHaveBeenCalledTimes(1);
    change(true);
    expect(controller.getResolved()).toBe('dark');
    expect(theme()).toBe('dark');
  });

  it('removes the change listener when setMode leaves system', () => {
    localStorage.setItem(KEY, 'system');
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    controller.setMode('dark');
    expect(changeListeners.size).toBe(0);
    change(false);
    expect(theme()).toBe('dark');
    expect(controller.getResolved()).toBe('dark');
  });

  it('attaches the change listener when setMode enters system after start()', () => {
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    expect(changeListeners.size).toBe(0);
    controller.setMode('system');
    expect(changeListeners.size).toBe(1);
    controller.setMode('system');
    expect(changeListeners.size).toBe(1);
    change(false);
    expect(theme()).toBe('light');
  });

  it('removes the change listener on stop()', () => {
    localStorage.setItem(KEY, 'system');
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    controller.stop();
    expect(changeListeners.size).toBe(0);
    change(false);
    expect(theme()).toBe('dark');
  });

  it('attaches no change listener on setMode before start(), and one on start()', () => {
    const { changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.setMode('system');
    expect(changeListeners.size).toBe(0);
    expect(theme()).toBe('dark');
    controller.start();
    expect(changeListeners.size).toBe(1);
  });

  it('after start(), stop(), start() in system mode has one change listener, which still applies', () => {
    localStorage.setItem(KEY, 'system');
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    controller.stop();
    controller.start();
    expect(changeListeners.size).toBe(1);
    change(false);
    expect(theme()).toBe('light');
    expect(controller.getResolved()).toBe('light');
  });

  it('resolves system to dark, and throws nothing, without matchMedia', () => {
    (window as unknown as Record<string, unknown>).matchMedia = undefined;
    const controller = createThemeController({ defaultMode: 'system' });
    expect(() => controller.start()).not.toThrow();
    expect(theme()).toBe('dark');
    expect(controller.getResolved()).toBe('dark');
    controller.setMode('light');
    expect(() => controller.setMode('system')).not.toThrow();
    expect(theme()).toBe('dark');
  });

  it('counts a matches that is not a boolean as not preferring dark, at start and on a change', () => {
    localStorage.setItem(KEY, 'system');
    const { list, change } = mockMatchMedia(true);
    (list as Record<string, unknown>).matches = undefined;
    const controller = createThemeController();
    controller.start();
    expect(theme()).toBe('light');
    expect(controller.getResolved()).toBe('light');
    change(true);
    expect(theme()).toBe('dark');
    change(undefined as unknown as boolean);
    expect(theme()).toBe('light');
  });
});

describe('older and broken matchMedia', () => {
  it('with only addListener, attaches with it, follows a change, and detaches on stop() and destroy()', () => {
    localStorage.setItem(KEY, 'system');
    const { addListener, removeListener, changeListeners, change } = mockOlderMatchMedia(
      true,
      'addListener',
    );
    const controller = createThemeController();
    expect(() => controller.start()).not.toThrow();
    expect(addListener).toHaveBeenCalledTimes(1);
    expect(changeListeners.size).toBe(1);
    expect(theme()).toBe('dark');

    change(false);
    expect(theme()).toBe('light');
    expect(controller.getResolved()).toBe('light');

    expect(() => controller.stop()).not.toThrow();
    expect(removeListener).toHaveBeenCalledTimes(1);
    expect(removeListener).toHaveBeenCalledWith(addListener.mock.calls[0]?.[0]);
    expect(changeListeners.size).toBe(0);
    change(true);
    expect(theme()).toBe('light');

    controller.start();
    expect(changeListeners.size).toBe(1);
    expect(() => controller.destroy()).not.toThrow();
    expect(changeListeners.size).toBe(0);
    expect(getThemeController()).toBeUndefined();
  });

  it('with only addListener, detaches when the mode leaves system', () => {
    localStorage.setItem(KEY, 'system');
    const { changeListeners, change } = mockOlderMatchMedia(true, 'addListener');
    const controller = createThemeController();
    controller.start();
    expect(changeListeners.size).toBe(1);
    controller.setMode('dark');
    expect(changeListeners.size).toBe(0);
    change(false);
    expect(theme()).toBe('dark');
  });

  it.each([
    [true, 'dark'],
    [false, 'light'],
  ] as const)(
    'with no way to listen, starts, resolves from matches %s to %s, and stops and is destroyed',
    (prefersDark, expected) => {
      localStorage.setItem(KEY, 'system');
      mockOlderMatchMedia(prefersDark, 'neither');
      const controller = createThemeController();
      expect(() => controller.start()).not.toThrow();
      expect(theme()).toBe(expected);
      expect(controller.getResolved()).toBe(expected);
      expect(() => controller.setMode('system')).not.toThrow();
      expect(() => controller.stop()).not.toThrow();
      expect(() => controller.destroy()).not.toThrow();
      expect(getThemeController()).toBeUndefined();
    },
  );

  it('when matchMedia throws, starts and resolves system to dark as the script does, and is destroyed', () => {
    localStorage.setItem(KEY, 'system');
    window.matchMedia = vi.fn(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const controller = createThemeController({ defaultMode: 'light' });
    expect(() => controller.start()).not.toThrow();
    expect(theme()).toBe('dark');
    expect(controller.getResolved()).toBe('dark');
    controller.setMode('light');
    expect(() => controller.setMode('system')).not.toThrow();
    expect(theme()).toBe('dark');
    expect(() => controller.stop()).not.toThrow();
    expect(() => controller.destroy()).not.toThrow();
    expect(getThemeController()).toBeUndefined();
  });

  it('is left stopped, with nothing attached, when something inside start() throws, and starts again', () => {
    localStorage.setItem(KEY, 'system');
    const { changeListeners } = mockMatchMedia(true);
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const failure = new Error('observe failed');
    vi.mocked(MutationObserver.prototype.observe).mockImplementationOnce(() => {
      throw failure;
    });
    const controller = createThemeController();

    expect(() => controller.start()).toThrow(failure);
    expect(changeListeners.size).toBe(0);
    expect(storageListeners.size).toBe(0);
    expect(observers.size).toBe(0);

    expect(() => controller.start()).not.toThrow();
    expect(changeListeners.size).toBe(1);
    expect(storageListeners.size).toBe(1);
    expect(observers.size).toBe(1);
    expect(() => controller.destroy()).not.toThrow();
    expect(changeListeners.size).toBe(0);
  });

  it('keeps the first error and can start again when the undo after a failed start() throws too', () => {
    localStorage.setItem(KEY, 'system');
    const { list } = mockMatchMedia(true);
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    const failure = new Error('observe failed');
    vi.mocked(MutationObserver.prototype.observe).mockImplementationOnce(() => {
      throw failure;
    });
    list.removeEventListener.mockImplementationOnce(() => {
      throw new Error('remove failed');
    });
    const controller = createThemeController();

    expect(() => controller.start()).toThrow(failure);

    expect(() => controller.start()).not.toThrow();
    expect(storageListeners.size).toBe(1);
    expect(observers.size).toBe(1);
  });
});

describe('other tabs', () => {
  it('applies the mode of a storage event for the key without writing storage', () => {
    const controller = createThemeController();
    controller.start();
    localStorage.setItem(KEY, 'light');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    storageEvent(KEY, 'light');
    expect(controller.getMode()).toBe('light');
    expect(theme()).toBe('light');
    expect(setItem).not.toHaveBeenCalled();
  });

  it('applies the default after localStorage.clear() and an event with a null key', () => {
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    controller.start();
    expect(theme()).toBe('light');
    localStorage.clear();
    storageEvent(null);
    expect(controller.getMode()).toBe('dark');
    expect(theme()).toBe('dark');
  });

  it('ignores an event for another key, and applies one for its own', () => {
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    controller.start();
    localStorage.setItem(KEY, 'dark');
    localStorage.setItem(OTHER_KEY, 'dark');
    storageEvent(OTHER_KEY, 'dark');
    expect(controller.getMode()).toBe('light');
    expect(theme()).toBe('light');
    storageEvent(KEY, 'dark');
    expect(theme()).toBe('dark');
  });

  it('ignores storage events with cookie storage; the next start reads the cookie', () => {
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    setCookie(KEY, 'light');
    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    storageEvent(null);
    expect(controller.getMode()).toBe('dark');
    expect(theme()).toBe('dark');
    controller.stop();
    controller.start();
    expect(theme()).toBe('light');
  });

  it('with cookie storage, opens a channel named from the key on start(), and posts each mode setMode stores, after writing the cookie', () => {
    const channels = mockBroadcastChannel();
    const controller = createThemeController({ storage: 'cookie', storageKey: OTHER_KEY });
    controller.setMode('light');
    expect(channels).toHaveLength(0);
    controller.start();
    expect(channels.map((channel) => channel.name)).toEqual([`ship-it-theme:${OTHER_KEY}`]);
    const channel = channels[0]!;
    const cookieWhenPosted: Array<string | undefined> = [];
    const postMessage = channel.postMessage.bind(channel);
    vi.spyOn(channel, 'postMessage').mockImplementation((data: unknown) => {
      cookieWhenPosted.push(readCookieValue(document.cookie, OTHER_KEY));
      postMessage(data);
    });
    controller.setMode('dark');
    controller.setMode('system');
    expect(channel.posted).toEqual(['dark', 'system']);
    expect(cookieWhenPosted).toEqual(['dark', 'system']);
  });

  it('with cookie storage, applies a message from another tab by reading the cookie again, and writes nothing', () => {
    const channels = mockBroadcastChannel();
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    const listener = listen(controller);
    expect(theme()).toBe('dark');
    setCookie(KEY, 'light');
    const writeCookie = vi.spyOn(document, 'cookie', 'set');
    const channel = channels[0]!;
    // The message's data is not trusted: the cookie is read again.
    channel.receive('dark');
    expect(controller.getMode()).toBe('light');
    expect(theme()).toBe('light');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(writeCookie).not.toHaveBeenCalled();
    expect(channel.posted).toEqual([]);
  });

  it('with cookie storage, follows the system after a message to system', () => {
    const channels = mockBroadcastChannel();
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    setCookie(KEY, 'system');
    channels[0]!.receive('system');
    expect(controller.getMode()).toBe('system');
    expect(changeListeners.size).toBe(1);
    change(false);
    expect(theme()).toBe('light');
  });

  it('closes the channel on stop() and destroy(), hears nothing while stopped, and opens one again on start()', () => {
    const channels = mockBroadcastChannel();
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    controller.stop();
    expect(channels).toHaveLength(1);
    expect(channels[0]!.closed).toBe(true);
    expect(() => controller.setMode('light')).not.toThrow();
    expect(channels[0]!.posted).toEqual([]);

    controller.start();
    expect(channels).toHaveLength(2);
    expect(channels[1]!.closed).toBe(false);
    controller.setMode('dark');
    expect(channels[1]!.posted).toEqual(['dark']);
    controller.destroy();
    expect(channels[1]!.closed).toBe(true);
  });

  it('with cookie storage, posts the mode even when a subscriber throws on setMode', () => {
    const channels = mockBroadcastChannel();
    const failure = new Error('subscriber failed');
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    unsubscribers.push(
      controller.subscribe(() => {
        throw failure;
      }),
    );
    expect(() => controller.setMode('light')).toThrow(failure);
    expect(channels[0]!.posted).toEqual(['light']);
  });

  it('with cookie storage, opens one channel when start() is called twice', () => {
    const channels = mockBroadcastChannel();
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    controller.start();
    expect(channels).toHaveLength(1);
  });

  it('opens no channel with local storage, which keeps the storage event', () => {
    const channels = mockBroadcastChannel();
    const storageListeners = trackStorageListeners();
    const controller = createThemeController();
    controller.start();
    controller.setMode('light');
    expect(channels).toHaveLength(0);
    expect(storageListeners.size).toBe(1);
  });

  it('with cookie storage and no BroadcastChannel, starts, stores, stops and is destroyed as before', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    const controller = createThemeController({ storage: 'cookie' });
    expect(() => controller.start()).not.toThrow();
    expect(() => controller.setMode('light')).not.toThrow();
    expect(readCookieValue(document.cookie, KEY)).toBe('light');
    expect(theme()).toBe('light');
    expect(() => controller.stop()).not.toThrow();
    expect(() => controller.destroy()).not.toThrow();
  });

  it('follows the system after a storage event to system, and stops after one to light', () => {
    const { change, changeListeners } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    expect(changeListeners.size).toBe(0);
    localStorage.setItem(KEY, 'system');
    storageEvent(KEY, 'system');
    expect(controller.getMode()).toBe('system');
    expect(changeListeners.size).toBe(1);
    change(false);
    expect(controller.getResolved()).toBe('light');
    expect(theme()).toBe('light');
    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    expect(changeListeners.size).toBe(0);
    change(true);
    expect(theme()).toBe('light');
  });
});

describe('outside changes', () => {
  it('reflects an outside light without changing the mode or storage, and notifies once', async () => {
    localStorage.setItem(KEY, 'dark');
    const controller = createThemeController();
    controller.start();
    const listener = listen(controller);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    await flushObservers();
    expect(controller.getResolved()).toBe('light');
    expect(controller.getMode()).toBe('dark');
    expect(controller.getSnapshot()).toEqual({ mode: 'dark', resolved: 'light' });
    expect(localStorage.getItem(KEY)).toBe('dark');
    expect(setItem).not.toHaveBeenCalled();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(theme()).toBe('light');
  });

  it.each([
    ['a removed attribute', null],
    ['an unknown value', 'blue'],
  ])('counts %s as dark', async (_label, value) => {
    localStorage.setItem(KEY, 'light');
    const controller = createThemeController();
    controller.start();
    if (value === null) html.removeAttribute(THEME_ATTRIBUTE);
    else html.setAttribute(THEME_ATTRIBUTE, value);
    await flushObservers();
    expect(controller.getResolved()).toBe('dark');
    expect(controller.getMode()).toBe('light');
    expect(theme()).toBe(value);
  });

  it('reflects an outside light in system mode until a system change resolves the mode again', async () => {
    localStorage.setItem(KEY, 'system');
    const { change } = mockMatchMedia(true);
    const controller = createThemeController();
    controller.start();
    expect(theme()).toBe('dark');
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    await flushObservers();
    expect(controller.getResolved()).toBe('light');
    change(true);
    expect(controller.getResolved()).toBe('dark');
    expect(theme()).toBe('dark');
  });

  it('leaves the theme of an element inside the page alone', () => {
    const island = document.createElement('div');
    island.setAttribute(THEME_ATTRIBUTE, 'light');
    document.body.append(island);
    try {
      const { change } = mockMatchMedia(true);
      const controller = createThemeController();
      controller.start();
      controller.setMode('dark');
      localStorage.setItem(KEY, 'system');
      storageEvent(KEY, 'system');
      change(false);
      expect(theme()).toBe('light');
      change(true);
      expect(theme()).toBe('dark');
      expect(island.getAttribute(THEME_ATTRIBUTE)).toBe('light');
    } finally {
      island.remove();
    }
  });
});

describe('one per document', () => {
  it('returns the first controller from a second createThemeController', () => {
    expect(getThemeController()).toBeUndefined();
    const first = createThemeController();
    expect(createThemeController()).toBe(first);
    expect(getThemeController()).toBe(first);
  });

  it('warns once and keeps the first options when the options differ', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const first = createThemeController();
    const second = createThemeController({ defaultMode: 'light' });
    expect(second).toBe(first);
    expect(first.options.defaultMode).toBe('dark');
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]?.[0]);
    expect(message).toContain('"defaultMode":"light"');
    expect(message).toContain('"defaultMode":"dark"');
  });

  it('does not warn when the options are equal once defaults are filled in', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const first = createThemeController();
    expect(createThemeController({ storage: 'local', storageKey: KEY, defaultMode: 'dark' })).toBe(
      first,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn about other options in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createThemeController();
    createThemeController({ defaultMode: 'light' });
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps the controller in the document-wide slot, where another copy of the code finds it', () => {
    const controller = createThemeController();
    expect(hubSlot()).toMatchObject({ controller });
    getThemeController()?.destroy();
    const fromAnotherCopy = createThemeController();
    const slot = hubSlot() as { controller: unknown };
    expect(slot.controller).toBe(fromAnotherCopy);
    const planted = { ...fromAnotherCopy };
    slot.controller = planted;
    expect(getThemeController()).toBe(planted);
    expect(createThemeController()).toBe(planted);
    slot.controller = fromAnotherCopy;
  });

  it('after destroy() unregisters, listens no more, and lets a new controller be made', async () => {
    const { change, changeListeners } = mockMatchMedia(true);
    const storageListeners = trackStorageListeners();
    const observers = trackObservers();
    localStorage.setItem(KEY, 'system');
    const first = createThemeController();
    first.start();
    expect(changeListeners.size).toBe(1);
    first.destroy();
    expect(getThemeController()).toBeUndefined();
    expect(changeListeners.size).toBe(0);
    expect(storageListeners.size).toBe(0);
    expect(observers.size).toBe(0);
    expect(hubSlot()).toBeUndefined();

    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    change(false);
    html.setAttribute(THEME_ATTRIBUTE, 'light');
    await flushObservers();
    expect(first.getMode()).toBe('system');
    expect(first.getResolved()).toBe('dark');

    const second = createThemeController();
    expect(second).not.toBe(first);
    expect(getThemeController()).toBe(second);
  });

  it('warns once on start() when the script recorded other options', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL] = {
      storage: 'cookie',
      storageKey: KEY,
      defaultMode: 'dark',
    };
    const controller = createThemeController();
    controller.start();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('"storage":"cookie"');
    controller.stop();
    controller.start();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('does not warn on start() when the script recorded equal options', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL] = {
      storage: 'local',
      storageKey: KEY,
      defaultMode: 'dark',
    };
    createThemeController().start();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn on start() when there is no script', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    createThemeController().start();
    expect(warn).not.toHaveBeenCalled();
  });

  it('does not warn about the script in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL] = {
      storage: 'cookie',
      storageKey: KEY,
      defaultMode: 'dark',
    };
    createThemeController().start();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('the store the React hook reads', () => {
  it('holds the empty snapshot with no controller, and the controller snapshot with one', () => {
    expect(getThemeStoreSnapshot()).toBe(getServerThemeSnapshot());
    const controller = createThemeController();
    controller.setMode('light');
    expect(getThemeStoreSnapshot()).toBe(controller.getSnapshot());
    expect(getThemeStoreSnapshot()).toEqual({ mode: 'light', resolved: 'light' });
  });

  it('notifies a subscriber that came before the controller of its registration and changes', () => {
    const listener = vi.fn();
    unsubscribers.push(subscribeThemeStore(listener));
    const controller = createThemeController();
    expect(listener).toHaveBeenCalledTimes(1);
    controller.setMode('light');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('notifies on destroy(), after which the store holds the empty snapshot and keeps its slot', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeThemeStore(listener);
    const controller = createThemeController();
    controller.setMode('light');
    listener.mockClear();
    controller.destroy();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getThemeStoreSnapshot()).toEqual({ mode: undefined, resolved: undefined });
    expect(hubSlot()).toBeDefined();
    unsubscribe();
    createThemeController().setMode('dark');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('tells every subscriber of start() when the first throws, and its error reaches the caller', () => {
    const failure = new Error('first subscriber failed');
    const controller = createThemeController();
    const first = vi.fn(() => {
      throw failure;
    });
    const second = vi.fn();
    const unsubscribeFirst = controller.subscribe(first);
    unsubscribers.push(unsubscribeFirst, subscribeThemeStore(second));
    expect(() => controller.start()).toThrow(failure);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(getThemeStoreSnapshot()).toEqual({ mode: 'dark', resolved: 'dark' });
    expect(theme()).toBe('dark');

    // Like any failed start(), it is left stopped and starts again, telling no one twice.
    expect(() => controller.start()).not.toThrow();
    expect(second).toHaveBeenCalledTimes(1);
    unsubscribeFirst();
    localStorage.setItem(KEY, 'light');
    storageEvent(KEY, 'light');
    expect(theme()).toBe('light');
    expect(second).toHaveBeenCalledTimes(2);
  });

  it('tells every subscriber of setMode when two throw, and the first error reaches the caller', () => {
    const firstFailure = new Error('first');
    const controller = createThemeController();
    const first = vi.fn(() => {
      throw firstFailure;
    });
    const second = vi.fn(() => {
      throw new Error('second');
    });
    const third = vi.fn();
    unsubscribers.push(
      controller.subscribe(first),
      controller.subscribe(second),
      controller.subscribe(third),
    );
    expect(() => controller.setMode('light')).toThrow(firstFailure);
    expect([first, second, third].map((listener) => listener.mock.calls.length)).toEqual([1, 1, 1]);
    expect(controller.getSnapshot()).toEqual({ mode: 'light', resolved: 'light' });
    expect(localStorage.getItem(KEY)).toBe('light');
    expect(theme()).toBe('light');
  });

  it('rethrows what a subscriber threw even when it is undefined', () => {
    const controller = createThemeController();
    const later = vi.fn();
    unsubscribers.push(
      controller.subscribe(() => {
        throw undefined;
      }),
      controller.subscribe(later),
    );
    let threw = false;
    try {
      controller.setMode('light');
    } catch (error) {
      threw = true;
      expect(error).toBeUndefined();
    }
    expect(threw).toBe(true);
    expect(later).toHaveBeenCalledTimes(1);
  });

  it('does nothing on a second destroy()', () => {
    const listener = vi.fn();
    unsubscribers.push(subscribeThemeStore(listener));
    const controller = createThemeController();
    controller.destroy();
    const replacement = createThemeController();
    listener.mockClear();
    controller.destroy();
    expect(getThemeController()).toBe(replacement);
    expect(listener).not.toHaveBeenCalled();
  });
});
