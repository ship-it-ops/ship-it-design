export type Theme = 'dark' | 'light';
export type ThemeMode = Theme | 'system';
export type ThemeStorage = 'local' | 'cookie';
export interface ThemeControllerOptions {
  /**
   * Where the chosen mode is kept: 'local' (localStorage, the default) or 'cookie' (also sent
   * to a server). Either way, other open tabs follow a change at once; with 'cookie', where the
   * browser has `BroadcastChannel`.
   */
  storage?: ThemeStorage;
  /**
   * The localStorage key or the cookie name. Default 'ship-it-theme', the cookie name
   * @ship-it-ui/next reads. Letters, digits, '_', '.', ':' and '-', 1 to 100 characters.
   * Not starting with `__Host-`, `__Secure-` or `__Http-`, in any case (the cookie is written
   * from script without `Secure`, and browsers would drop it).
   */
  storageKey?: string;
  /** The mode used when nothing valid is stored. Default 'dark'. */
  defaultMode?: ThemeMode;
}
export interface ThemeSnapshot {
  /** The chosen mode. `undefined` on the server and until the controller has started or a mode was set. */
  readonly mode: ThemeMode | undefined;
  /** The theme on <html>: 'light' or 'dark'. `undefined` when `mode` is. */
  readonly resolved: Theme | undefined;
}
export interface ThemeController {
  /** The options it was created with, defaults filled in. */
  readonly options: Readonly<Required<ThemeControllerOptions>>;
  /** Apply the stored or default mode and start listening. A second call does nothing. Does nothing on the server. */
  start(): void;
  /** Remove the DOM observer and the storage and media listeners, and close the channel to other tabs. Subscribers, the attribute and the snapshot stay. */
  stop(): void;
  getMode(): ThemeMode | undefined;
  getResolved(): Theme | undefined;
  /** The same object until the mode or the resolved theme changes. */
  getSnapshot(): ThemeSnapshot;
  /** Store the mode and apply it. */
  setMode(mode: ThemeMode): void;
  /**
   * Called after each change of the snapshot. Returns a function that unsubscribes. When a
   * listener throws, the others are still called, then the first error is thrown to the code
   * that made the change.
   */
  subscribe(listener: () => void): () => void;
  /** Stop, and remove this controller from the document so a later createThemeController makes a new one. For test suites. */
  destroy(): void;
}
