/**
 * The theme controller: it applies at run time the rules `themeScript` applies before the
 * first paint, then follows storage, other tabs, the system theme and outside changes of
 * `data-theme`. No React and no browser global at module scope, so Node can import it.
 */
import {
  PREFERS_DARK_QUERY,
  SCRIPT_OPTIONS_GLOBAL,
  THEME_ATTRIBUTE,
  THEME_COOKIE_ATTRIBUTES,
  isDevelopment,
  parseThemeMode,
  readCookieValue,
  resolveTheme,
  resolveThemeOptions,
  themeOptionsEqual,
} from './rules';
import type {
  Theme,
  ThemeController,
  ThemeControllerOptions,
  ThemeMode,
  ThemeSnapshot,
} from './types';

type ResolvedOptions = Readonly<Required<ThemeControllerOptions>>;

/** What one document shares between every copy of this code (ESM, CJS, root and subpath). */
interface ThemeHub {
  controller: ThemeController | undefined;
  subscribers: Set<() => void>;
}

/**
 * The slot on `globalThis` that holds the hub. The ESM and CJS builds each carry their own
 * copy of this file, so no state may live in a module variable: every copy finds the hub here.
 */
const HUB_KEY = Symbol.for('@ship-it-ui/theme-controller');

/** The snapshot on the server, and before a controller has started or a mode was set. */
const EMPTY_SNAPSHOT: ThemeSnapshot = Object.freeze({ mode: undefined, resolved: undefined });

function unsubscribeNothing(): void {}

function inBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function hubSlot(): Record<symbol, ThemeHub | undefined> {
  return globalThis as unknown as Record<symbol, ThemeHub | undefined>;
}

function findHub(): ThemeHub | undefined {
  return hubSlot()[HUB_KEY];
}

/** The document's hub, made on first use. Call only in a browser. */
function ensureHub(): ThemeHub {
  const slot = hubSlot();
  let hub = slot[HUB_KEY];
  if (!hub) {
    hub = { controller: undefined, subscribers: new Set() };
    slot[HUB_KEY] = hub;
  }
  return hub;
}

function addSubscriber(listener: () => void): () => void {
  if (!inBrowser()) return unsubscribeNothing;
  const hub = ensureHub();
  hub.subscribers.add(listener);
  return () => {
    hub.subscribers.delete(listener);
  };
}

/**
 * Calls every subscriber, even after one throws, then rethrows the first error, so one
 * subscriber's failure keeps no other from hearing of the change.
 */
function notify(): void {
  const hub = findHub();
  if (!hub) return;
  // A flag, not `firstError !== undefined`: a subscriber may throw `undefined`.
  let failed = false;
  let firstError: unknown;
  for (const listener of [...hub.subscribers]) {
    try {
      listener();
    } catch (error) {
      if (!failed) {
        failed = true;
        firstError = error;
      }
    }
  }
  if (failed) throw firstError;
}

/** The stored mode, or the default when nothing valid is stored or storage cannot be read. */
function readStoredMode(options: ResolvedOptions): ThemeMode {
  let value: string | null | undefined;
  try {
    value =
      options.storage === 'cookie'
        ? readCookieValue(document.cookie, options.storageKey)
        : window.localStorage.getItem(options.storageKey);
  } catch {
    // A sandboxed frame or blocked storage: the getters themselves can throw.
    value = null;
  }
  return parseThemeMode(value) ?? options.defaultMode;
}

function writeStoredMode(options: ResolvedOptions, mode: ThemeMode): void {
  try {
    if (options.storage === 'cookie') {
      document.cookie = `${options.storageKey}=${mode}; ${THEME_COOKIE_ATTRIBUTES}`;
    } else {
      window.localStorage.setItem(options.storageKey, mode);
    }
  } catch {
    // Storage is full or blocked: the mode still applies to this page.
  }
}

/**
 * The system theme query's list, and whether the system prefers dark, as the pre-paint
 * script finds them: without `matchMedia`, or when it throws, there is no list and no answer
 * (system then shows dark); a `matches` that is not a boolean counts as `false`.
 */
function querySystemTheme(): {
  list: MediaQueryList | undefined;
  prefersDark: boolean | undefined;
} {
  if (typeof window.matchMedia !== 'function') return { list: undefined, prefersDark: undefined };
  try {
    const list = window.matchMedia(PREFERS_DARK_QUERY);
    return { list, prefersDark: Boolean(list.matches) };
  } catch {
    return { list: undefined, prefersDark: undefined };
  }
}

type MediaChangeListener = (event: MediaQueryListEvent) => void;

/**
 * Attaches `listener` to the list's changes with `addEventListener`, or with the older
 * `addListener` where that is all there is (Safari before 14). Returns the function that
 * detaches it with the matching method, or `undefined` when the list offers neither and
 * nothing was attached.
 */
function listenToMediaChanges(
  list: MediaQueryList,
  listener: MediaChangeListener,
): (() => void) | undefined {
  if (typeof list.addEventListener === 'function') {
    list.addEventListener('change', listener);
    return () => list.removeEventListener('change', listener);
  }
  if (typeof list.addListener === 'function') {
    list.addListener(listener);
    return () => list.removeListener(listener);
  }
  return undefined;
}

/**
 * A channel to this origin's other tabs, for cookie storage, which has no `storage` event.
 * `undefined` where the browser has no `BroadcastChannel`.
 */
function openChannel(options: ResolvedOptions): BroadcastChannel | undefined {
  if (typeof BroadcastChannel !== 'function') return undefined;
  return new BroadcastChannel(`ship-it-theme:${options.storageKey}`);
}

/** A short description of a rejected mode, for a warning. */
function describeMode(value: unknown): string {
  return typeof value === 'string' ? JSON.stringify(value) : `a value of type ${typeof value}`;
}

function buildController(options: ResolvedOptions): ThemeController {
  let snapshot = EMPTY_SNAPSHOT;
  let started = false;
  let warnedAboutScript = false;
  let observer: MutationObserver | undefined;
  let storageListening = false;
  /** Open while started with cookie storage, where the browser has `BroadcastChannel`. */
  let channel: BroadcastChannel | undefined;
  /** Detaches the system theme listener; set only once one is attached. */
  let detachMedia: (() => void) | undefined;

  /** Replaces the snapshot when the mode or the resolved theme changed, and notifies. */
  function setSnapshot(mode: ThemeMode, resolved: Theme): void {
    if (snapshot.mode === mode && snapshot.resolved === resolved) return;
    snapshot = Object.freeze({ mode, resolved });
    notify();
  }

  /** Writes the theme on `<html>` only when it differs, so an observer sees no needless record. */
  function writeAttribute(resolved: Theme): void {
    const root = document.documentElement;
    if (root.getAttribute(THEME_ATTRIBUTE) !== resolved) {
      root.setAttribute(THEME_ATTRIBUTE, resolved);
    }
  }

  /** Follows the system theme while the mode is system and the controller is started. */
  function onMediaChange(event: MediaQueryListEvent): void {
    if (snapshot.mode !== 'system') return;
    const resolved = resolveTheme('system', Boolean(event.matches));
    writeAttribute(resolved);
    setSnapshot('system', resolved);
  }

  function attachMediaListener(list: MediaQueryList): void {
    if (detachMedia) return;
    detachMedia = listenToMediaChanges(list, onMediaChange);
  }

  function detachMediaListener(): void {
    const detach = detachMedia;
    detachMedia = undefined;
    detach?.();
  }

  /**
   * The one step behind `start()`, `setMode` and other tabs: store the mode when asked,
   * resolve it, write `<html>`, follow the system only while started in system mode, and
   * replace the snapshot. `matchMedia` is called only for system, and only if it exists.
   */
  function applyMode(mode: ThemeMode, { write }: { write: boolean }): void {
    if (write) {
      writeStoredMode(options, mode);
      // Before the snapshot, so a subscriber that throws cannot keep other tabs from hearing.
      channel?.postMessage(mode);
    }
    const { list, prefersDark } =
      mode === 'system' ? querySystemTheme() : { list: undefined, prefersDark: undefined };
    const resolved = resolveTheme(mode, prefersDark);
    writeAttribute(resolved);
    if (started && list) attachMediaListener(list);
    else detachMediaListener();
    setSnapshot(mode, resolved);
  }

  /** An outside change of `data-theme`: reflected, never stored. Absent or unknown counts as dark. */
  function onAttributeChange(): void {
    const mode = snapshot.mode;
    if (mode === undefined) return;
    const value = document.documentElement.getAttribute(THEME_ATTRIBUTE);
    setSnapshot(mode, value === 'light' ? 'light' : 'dark');
  }

  /** Another tab changed localStorage; `null` is `localStorage.clear()`. */
  function onStorage(event: StorageEvent): void {
    if (event.key !== null && event.key !== options.storageKey) return;
    applyMode(readStoredMode(options), { write: false });
  }

  /**
   * Another tab stored a mode in the cookie. The message's data is not trusted: the cookie is
   * read again, and applied without writing, as for a `storage` event.
   */
  function onChannelMessage(): void {
    applyMode(readStoredMode(options), { write: false });
  }

  function closeChannel(): void {
    const open = channel;
    channel = undefined;
    if (!open) return;
    open.removeEventListener('message', onChannelMessage);
    open.close();
  }

  function warnIfScriptOptionsDiffer(): void {
    if (warnedAboutScript || !isDevelopment()) return;
    const recorded = (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
    if (recorded == null || themeOptionsEqual(recorded as ResolvedOptions, options)) return;
    warnedAboutScript = true;
    console.warn(
      `[ThemeController] The theme script was built with ${JSON.stringify(recorded)} and the theme controller with ${JSON.stringify(options)}: they were probably given different options. Pass the same options to both.`,
    );
  }

  const controller: ThemeController = {
    options,
    start() {
      if (!inBrowser() || started) return;
      warnIfScriptOptionsDiffer();
      // `applyMode` attaches the system listener only while started, so set it first and
      // undo everything if a step throws: a half-started controller could not start again.
      started = true;
      try {
        applyMode(readStoredMode(options), { write: false });
        observer = new MutationObserver(onAttributeChange);
        observer.observe(document.documentElement, {
          attributes: true,
          attributeFilter: [THEME_ATTRIBUTE],
        });
        if (options.storage === 'local') {
          window.addEventListener('storage', onStorage);
          storageListening = true;
        } else {
          channel = openChannel(options);
          channel?.addEventListener('message', onChannelMessage);
        }
      } catch (error) {
        // Undo, but keep the first error: one from the undo would hide what went wrong.
        try {
          controller.stop();
        } catch {
          // `stop()` has already marked the controller stopped, so it can start again.
        }
        throw error;
      }
    },
    stop() {
      // First, so a step below that throws still leaves a controller that can start again.
      started = false;
      observer?.disconnect();
      observer = undefined;
      if (storageListening) {
        window.removeEventListener('storage', onStorage);
        storageListening = false;
      }
      closeChannel();
      detachMediaListener();
    },
    getMode: () => snapshot.mode,
    getResolved: () => snapshot.resolved,
    getSnapshot: () => snapshot,
    setMode(mode) {
      if (!inBrowser()) return;
      const parsed = parseThemeMode(mode);
      if (parsed === undefined) {
        if (isDevelopment()) {
          console.warn(
            `[ThemeController] setMode ignored ${describeMode(mode)}: expected 'light', 'dark' or 'system'.`,
          );
        }
        return;
      }
      applyMode(parsed, { write: true });
    },
    subscribe: addSubscriber,
    /** For test suites: `afterEach(() => getThemeController()?.destroy())`. */
    destroy() {
      controller.stop();
      if (!inBrowser()) return;
      const hub = findHub();
      if (!hub || hub.controller !== controller) return;
      hub.controller = undefined;
      notify();
      if (hub.subscribers.size === 0 && findHub() === hub) delete hubSlot()[HUB_KEY];
    },
  };
  return controller;
}

/**
 * The document's theme controller, made on the first call. Later calls return the same
 * controller; in development they warn when their options differ, and the first options are
 * kept. Throws a `TypeError` naming the option when one is not valid. Without a browser it
 * returns a controller that does nothing and is not registered. Creating does nothing else:
 * call `start()` to apply the stored mode and start listening.
 */
export function createThemeController(options?: ThemeControllerOptions): ThemeController {
  const resolved = resolveThemeOptions(options);
  if (!inBrowser()) return buildController(resolved);
  const hub = ensureHub();
  const existing = hub.controller;
  if (existing) {
    if (!themeOptionsEqual(existing.options, resolved) && isDevelopment()) {
      console.warn(
        `[createThemeController] A theme controller with ${JSON.stringify(existing.options)} already runs on this page; the call with ${JSON.stringify(resolved)} returns it. The first controller and its options are kept.`,
      );
    }
    return existing;
  }
  const controller = buildController(resolved);
  hub.controller = controller;
  notify();
  return controller;
}

/** The document's theme controller, or `undefined` before one is made and without a browser. */
export function getThemeController(): ThemeController | undefined {
  return inBrowser() ? findHub()?.controller : undefined;
}

/**
 * Internal, for the React hook. Subscribes to the document's theme store, even before a
 * controller exists. Returns a function that unsubscribes.
 */
export function subscribeThemeStore(listener: () => void): () => void {
  return addSubscriber(listener);
}

/** Internal, for the React hook. The controller's snapshot, or the empty one. */
export function getThemeStoreSnapshot(): ThemeSnapshot {
  return (inBrowser() ? findHub()?.controller?.getSnapshot() : undefined) ?? EMPTY_SNAPSHOT;
}

/** Internal, for the React hook. Always the empty snapshot: the server cannot know the theme. */
export function getServerThemeSnapshot(): ThemeSnapshot {
  return EMPTY_SNAPSHOT;
}
