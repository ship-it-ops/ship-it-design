'use client';

import {
  cn,
  CodeBlock,
  Skeleton,
  SkeletonGroup,
  StatusRegion,
  VisuallyHidden,
} from '@ship-it-ui/ui';
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
} from 'react';

import type { FenceRenderer } from '../Markdown';

import { defaultMermaidDiagramLabels, type MermaidDiagramLabels } from './labels';
import { drawDiagram, type DrawOutcome } from './render';
import { paletteKey, readPalette } from './tokens';

export interface MermaidDiagramProps extends Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'onError'
> {
  /** The diagram's Mermaid text. Blank text renders an empty figure and loads nothing. */
  chart: string;
  /**
   * The diagram's name for assistive technology when its text has no `accTitle`. Without either,
   * it is named "Diagram".
   */
  label?: string;
  /**
   * How Mermaid places the nodes. ELK places the nodes of a large diagram more evenly but costs
   * more to load: on Mermaid 12.4.1 a first flowchart loads about 274 KiB compressed with dagre
   * and 719 KiB with ELK. Mermaid 12 ships ELK itself as a lazy chunk; nothing needs registering.
   * Defaults to `'dagre'`.
   */
  layout?: 'dagre' | 'elk';
  /**
   * Turns off the whole check before drawing, so it is for text you trust. That check refuses
   * images in shapes (`A@{ img: "https://…" }`) and addresses in styles (a `url()`, `image-set()`
   * or other loading call that could reach another host, or an `@import`, in a `classDef`,
   * `style`, C4 `UpdateElementStyle` or any other statement), because Mermaid fetches both while
   * it draws, so their host learns who read the page. It permits nothing else: labels still cannot
   * load images, links are still removed, the drawing put in the page keeps no such style, and text
   * over 50,000 characters is still not drawn. With it off, such a diagram is not drawn and its
   * source is shown. The check also refuses some harmless text that looks like these, such as a
   * method `+url(base: string)`: reword such text, or set this for text you wrote yourself. Keep it
   * off for text you did not write. It is separate from `Markdown`'s
   * `images` prop, which is on by default and does not reach a diagram: `mermaidFence` never sets
   * `allowImages`. Defaults to `false`.
   */
  allowImages?: boolean;
  /**
   * Called once for each failure, after the failure is shown: `'blocked'` (the check before
   * drawing refused the text, or the text is over 50,000 characters), `'load'` (Mermaid could not
   * be loaded), `'parse'` (the text did not parse; `detail` is the first line of the parser's
   * message) or `'draw'` (it could not be drawn, or took more than 20 seconds). Use it to count
   * failures or to offer a reload: a `'load'` failure after a deploy usually means an old page
   * fetching a chunk that is gone. It is not a security setting.
   */
  onError?: (reason: 'blocked' | 'load' | 'parse' | 'draw', detail?: string) => void;
  /**
   * Replaces any of the component's own words: the default name, the loading label, the
   * "Show source" summary and the five failure messages.
   */
  labels?: Partial<MermaidDiagramLabels>;
}

/** The labels, with each one the caller gave in place of its default; the same object while they hold. */
function useLabels(labels: Partial<MermaidDiagramLabels> | undefined): MermaidDiagramLabels {
  const diagram = labels?.diagram ?? defaultMermaidDiagramLabels.diagram;
  const loading = labels?.loading ?? defaultMermaidDiagramLabels.loading;
  const showSource = labels?.showSource ?? defaultMermaidDiagramLabels.showSource;
  const loadFailed = labels?.loadFailed ?? defaultMermaidDiagramLabels.loadFailed;
  const parseFailed = labels?.parseFailed ?? defaultMermaidDiagramLabels.parseFailed;
  const drawFailed = labels?.drawFailed ?? defaultMermaidDiagramLabels.drawFailed;
  const blocked = labels?.blocked ?? defaultMermaidDiagramLabels.blocked;
  const tooLong = labels?.tooLong ?? defaultMermaidDiagramLabels.tooLong;
  return useMemo(
    () => ({ diagram, loading, showSource, loadFailed, parseFailed, drawFailed, blocked, tooLong }),
    [diagram, loading, showSource, loadFailed, parseFailed, drawFailed, blocked, tooLong],
  );
}

type Result = Exclude<DrawOutcome, { kind: 'skipped' }>;

/** The words shown, and announced, for a failure. */
function failureMessage(outcome: Result | null, labels: MermaidDiagramLabels): string {
  if (outcome?.kind !== 'failed') return '';
  switch (outcome.reason) {
    case 'blocked':
      return labels.blocked;
    case 'tooLong':
      return labels.tooLong;
    case 'load':
      return labels.loadFailed;
    case 'parse':
      return labels.parseFailed(outcome.detail ?? '');
    case 'draw':
      return labels.drawFailed;
  }
}

const FOCUS_RING =
  'outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden';

/**
 * MermaidDiagram — draws a Mermaid diagram from its text, in the colours and font of the theme
 * scope it sits in, from `@ship-it-ui/markdown/mermaid`. It needs `mermaid` installed, an optional
 * peer dependency, and loads it only when a diagram is on the page, in the browser.
 *
 * The text of a diagram is often written by someone other than the person reading it, so the
 * text cannot change any of Mermaid's settings, a diagram whose text looks as if it could load an
 * image or a style from another host is refused unless `allowImages` is set, text over 50,000
 * characters is never drawn, and the SVG is cleaned again before it is put in the page.
 *
 * Mermaid's settings are global, and this component sets all of them before every draw, so
 * another caller of `mermaid.initialize` in the same app should not rely on its own settings. An
 * app that shows diagrams written by others must not call `mermaid.initialize`, `mermaid.run` or
 * `mermaid.render` anywhere else: such a call can restore Mermaid's defaults while this component
 * draws, and the second cleaning protects only the copy put in the page, not a request made
 * during the draw.
 *
 * The diagram sits in a focusable region with role `img`, named by its `accTitle`, else `label`,
 * else "Diagram", and described by its `accDescr`; a wide diagram scrolls in it. Its source is
 * under "Show source". On failure it shows the source and why.
 */
export const MermaidDiagram = forwardRef<HTMLElement, MermaidDiagramProps>(function MermaidDiagram(
  { chart, label, layout = 'dagre', allowImages = false, onError, labels, className, ...props },
  ref,
) {
  const words = useLabels(labels);
  const descriptionId = useId();
  const areaRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const lastKeyRef = useRef<string | null>(null);
  const onErrorRef = useRef(onError);
  const [redraws, setRedraws] = useState(0);

  const inputs = `${layout}|${allowImages ? 1 : 0}|${chart}`;
  const [result, setResult] = useState<{ inputs: string; outcome: Result } | null>(null);
  const current = result?.inputs === inputs ? result.outcome : null;
  const state =
    chart.trim() === ''
      ? 'empty'
      : current === null
        ? 'loading'
        : current.kind === 'drawn'
          ? 'ready'
          : 'failed';

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // The draw: on mount, when an input changes, and when the theme changed the colours.
  useEffect(() => {
    if (chart.trim() === '') return;
    let live = true;
    const isCurrent = () => live;
    void drawDiagram({
      chart,
      layout,
      allowImages,
      area: () => areaRef.current,
      host: () => hostRef.current,
      isCurrent,
    }).then((outcome) => {
      if (!isCurrent() || outcome.kind === 'skipped') return;
      setResult({ inputs, outcome });
      if (outcome.kind === 'drawn') lastKeyRef.current = outcome.paletteKey;
      // Text too long to draw is refused before drawing, as blocked text is.
      else
        onErrorRef.current?.(
          outcome.reason === 'tooLong' ? 'blocked' : outcome.reason,
          outcome.detail,
        );
    });
    return () => {
      // Unmounting or changing an input makes a waiting job skip and a running one write nothing.
      live = false;
    };
  }, [chart, layout, allowImages, inputs, redraws]);

  // A `data-theme` attribute changing anywhere, or the system colour scheme changing, draws the
  // diagram again, if its own colours changed.
  useEffect(() => {
    const check = () => {
      const area = areaRef.current;
      if (!lastKeyRef.current || !area) return;
      if (paletteKey(readPalette(area)) !== lastKeyRef.current) setRedraws((n) => n + 1);
    };
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-theme'],
    });
    const scheme =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    scheme?.addEventListener('change', check);
    return () => {
      observer.disconnect();
      scheme?.removeEventListener('change', check);
    };
  }, []);

  const drawn = current?.kind === 'drawn' ? current : null;
  const name = drawn?.title || label || words.diagram;
  const description = drawn?.description ?? '';
  const message = failureMessage(current, words);

  return (
    <figure
      ref={ref}
      {...props}
      data-state={state}
      className={cn('m-0 flex flex-col gap-2', className)}
    >
      <div
        ref={areaRef}
        role="img"
        aria-label={name}
        aria-describedby={description ? descriptionId : undefined}
        // A wide diagram scrolls sideways, and a scroll area a keyboard cannot reach fails WCAG
        // 2.1.1, so the area always takes focus.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        hidden={state !== 'ready'}
        // The drawing keeps its own colours in forced colours. Its labels that inherit their colour
        // inherit the theme's text colour, the one Mermaid draws text in, not the system's: black
        // system text on a dark theme's node could not be read. Most labels are HTML inside a
        // `foreignObject`, where the browser turns forced colours back on, so the same is said
        // there again.
        className={cn(
          'border-border bg-bg text-text overflow-x-auto rounded-md border p-3 forced-color-adjust-none [&_foreignObject]:forced-color-adjust-none',
          FOCUS_RING,
        )}
      >
        {/* The only element the SVG is ever written into; React renders nothing inside it. It is
            inert, so nothing a label puts in it (a scrolling box, say) can take focus, and its
            text cannot be selected or copied: "Show source" holds the text. */}
        <div ref={hostRef} aria-hidden="true" inert />
      </div>
      {state === 'loading' ? (
        <SkeletonGroup label={words.loading}>
          <Skeleton shape="block" height={160} />
        </SkeletonGroup>
      ) : null}
      {state === 'ready' && description ? (
        <VisuallyHidden id={descriptionId}>{description}</VisuallyHidden>
      ) : null}
      {state === 'ready' ? (
        <details>
          <summary
            className={cn(
              'text-body-sm text-text-muted hover:text-text w-fit cursor-pointer rounded-xs',
              FOCUS_RING,
            )}
          >
            {words.showSource}
          </summary>
          <CodeBlock code={chart} language="mermaid" className="mt-2" />
        </details>
      ) : null}
      {state === 'failed' ? (
        <>
          <p className="text-body-sm text-text-muted m-0">{message}</p>
          <CodeBlock code={chart} language="mermaid" />
        </>
      ) : null}
      <StatusRegion message={state === 'failed' ? message : ''} />
    </figure>
  );
});

MermaidDiagram.displayName = 'MermaidDiagram';

/** Draws a `mermaid` fence with `MermaidDiagram`. Pass it as `fences={{ mermaid: mermaidFence }}`, with the object defined outside your component. */
export const mermaidFence: FenceRenderer = ({ code }) => <MermaidDiagram key={code} chart={code} />;
