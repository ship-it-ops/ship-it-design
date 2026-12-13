'use client';

import { useEffect, useState, type ReactNode } from 'react';

import { VisuallyHidden } from '../../components/VisuallyHidden';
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
 * The status region announces loading and empty; it is in the page from the
 * first render and empty until after mount, because a status region that is
 * inserted already holding its text is often not read. The error state
 * announces itself, and content needs no announcement.
 *
 * Pass `error` only while there is nothing to show. For a refresh that fails
 * while data is on screen, keep the content and show an `Alert` above it.
 *
 * While a retry runs, keep passing the same `error` together with `retrying`.
 * The error takes precedence over `loading`, so the error state, and the retry
 * button the user has focus on, stay in place until the retry settles. Clearing
 * `error` to show the loading state removes the focused button; a data library
 * that clears its error when it refetches needs the caller to hold on to the
 * last one.
 *
 * A custom `loadingState` that is itself a status region (a `SkeletonGroup`, a
 * `Spinner`) is announced twice, so pass one that is not. `emptyLabel` is
 * announced even when a custom `emptyState` is given, so keep the two in step.
 *
 * The function forms of `children` and `errorState` can only be passed from a
 * client component, because a function cannot cross from a server component.
 * From a server component, pass elements.
 *
 * Put it around a list or a table, never directly inside a `ul`, `ol`, `dl`,
 * `table`, `tbody` or `tr`: it adds a status `span`, and its states are `div`s,
 * which are not valid children of those elements.
 */

export interface DataStateProps {
  /** There is no data to show yet. */
  loading?: boolean;
  /**
   * The failure. Any value other than `null`, `undefined` and `false` counts as
   * an error, and the error takes precedence over `loading` and `empty`.
   */
  error?: unknown;
  /** The data arrived and there is none. */
  empty?: boolean;
  /** Called by the default error state's retry button, which is shown only when this is given. */
  onRetry?: () => void;
  /**
   * Whether a retry is under way, passed to the default error state. Keep
   * passing the same `error` while it is true.
   */
  retrying?: boolean;
  /**
   * What is loading, in words: the default loading state's label and the text
   * announced while the loading state shows. Default `'Reading your world.'`.
   */
  loadingLabel?: string;
  /**
   * The default empty state's title and the text announced while the empty
   * state shows, also when `emptyState` replaces the default. Default
   * `'Nothing to show'`.
   */
  emptyLabel?: string;
  /**
   * Shown in place of the default loading state. Pass one that is not itself a
   * status region, or the loading state is announced twice.
   */
  loadingState?: ReactNode;
  /**
   * Shown in place of the default error state. A function is called with the
   * error; it can only be passed from a client component.
   */
  errorState?: ReactNode | ((error: unknown) => ReactNode);
  /**
   * Shown in place of the default empty state. `emptyLabel` is still what is
   * announced, so keep the two in step.
   */
  emptyState?: ReactNode;
  /**
   * The content, shown when there is no error, no loading and no empty state. A
   * function is called only then, so `{() => rows.map(...)}` is not evaluated
   * while `rows` is undefined; it can only be passed from a client component.
   */
  children?: ReactNode | (() => ReactNode);
}

/**
 * A status region that is empty on the first render, on the server and in the
 * browser alike, and takes its message after mount, so that a screen reader
 * reads the message as a change to a region already in the page.
 */
function StatusRegion({ message }: { message: string }) {
  const [mounted, setMounted] = useState(false);

  // The mounted flag keeps the region empty in the server's HTML and the first
  // client render, so the message arrives as a change. It lives here and not in
  // DataState, so setting it does not render DataState again and call a
  // function child twice. Flagged by `react-hooks/set-state-in-effect` but
  // intentional here.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), []);

  return <VisuallyHidden role="status">{mounted ? message : ''}</VisuallyHidden>;
}

export function DataState({
  loading = false,
  error,
  empty = false,
  onRetry,
  retrying,
  loadingLabel = 'Reading your world.',
  emptyLabel = 'Nothing to show',
  loadingState,
  errorState,
  emptyState,
  children,
}: DataStateProps) {
  const failed = error !== undefined && error !== null && error !== false;

  let state: ReactNode;
  let message = '';
  if (failed) {
    if (typeof errorState === 'function') state = errorState(error);
    else state = errorState ?? <ErrorState onRetry={onRetry} retrying={retrying} />;
  } else if (loading) {
    state = loadingState ?? <LoadingState label={loadingLabel} announce={false} />;
    message = loadingLabel;
  } else if (empty) {
    state = emptyState ?? <EmptyState title={emptyLabel} />;
    message = emptyLabel;
  } else {
    state = typeof children === 'function' ? children() : children;
  }

  return (
    <>
      <StatusRegion message={message} />
      {state}
    </>
  );
}

DataState.displayName = 'DataState';
