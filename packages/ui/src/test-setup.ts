/**
 * The browser features that these components need and jsdom does not have, for the tests of an app
 * (`@ship-it-ui/ui/test-setup`) and of this package. Importing it is all it takes, and it imports
 * nothing itself: a test runner loads it before the app's own packages.
 *
 * A feature that is already there is left alone, so an app's own stubs win when they come first.
 * Without a `window` it does nothing: a server has none of these, and a test of one must see that.
 */

function noop() {}

class ResizeObserverStub implements ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

class IntersectionObserverStub implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '';
  readonly scrollMargin = '';
  readonly thresholds: readonly number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

/** A media query that never matches and never changes. */
function matchNothing(query: string): MediaQueryList {
  return {
    matches: false,
    media: query,
    onchange: null,
    addListener: noop,
    removeListener: noop,
    addEventListener: noop,
    removeEventListener: noop,
    dispatchEvent: () => false,
  };
}

function addMissing(owner: object, features: Record<string, unknown>) {
  for (const [name, value] of Object.entries(features)) {
    if (Reflect.get(owner, name) !== undefined) continue;
    Object.defineProperty(owner, name, { value, configurable: true, writable: true });
  }
}

/**
 * jsdom 30.1.0 sends `blur` to `window` when focus moves after a focused element was removed.
 * Radix closes its menus and lists when the window loses focus, so there they close as they open.
 * A real blur of the window has no `relatedTarget`.
 *
 * The blur of every element passes through this listener too, on its way down from the window.
 * Those have a node as their target, and must go on.
 */
function stopFalseWindowBlur(event: FocusEvent) {
  if (event.relatedTarget && event.target && !('nodeType' in event.target)) {
    event.stopImmediatePropagation();
  }
}

if (typeof window !== 'undefined') {
  addMissing(globalThis, {
    ResizeObserver: ResizeObserverStub,
    IntersectionObserver: IntersectionObserverStub,
  });
  addMissing(window, { matchMedia: matchNothing });
  addMissing(Element.prototype, {
    scrollIntoView: noop,
    scrollTo: noop,
    hasPointerCapture: () => false,
    setPointerCapture: noop,
    releasePointerCapture: noop,
  });

  // Every copy of this module adds the same function, and a window keeps only one of those.
  const shared = globalThis as { [key: symbol]: typeof stopFalseWindowBlur | undefined };
  const key = Symbol.for('@ship-it-ui/ui/test-setup');
  shared[key] ??= stopFalseWindowBlur;
  window.addEventListener('blur', shared[key], true);
}

export {};
