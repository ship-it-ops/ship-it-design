'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { defaultMarkdownLabels, type MarkdownLabels } from './labels';
import type { MarkdownProps } from './Markdown';

/** The props of `Markdown` that a provider can set. */
type MarkdownSettings = Pick<
  MarkdownProps,
  'headingLevel' | 'size' | 'images' | 'transformUrl' | 'fences' | 'labels'
>;

export type MarkdownProviderProps = Partial<MarkdownSettings> & {
  /** The part of the app whose `Markdown` and `MarkdownField` previews take these settings. */
  children?: ReactNode;
};

/** The settings of the providers around a `Markdown`. A setting that none of them gives is absent. */
interface MarkdownDefaults extends Omit<MarkdownSettings, 'labels'> {
  /** Complete: a label that no provider gives has its default. */
  labels?: MarkdownLabels;
}

const MarkdownDefaultsContext = createContext<MarkdownDefaults>({});

/** The settings of the nearest {@link MarkdownProvider}, merged with those around it. */
export function useMarkdownDefaults(): MarkdownDefaults {
  return useContext(MarkdownDefaultsContext);
}

/**
 * The labels, with `fallback`'s in place of each one the caller left out; the same object while
 * they hold.
 */
export function useLabels(
  labels: Partial<MarkdownLabels> | undefined,
  fallback: MarkdownLabels = defaultMarkdownLabels,
): MarkdownLabels {
  const table = labels?.table ?? fallback.table;
  const code = labels?.code ?? fallback.code;
  const footnotes = labels?.footnotes ?? fallback.footnotes;
  const footnoteBack = labels?.footnoteBack ?? fallback.footnoteBack;
  const externalLink = labels?.externalLink ?? fallback.externalLink;
  const image = labels?.image ?? fallback.image;
  const taskDone = labels?.taskDone ?? fallback.taskDone;
  const taskOpen = labels?.taskOpen ?? fallback.taskOpen;
  return useMemo(
    () => ({ table, code, footnotes, footnoteBack, externalLink, image, taskDone, taskOpen }),
    [table, code, footnotes, footnoteBack, externalLink, image, taskDone, taskOpen],
  );
}

/**
 * MarkdownProvider — sets defaults for every `Markdown` under it, the preview of a
 * `MarkdownField` included. A prop on a `Markdown` wins over the provider, and `labels` are
 * merged one by one.
 *
 * Providers nest: each setting the inner one leaves out comes from the outer one. An inner
 * `fences` replaces the outer one whole.
 *
 * Define `fences`, `transformUrl` and a function given as `images` outside the component that
 * renders the provider, so the text under it is not drawn again each time that component renders.
 *
 * In a framework with server components, the provider belongs in a `'use client'` file of the
 * app, because a function cannot be passed as a prop from a server component.
 */
export function MarkdownProvider({
  children,
  headingLevel,
  size,
  images,
  transformUrl,
  fences,
  labels,
}: MarkdownProviderProps) {
  const outer = useMarkdownDefaults();
  const words = useLabels(labels, outer.labels);
  const defaults = useMemo<MarkdownDefaults>(
    () => ({
      headingLevel: headingLevel ?? outer.headingLevel,
      size: size ?? outer.size,
      images: images ?? outer.images,
      transformUrl: transformUrl ?? outer.transformUrl,
      fences: fences ?? outer.fences,
      labels: words,
    }),
    [outer, headingLevel, size, images, transformUrl, fences, words],
  );
  return (
    <MarkdownDefaultsContext.Provider value={defaults}>{children}</MarkdownDefaultsContext.Provider>
  );
}
