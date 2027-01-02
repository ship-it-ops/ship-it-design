'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { directionOf, type Direction } from '../../utils/direction';

export type { Direction };

/** `undefined` with no provider above, which is how the outermost provider knows itself. */
const DirectionContext = createContext<Direction | undefined>(undefined);

/** The readers of `dir` on `<html>`. One observer serves them all. */
const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;

function notifyListeners() {
  for (const listener of listeners) listener();
}

/** Calls `listener` when `dir` on `<html>` changes. The observer lives while a listener does. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (observer === undefined) {
    observer = new MutationObserver(notifyListeners);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    observer?.disconnect();
    observer = undefined;
  };
}

/** `dir` on `<html>`. Only `rtl` is right-to-left: `auto` and an empty attribute are not. */
function readDocument(): Direction {
  return document.documentElement.getAttribute('dir')?.toLowerCase() === 'rtl' ? 'rtl' : 'ltr';
}

/** A server cannot read the document, so it renders left-to-right. */
function readOnServer(): Direction {
  return 'ltr';
}

export interface DirectionProviderProps {
  /**
   * The reading direction of everything under the provider. It tells the
   * components; it does not turn the page. Set `dir` on `<html>` as well, or
   * on the element around the region.
   */
  dir: Direction;
  /** The app, or the part of it that reads in this direction. */
  children: ReactNode;
}

/**
 * Sets the reading direction of every component under it.
 *
 * An app rendered in the browser alone needs no provider: the components read
 * `dir` on `<html>` and follow it when it changes. A server cannot read it, so
 * a server-rendered right-to-left app wraps itself in the provider as well,
 * which is what makes its first paint right. A region that reads the other way
 * takes a provider of its own, inside an element with that `dir`.
 *
 * In development the outermost provider renders one hidden `<span>` before its
 * children, and warns when the direction drawn there differs from `dir`. A
 * production build renders no element.
 */
export function DirectionProvider({ dir, children }: DirectionProviderProps) {
  const isOutermost = useContext(DirectionContext) === undefined;
  const probeRef = useRef<HTMLSpanElement>(null);
  const warnedRef = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || warnedRef.current) return;
    const probe = probeRef.current;
    // The probe is asked, not the document: an element that carries this `dir`
    // can always be found somewhere, since the Radix parts inside the provider do.
    if (probe === null || directionOf(probe) === dir) return;
    warnedRef.current = true;
    console.warn(
      `[DirectionProvider] dir="${dir}" was given, but the page is drawn the other way here. Set dir on <html>, or on the element around this region, so the layout follows it.`,
    );
  }, [dir]);

  return (
    <DirectionContext.Provider value={dir}>
      {process.env.NODE_ENV !== 'production' && isOutermost ? (
        <span hidden data-direction-probe="" ref={probeRef} />
      ) : null}
      {children}
    </DirectionContext.Provider>
  );
}

/**
 * The reading direction where the component renders: `local` when given, else
 * the nearest {@link DirectionProvider}'s `dir`, else `'rtl'` when `dir` on
 * `<html>` is `rtl`, else `'ltr'`. It follows a later change of that attribute.
 *
 * Without a provider a server render gives `'ltr'`, and so does the first pass
 * of a hydration; the component renders again once it is mounted.
 */
export function useDirection(local?: Direction): Direction {
  const fromProvider = useContext(DirectionContext);
  const fromDocument = useSyncExternalStore(subscribe, readDocument, readOnServer);
  return local ?? fromProvider ?? fromDocument;
}
