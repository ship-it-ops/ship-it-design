'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

/** The words components show or announce when they are given none of their own. */
export interface DefaultLabels {
  /** What is loading. Read by `LoadingState`, `DataState` and `DataTable`. Built in: "Reading your world." */
  loading: string;
  /** Announced when the data has arrived. Read by `DataState`. Built in: "Loaded." */
  loaded: string;
  /** Shown when there is no data. Read by `DataState`. Built in: "Nothing to show". */
  empty: string;
  /** The title of an error. Read by `ErrorState`. Built in: "We lost the thread." */
  errorTitle: string;
  /** The word before an error's reference. Read by `ErrorState`. Built in: "Reference". */
  reference: string;
  /** The button that tries again. Read by `ErrorState`. Built in: "Retry". */
  retry: string;
  /** The name of a close button. Read by `Dialog`, `Drawer` and, through it, `FormDrawer`. Built in: "Close". */
  close: string;
  /** The name of a dismiss button. Read by `Alert`, `Banner` and toasts. Built in: "Dismiss". */
  dismiss: string;
  /** Added to the name of a link that opens in a new tab. Read by `TextLink`. Built in: "opens in a new tab". */
  externalLink: string;
  /** The label of the sort control. Read by `DataTableSortSelect`, also inside `DataTable`. Built in: "Sort by". */
  sortBy: string;
  /** The option for no sort. Read by `DataTableSortSelect`, also inside `DataTable`. Built in: "Default order". */
  defaultOrder: string;
  /** The name of the button that sorts upwards. Read by `DataTableSortSelect`, also inside `DataTable`. Built in: "Sort ascending". */
  sortAscending: string;
  /** The name of the button that sorts downwards. Read by `DataTableSortSelect`, also inside `DataTable`. Built in: "Sort descending". */
  sortDescending: string;
}

const BUILT_IN_LABELS: DefaultLabels = {
  loading: 'Reading your world.',
  loaded: 'Loaded.',
  empty: 'Nothing to show',
  errorTitle: 'We lost the thread.',
  reference: 'Reference',
  retry: 'Retry',
  close: 'Close',
  dismiss: 'Dismiss',
  externalLink: 'opens in a new tab',
  sortBy: 'Sort by',
  defaultOrder: 'Default order',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
};

const LabelsContext = createContext<DefaultLabels>(BUILT_IN_LABELS);

export interface LabelsProviderProps {
  /**
   * The words to change. A key left out or `undefined` keeps the word of the
   * provider around this one, else the built-in word. An object defined
   * outside the render saves re-rendering the components that read it.
   */
  labels: Partial<DefaultLabels>;
  /** The app, or the part of it that uses these words. */
  children: ReactNode;
}

/**
 * Sets the default words of every component under it, for an app with its own
 * voice or in another language. A component's own prop, where it has one, wins
 * over the provider. The words are plain strings, so a server component can
 * render the provider and pass them.
 *
 * Toasts take their words from where `ToastProvider` is, so put
 * `LabelsProvider` outside it.
 */
export function LabelsProvider({ labels, children }: LabelsProviderProps) {
  const outer = useContext(LabelsContext);
  const merged = useMemo(() => {
    const result = { ...outer };
    for (const key of Object.keys(BUILT_IN_LABELS) as (keyof DefaultLabels)[]) {
      const word = labels[key];
      if (word !== undefined) result[key] = word;
    }
    return result;
  }, [outer, labels]);
  return <LabelsContext.Provider value={merged}>{children}</LabelsContext.Provider>;
}

/** Returns all the default words: the nearest {@link LabelsProvider}'s, else the built-in ones. */
export function useDefaultLabels(): DefaultLabels {
  return useContext(LabelsContext);
}
