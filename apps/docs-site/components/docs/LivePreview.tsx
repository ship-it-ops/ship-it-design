'use client';

import { Tab, Tabs, TabsContent, TabsList, cn } from '@ship-it-ui/ui';
import { Suspense } from 'react';

import { CodeBlockStatic } from './CodeBlockStatic';
import { SCROLL_FOCUS_CLASS, useScrollsSideways } from './useScrollsSideways';

import { examples } from '@/.generated/examples';

interface Props {
  /** Slug into the examples registry, e.g. `button/primary`. */
  example: string;
}

/**
 * The frame hides its overflow, which would clip a focus indicator drawn
 * outside the tabs and the preview panel: the ring and the forced-colours
 * outline are drawn inside their boxes instead.
 */
const INSET_FOCUS_CLASS = 'focus-visible:ring-inset focus-visible:-outline-offset-2';

/**
 * Renders an example component side-by-side with its real source. The registry
 * (`.generated/examples.ts`, written by `scripts/build-examples-registry.ts`)
 * maps slugs to `{ Component, source }` so MDX authors only ever reference a
 * slug — never an import path.
 */
export function LivePreview({ example }: Props) {
  const [paneRef, scrolls] = useScrollsSideways();
  const entry = examples[example];
  if (!entry) {
    return (
      <div className="border-err bg-err/10 text-err rounded-base my-4 border p-3 text-[12px]">
        Unknown example: <code className="font-mono">{example}</code>
      </div>
    );
  }
  const { Component, source } = entry;
  return (
    <div className="border-border rounded-base my-6 overflow-hidden border">
      <Tabs defaultValue="preview">
        <div className="border-border bg-panel-2 border-b px-3">
          <TabsList>
            <Tab value="preview" className={INSET_FOCUS_CLASS}>
              Preview
            </Tab>
            <Tab value="code" className={INSET_FOCUS_CLASS}>
              Code
            </Tab>
          </TabsList>
        </div>
        {/* The panel, not the pane, paints the background: the pane fills the
            panel, and a background on it would cover the panel's inset ring. */}
        <TabsContent value="preview" className={cn('bg-bg', INSET_FOCUS_CLASS)}>
          {/* Below `md` an example wider than the pane scrolls inside it, and
              the pane takes focus while it scrolls. `safe` centring starts an
              overflowing example at the pane's left edge, so all of it can be
              scrolled to; plain centring would push its left part out of
              reach. Only below `md`: a scroller counts its end padding, so an
              example that now sits partly in the padding, fully visible,
              would start to scroll on a wide window. */}
          <div
            ref={paneRef}
            tabIndex={scrolls ? 0 : undefined}
            role={scrolls ? 'group' : undefined}
            aria-label={scrolls ? 'Example' : undefined}
            className={cn(
              'docs-preview flex min-h-[140px] items-center justify-center p-4 max-md:justify-center-safe max-md:overflow-x-auto md:p-6',
              SCROLL_FOCUS_CLASS,
            )}
          >
            <Suspense fallback={<div className="text-text-dim text-[12px]">Loading…</div>}>
              <Component />
            </Suspense>
          </div>
        </TabsContent>
        {/* As in the preview, the panel paints the code block's background, so
            the block, which fills the panel, does not cover its inset ring.
            The block's header bar still covers the ring's top edge; the
            forced-colours outline, drawn above the block, shows on all sides. */}
        <TabsContent value="code" className={cn('bg-panel-2 *:bg-transparent', INSET_FOCUS_CLASS)}>
          <CodeBlockStatic source={source} language="tsx" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
