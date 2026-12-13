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
 * The status region announces loading and empty. It is in the page, empty, from
 * the first render, and takes its text a tenth of a second after the state
 * changes, because a status region that is inserted already holding its text
 * is often not read. The error state announces itself, and content needs no
 * announcement.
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
 * `error` to show the loading state removes the focused button; a data library
 * that clears its error when it refetches needs the caller to hold on to the
 * last one. When the retry succeeds, the content replaces the error state and
 * its retry button, so keyboard focus returns to the page and nothing is
 * announced; to keep the user's place, move focus to the region's heading or
 * first control.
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
   * status region, or the loading state is announced twice: give a
   * `LoadingState` `announce={false}`. `null` shows nothing while loading, and
   * `loadingLabel` is still announced.
   */
  loadingState?: ReactNode;
  /**
   * Shown in place of the default error state. A function is called with the
   * error; it can only be passed from a client component. `null` shows nothing
   * for the error, and nothing is announced, since the default error state is
   * what announces it.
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

/**
 * How long the status region waits before it takes a new message. A screen
 * reader announces a status region reliably only when the region is already in
 * the page and its text changes later; text that arrives in the same moment as
 * the region can be read as part of a new region and not announced. React
 * Aria's live announcer waits 100ms for the same reason.
 */
const ANNOUNCE_DELAY_MS = 100;

/**
 * A status region that is empty on the first render, on the server and in the
 * browser alike, and takes each message `ANNOUNCE_DELAY_MS` after it is given,
 * so that a screen reader reads the message as a change to a region already in
 * the page.
 */
function StatusRegion({ message }: { message: string }) {
  // The shown text lives here and not in DataState, so setting it does not
  // render DataState again and call a function child twice.
  const [shown, setShown] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setShown(message), ANNOUNCE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [message]);

  return <VisuallyHidden role="status">{shown}</VisuallyHidden>;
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
  // A slot falls back to its default only when it is left out: `null` is a
  // node that shows nothing.
  if (failed) {
    if (typeof errorState === 'function') state = errorState(error);
    else if (errorState !== undefined) state = errorState;
    else state = <ErrorState onRetry={onRetry} retrying={retrying} />;
  } else if (loading) {
    state =
      loadingState === undefined ? (
        <LoadingState label={loadingLabel} announce={false} />
      ) : (
        loadingState
      );
    message = loadingLabel;
  } else if (empty) {
    state = emptyState === undefined ? <EmptyState title={emptyLabel} /> : emptyState;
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
