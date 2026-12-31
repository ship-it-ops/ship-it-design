'use client';

import { Fragment, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { StatusRegion } from '../../components/StatusRegion';
import { type HeadingLevel } from '../../utils/Heading';
import { EmptyState } from '../EmptyState';
import { ErrorState } from '../ErrorState';
import { LoadingState } from '../LoadingState';

/**
 * DataState — shows a region's error state, its loading state, its empty state
 * or its content, in that order of precedence, so a page does not write that
 * chain of conditions around every fetch.
 *
 * It renders no element of its own, so it takes no ref and no `className`: a
 * wrapper would become the single item of a flex or grid parent. What it
 * renders is a visually hidden status region followed by the state it chose.
 * The status region announces loading and empty. It is in the page, empty, when
 * the component mounts, because a status region that is inserted already
 * holding its text is often not read; it takes its text a tenth of a second
 * later, and after that follows the state at once. It clears its text about
 * 1.5 seconds after the text appears, so a user reading line by line does not
 * meet it beside the visible label. The error state announces itself, and
 * content needs no announcement.
 *
 * Pass `error` only while there is nothing to show. For a refresh that fails
 * while data is on screen, keep the content and show an `Alert` above it. The
 * error state takes the place of the content, so a table or list shown through
 * `DataState` is unmounted while the error shows and comes back new: its own
 * sort order and selection start again. To keep them across an error, control
 * them (`sort` and `selected` on `DataTable`).
 *
 * While a retry runs, keep passing the same `error` together with `retrying`.
 * The error takes precedence over `loading`, so the error state, and the retry
 * button the user has focus on, stay in place until the retry settles. Clearing
 * `error` to show the loading state removes the focused button, and focus is on
 * the page until the content arrives; a data library that clears its error when
 * it refetches needs the caller to hold on to the last one. When the error state
 * goes while it has focus, focus does not stay on the page: once the content
 * shows, it moves to `focusAfterRetry`, or else to the content's first link,
 * button, form field or element with a `tabindex` that takes focus (of a radio
 * group or a tab list, the checked or selected item); when none does, focus stays where it is and `loadedLabel` is
 * announced. An empty state shown instead takes focus on its first control, if
 * it has one. Focus moved to another control in the meantime is left where it
 * is. A click on empty page space while the loading state shows is treated like
 * focus that fell to the page. A retry that fails again is announced again when
 * `error` takes a new value.
 *
 * A custom `loadingState` that is itself a status region (a `LoadingState`, a
 * `SkeletonGroup`, a `Spinner`) is announced twice, so pass one that is not: a
 * `LoadingState` with `announce={false}`. `emptyLabel` is announced even when a
 * custom `emptyState` is given, so keep the two in step.
 *
 * The function forms of `children` and `errorState` can only be passed from a
 * client component, because a function cannot cross from a server component.
 * From a server component, pass elements.
 *
 * Put it around a list or a table, never directly inside a `ul`, `ol`, `dl`,
 * `table`, `tbody` or `tr`: it adds a status `span`, and its states are `div`s,
 * which are not valid children of those elements. From the moment an error
 * shows until focus has moved on after it, it also adds an empty, `hidden`
 * `span` after the state, which marks where its output ends; so the error state
 * is not the `:last-child` of its parent while it shows.
 */

export interface DataStateProps {
  /** There is no data to show yet. */
  loading?: boolean;
  /**
   * The failure. Any value other than `null`, `undefined` and `false` counts as
   * an error, and the error takes precedence over `loading` and `empty`.
   *
   * A failure is announced again when `error` takes a new value, so pass a new
   * value for each failure, and keep the same value for as long as a failure
   * stands, through its retry too (memoise an error derived during render).
   */
  error?: unknown;
  /** The data arrived and there is none. */
  empty?: boolean;
  /** Called by the default error state's retry button, which is shown only when this is given. */
  onRetry?: () => void;
  /**
   * Whether a retry is under way. It drives only the default error state's
   * Retry button, which shows a spinner and ignores a click meanwhile; a custom
   * `errorState` shows its own. Keep passing the same `error` while it is true.
   */
  retrying?: boolean;
  /**
   * The element to focus when the error state goes while it has focus and the
   * content shows, such as the region's heading (give it `tabIndex={-1}`).
   * Without it, or while it holds no element in the page or one that does not
   * take focus, focus moves to the content's first link, button, form field or
   * element with a `tabindex` that takes focus; when none does, `loadedLabel` is
   * announced.
   */
  focusAfterRetry?: RefObject<HTMLElement | null>;
  /**
   * Announced when the error state goes while it has focus and the content that
   * replaces it has nothing to focus, so the user hears that the retry worked.
   * Defaults to the `loaded` word of the nearest `LabelsProvider`, else
   * `'Loaded.'`.
   */
  loadedLabel?: string;
  /**
   * What is loading, in words: the default loading state's label and the text
   * announced while the loading state shows. Defaults to the `loading` word of
   * the nearest `LabelsProvider`, else `'Reading your world.'`.
   */
  loadingLabel?: string;
  /**
   * The default empty state's title and the text announced while the empty
   * state shows, also when `emptyState` replaces the default. Defaults to the
   * `empty` word of the nearest `LabelsProvider`, else `'Nothing to show'`.
   */
  emptyLabel?: string;
  /**
   * Title of the default error state; a custom `errorState` ignores it. Defaults
   * to the `errorTitle` word of the nearest `LabelsProvider`, else
   * `'We lost the thread.'`. `null` shows no title.
   */
  errorTitle?: ReactNode;
  /**
   * Description of the default error state: what happened and what the user can
   * do. Write it for the reader: do not show a raw exception message, such as
   * `error.message`. A custom `errorState` ignores it.
   */
  errorDescription?: ReactNode;
  /**
   * An error or request id a user can quote to support, shown and announced
   * with the default error state. Not the place for a raw exception message. A
   * custom `errorState` ignores it.
   */
  errorReference?: ReactNode;
  /**
   * Heading level of the default error state's title. Default `'h3'`. A custom
   * `errorState` ignores it.
   */
  errorTitleAs?: HeadingLevel;
  /**
   * Shown in place of the default loading state. Pass one that is not itself a
   * status region, or the loading state is announced twice: give a
   * `LoadingState` `announce={false}`. `null` shows nothing while loading, and
   * `loadingLabel` is still announced.
   */
  loadingState?: ReactNode;
  /**
   * Shown in place of the default error state. A function is called with the
   * error; it can only be passed from a client component. `null` shows nothing
   * for the error, and nothing is announced, since the default error state is
   * what announces it. It is mounted anew when `error` takes a new value, and
   * if it had focus, its first control takes it.
   */
  errorState?: ReactNode | ((error: unknown) => ReactNode);
  /**
   * Shown in place of the default empty state. `emptyLabel` is still what is
   * announced, so keep the two in step. `null` shows nothing while empty, and
   * `emptyLabel` is still announced.
   */
  emptyState?: ReactNode;
  /**
   * The content, shown when there is no error, no loading and no empty state. A
   * function is called only then, so `{() => rows.map(...)}` is not evaluated
   * while `rows` is undefined; it can only be passed from a client component.
   */
  children?: ReactNode | (() => ReactNode);
}

/** The state DataState shows. */
type Shown = 'error' | 'loading' | 'empty' | 'content';

/**
 * How long the status region keeps a message, so a user reading line by line
 * does not meet it beside the state's own visible label.
 */
const CLEAR_STATUS_AFTER_MS = 1500;

/**
 * What can take focus, before the visibility checks: no control disabled by its
 * own attribute or by a disabled `fieldset`. Elements with tabindex -1 are kept:
 * a roving group gives it to every item but its tab stop, and the package's
 * Radix groups (`Tabs`, `RadioGroup`, `SegmentedControl`) give it to every item,
 * and to the group itself, in the render that mounts them, which is the one
 * DataState decides in. `focusFirstControl` sorts them out.
 */
const CANDIDATES =
  'a[href], button:not(:disabled), input:not(:disabled):not([type=hidden]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not(:disabled)';

/** A group that keeps one of its items in the Tab order and moves between them with arrow keys. */
const ROVING_GROUP =
  '[role=radiogroup], [role=tablist], [role=toolbar], [role=menubar], [role=listbox], [role=grid], [role=tree]';

/** Sorts nodes into document order. */
const byDocumentOrder = (a: Node, b: Node) =>
  a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

const isFailure = (error: unknown) => error !== undefined && error !== null && error !== false;

/** Focus is on no element: it fell to the page when the element that had it was removed. */
function focusIsOnPage() {
  const active = document.activeElement;
  return active === null || active === document.body;
}

/** Whether `target` lies after `start` and before `end` in the document. */
function isBetween(target: EventTarget | null, start: Node | null, end: Node | null) {
  if (!(target instanceof Node) || !start || !end) return false;
  return (
    (start.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 &&
    (end.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_PRECEDING) !== 0
  );
}

/**
 * Whether a candidate is drawn: not inside an element that is `hidden` or
 * `inert`, not `display: none` itself or through an ancestor below `stop`, and
 * not `visibility: hidden`, which is inherited. It reads styles, not layout
 * boxes, which a server render or a test environment does not have.
 */
function isShown(element: Element, stop: Node | null) {
  if (element.closest('[hidden], [inert]')) return false;
  const visibility = getComputedStyle(element).visibility;
  if (visibility === 'hidden' || visibility === 'collapse') return false;
  for (let node: Element | null = element; node && node !== stop; node = node.parentElement) {
    if (getComputedStyle(node).display === 'none') return false;
  }
  return true;
}

/**
 * The item of a roving group that takes focus when the group does: its tab
 * stop, else its checked or selected item, else its first.
 */
function preferredItem(items: ReadonlyArray<HTMLElement>): HTMLElement | undefined {
  const has = (name: string, values: ReadonlyArray<string>) =>
    items.find((item) => values.includes(item.getAttribute(name) ?? ''));
  return (
    has('tabindex', ['0']) ??
    has('aria-checked', ['true']) ??
    has('aria-selected', ['true']) ??
    has('data-state', ['active', 'on', 'checked']) ??
    items[0]
  );
}

/**
 * Focuses `element` and says whether it took focus: focus is on it, or inside
 * it (a group that hands focus to one of its items). An element can refuse
 * focus, such as a heading without `tabIndex` or a control a closed `details`
 * hides.
 */
function takesFocus(element: HTMLElement | null | undefined) {
  if (!element?.isConnected) return false;
  element.focus();
  const active = document.activeElement;
  return active !== null && element.contains(active);
}

/**
 * Focuses the first control that takes focus among the siblings after `start`
 * and before `end`, that is in what DataState renders between its status
 * region and its end marker, trying them in document order; says whether one
 * did. An element out of the Tab order (a negative tabindex) that is an item of
 * a roving group in that output is tried as its group's preferred item, and
 * the group's other items are not tried; any other element out of the Tab
 * order is not tried.
 */
function focusFirstControl(start: Element | null, end: Element | null): boolean {
  if (!start || !end) return false;
  const parent = start.parentNode;
  const shown = (element: HTMLElement) => isShown(element, parent);
  const resolved = new Set<Element>();
  for (let node = start.nextElementSibling; node && node !== end; node = node.nextElementSibling) {
    const root = node;
    // Sorted: jsdom's `querySelectorAll` on an element can return a list of
    // selectors one selector at a time rather than in document order.
    const found = Array.from(root.querySelectorAll(CANDIDATES));
    if (root.matches(CANDIDATES)) found.push(root);
    const candidates = found
      .sort(byDocumentOrder)
      .filter((element): element is HTMLElement => element instanceof HTMLElement);
    const groupOf = (element: Element) => {
      const group = element.parentElement?.closest(ROVING_GROUP);
      return group && root.contains(group) ? group : null;
    };
    // Styles are read for the candidates reached and, once a roving group is
    // reached, for every item of that group, so a long list whose first control
    // takes focus costs little and a large group costs one pass over its items.
    for (const candidate of candidates) {
      const group = groupOf(candidate);
      // A roving group is tried once, through its preferred item.
      if (group && resolved.has(group)) continue;
      if (candidate.tabIndex >= 0) {
        if (shown(candidate) && takesFocus(candidate)) return true;
      } else if (group && shown(candidate)) {
        resolved.add(group);
        const items = candidates.filter((element) => groupOf(element) === group && shown(element));
        if (takesFocus(preferredItem(items))) return true;
      }
    }
  }
  return false;
}

interface RetryFocusProps {
  shown: Shown;
  /** Changes when a failure follows another, which remounts a custom error state. */
  failureKey: number;
  statusRef: RefObject<HTMLSpanElement | null>;
  focusAfterRetry: RefObject<HTMLElement | null> | undefined;
  loadedLabel: string;
  /** Sets the text DataState's status region holds while the content shows. */
  onLoaded: (notice: string) => void;
}

/**
 * Keeps keyboard focus from falling to the page when the error state it is on
 * goes. While an error shows, it renders an end marker after the state and
 * records whether focus is between the status region and that marker. When
 * the error goes with focus there and focus has fallen to the page, a move is
 * waiting; it is made at the first render that shows the content or the empty
 * state, or dropped if the error shows again first. Once nothing waits, it
 * removes the marker with its own state, so DataState does not render again for
 * it.
 */
function RetryFocus({
  shown,
  failureKey,
  statusRef,
  focusAfterRetry,
  loadedLabel,
  onLoaded,
}: RetryFocusProps) {
  const failed = shown === 'error';
  const endRef = useRef<HTMLSpanElement>(null);
  // Whether focus is between the status region and the end marker while the
  // error shows. Only the effects below read and write it.
  const insideRef = useRef(false);
  // Whether the error went while it had focus and focus has not moved since.
  const waitingRef = useRef(false);
  // What the last run of the deciding effect saw.
  const lastRef = useRef({ shown, failureKey });

  const [marked, setMarked] = useState(failed);
  if (failed && !marked) setMarked(true);

  // A layout effect, so its cleanup removes the listeners in the same commit
  // that removes the error state: the focus a modal's trap then moves to its
  // own container is never recorded.
  useLayoutEffect(() => {
    if (!failed) return;
    const isInside = (target: EventTarget | null) =>
      isBetween(target, statusRef.current, endRef.current);
    insideRef.current = isInside(document.activeElement);
    const onFocusIn = (event: FocusEvent) => {
      insideRef.current = isInside(event.target);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget !== null) return;
      // Focus left for no element. Chrome reports this too when React removes
      // the focused element, before the effect below decides, and while that
      // element is still in the page; a microtask later React has finished its
      // commit, and an element still in the page means the user clicked away.
      const target = event.target;
      queueMicrotask(() => {
        if (target instanceof Node && target.isConnected) insideRef.current = false;
      });
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [failed, statusRef]);

  // A layout effect, not `useEffect`: it runs in the commit that removes the
  // error state, before a modal's focus trap (Radix moves focus that falls to
  // the page to its container in a microtask) and before the user can act.
  useLayoutEffect(() => {
    const last = lastRef.current;
    lastRef.current = { shown, failureKey };
    if (shown === 'error') {
      waitingRef.current = false;
      // A custom error state remounted for a new failure took focus with it.
      if (
        last.shown === 'error' &&
        last.failureKey !== failureKey &&
        insideRef.current &&
        focusIsOnPage()
      ) {
        focusFirstControl(statusRef.current, endRef.current);
      }
      return;
    }
    if (last.shown === 'error') waitingRef.current = insideRef.current && focusIsOnPage();
    if (waitingRef.current && shown === 'loading') return;
    if (waitingRef.current) {
      waitingRef.current = false;
      const status = statusRef.current;
      // Focus is still on the page, or on a modal's container that took it
      // while the content loaded; anywhere else, the user has moved on.
      if (focusIsOnPage() || (status && document.activeElement?.contains(status))) {
        // An element can refuse focus, so check where focus landed:
        // `focusAfterRetry` falls back to the first control that takes focus,
        // and that to the announcement made when none does.
        const target = shown === 'content' ? focusAfterRetry?.current : null;
        const moved = takesFocus(target) || focusFirstControl(statusRef.current, endRef.current);
        if (!moved && shown === 'content') onLoaded(loadedLabel);
      }
    }
    // Nothing waits, so the end marker goes. Whether a move waits depends on
    // where focus is, so this cannot be decided during render.
    setMarked(false);
  }, [shown, failureKey, statusRef, focusAfterRetry, loadedLabel, onLoaded]);

  return marked ? <span ref={endRef} hidden data-data-state-end="" /> : null;
}

export function DataState({
  loading = false,
  error,
  empty = false,
  onRetry,
  retrying,
  focusAfterRetry,
  loadedLabel,
  loadingLabel,
  emptyLabel,
  errorTitle,
  errorDescription,
  errorReference,
  errorTitleAs,
  loadingState,
  errorState,
  emptyState,
  children,
}: DataStateProps) {
  const labels = useDefaultLabels();
  // Worked out once, so what is announced is what the state shows.
  const loadedText = loadedLabel === undefined ? labels.loaded : loadedLabel;
  const loadingText = loadingLabel === undefined ? labels.loading : loadingLabel;
  const emptyText = emptyLabel === undefined ? labels.empty : emptyLabel;

  const failed = isFailure(error);
  const shown: Shown = failed ? 'error' : loading ? 'loading' : empty ? 'empty' : 'content';
  const statusRef = useRef<HTMLSpanElement>(null);

  // A new `error` while the error state stays is a retry that failed again: a
  // new key announces it again.
  const [prevError, setPrevError] = useState(error);
  const [failureKey, setFailureKey] = useState(0);
  if (!Object.is(error, prevError)) {
    setPrevError(error);
    if (failed && isFailure(prevError)) setFailureKey((key) => key + 1);
  }

  // `loadedLabel`, once focus has had nowhere to go in the content. Any other
  // state clears it, so a later load does not announce it again; those renders
  // do not call a function child.
  const [loadedNotice, setLoadedNotice] = useState('');
  if (shown !== 'content' && loadedNotice !== '') setLoadedNotice('');

  let state: ReactNode;
  let message = '';
  // A slot falls back to its default only when it is left out: `null` is a
  // node that shows nothing.
  if (shown === 'error') {
    if (errorState === undefined) {
      // Only its alert region mounts anew for a new key, so Retry keeps focus.
      state = (
        <ErrorState
          title={errorTitle}
          titleAs={errorTitleAs}
          description={errorDescription}
          reference={errorReference}
          onRetry={onRetry}
          retrying={retrying}
          announceKey={failureKey}
        />
      );
    } else {
      state = (
        <Fragment key={failureKey}>
          {typeof errorState === 'function' ? errorState(error) : errorState}
        </Fragment>
      );
    }
  } else if (shown === 'loading') {
    state =
      loadingState === undefined ? (
        <LoadingState label={loadingText} announce={false} />
      ) : (
        loadingState
      );
    message = loadingText;
  } else if (shown === 'empty') {
    state = emptyState === undefined ? <EmptyState title={emptyText} /> : emptyState;
    message = emptyText;
  } else {
    state = typeof children === 'function' ? children() : children;
    message = loadedNotice;
  }

  // The region holds its own ready flag, so taking its first message does not
  // render DataState again and call a function child a second time. Only
  // `loadedNotice` does: when focus has nowhere to go after a retry, setting it
  // renders DataState once more and calls a function child again, once.
  return (
    <>
      <StatusRegion ref={statusRef} message={message} clearAfter={CLEAR_STATUS_AFTER_MS} />
      {state}
      <RetryFocus
        shown={shown}
        failureKey={failureKey}
        statusRef={statusRef}
        focusAfterRetry={focusAfterRetry}
        loadedLabel={loadedText}
        onLoaded={setLoadedNotice}
      />
    </>
  );
}

DataState.displayName = 'DataState';
