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

import type { MermaidLike } from './config';
import { useMermaidSandbox } from './frame/MermaidSandbox';
import { defaultMermaidDiagramLabels, type MermaidDiagramLabels } from './labels';
import { drawDiagram, drawInFrame, type DrawOutcome } from './render';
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
   * Draws the diagram in the page, not in the sandbox, with the Mermaid this function loads:
   * Mermaid itself, or a module whose `default` is Mermaid, such as `() => import('mermaid')` with
   * `mermaid` installed. It is for text the app trusts. Mermaid makes requests while it draws,
   * before the drawing can be cleaned, so in the page a check reads the text first and refuses
   * text that looks as if it could load an image or a style from another place (see
   * `allowImages`); no such check can be proven complete, so text written by others belongs in
   * the sandbox. Mermaid's settings are global, and this component sets all of them before every
   * draw in the page: an app that draws this way must not call `mermaid.initialize`, `mermaid.run`
   * or `mermaid.render` anywhere else, since such a call can restore Mermaid's defaults while this
   * component draws. Only whether it is given matters: a new function on each render does not draw
   * the diagram again. Every diagram given the same function shares one load.
   */
  loadMermaid?: () => Promise<MermaidLike | { default: MermaidLike }>;
  /**
   * How Mermaid places the nodes. ELK places the nodes of a large diagram more evenly but costs
   * more to load: on Mermaid 12.4.1 a first flowchart loads about 274 KiB compressed with dagre
   * and 719 KiB with ELK. `'elk'` works only with `loadMermaid`: the sandbox has no ELK, so there
   * the diagram fails with `'draw'` and the detail `'elk-unavailable'`. Mermaid 12 ships ELK
   * itself as a lazy chunk; nothing needs registering. Defaults to `'dagre'`.
   */
  layout?: 'dagre' | 'elk';
  /**
   * With `loadMermaid` only: turns off the whole check before drawing in the page, so it is for
   * text you trust. That check refuses images in shapes (`A@{ img: "https://…" }`) and addresses
   * in styles (a `url()`, `image-set()` or other loading call that could reach another host, or an
   * `@import`, in a `classDef`, `style`, C4 `UpdateElementStyle` or any other statement), because
   * Mermaid fetches both while it draws, so their host learns who read the page. It permits
   * nothing else: labels still cannot load images, links are still removed, the drawing put in the
   * page keeps no such style, and text over 50,000 characters is still not drawn. With it off,
   * such a diagram is not drawn and its source is shown. The check also refuses some harmless text
   * that looks like these, such as a method `+url(base: string)`: reword such text, or set this
   * for text you wrote yourself. Keep it off for text you did not write. In the sandbox it has no
   * effect: the text is not checked there, the frame blocks what it asks for, and no image shape
   * keeps its address. It is separate from `Markdown`'s `images` prop, which is on by default and
   * does not reach a diagram: `mermaidFence` never sets `allowImages`. Defaults to `false`.
   */
  allowImages?: boolean;
  /**
   * Shrinks a diagram wider than its box to the box's width, down to 0.625 of its natural size,
   * where a flowchart's labels are 10px and a Gantt chart's smaller; a box narrower than that scrolls sideways. A diagram is never
   * enlarged. Without it, a diagram always keeps its natural size and a wide one scrolls. Switching
   * it does not draw the diagram again. Defaults to `false`.
   */
  fit?: boolean;
  /**
   * Called once for each failure, after the failure is shown: `'blocked'` (with `loadMermaid`, the
   * check before drawing refused the text; or the text is over 50,000 characters), `'setup'` (the
   * sandbox cannot be used: `detail` is `'no-provider'` when no `MermaidSandbox` is above the
   * diagram, `'build-mismatch'` when the frame the app serves is from another build, and absent
   * when the frame could not be set up at all, such as for a `src` that is not a URL), `'load'`
   * (Mermaid could not be loaded; in the sandbox, the frame did not say it was ready within 60
   * seconds, or the `loadTimeoutMs` of the `MermaidSandbox`, and the diagram draws again if it does
   * later), `'parse'` (the text did not parse; `detail` is the first line of the parser's message)
   * or `'draw'` (it could not be drawn, or took more than 20 seconds; `detail` is
   * `'elk-unavailable'` for `layout="elk"` in the sandbox). Use it to count failures or to offer a
   * reload: a `'load'` failure after a deploy usually means an old page fetching a chunk that is
   * gone. It is not a security setting.
   */
  onError?: (reason: 'blocked' | 'setup' | 'load' | 'parse' | 'draw', detail?: string) => void;
  /**
   * Replaces any of the component's own words: the default name, the loading label, the
   * "Show source" summary and the six failure messages.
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
  const setup = labels?.setup ?? defaultMermaidDiagramLabels.setup;
  return useMemo(
    () => ({
      diagram,
      loading,
      showSource,
      loadFailed,
      parseFailed,
      drawFailed,
      blocked,
      tooLong,
      setup,
    }),
    [diagram, loading, showSource, loadFailed, parseFailed, drawFailed, blocked, tooLong, setup],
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
    case 'setup':
      return labels.setup;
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
 * MermaidDiagram — draws a Mermaid diagram from its text, in the colours of the theme scope it
 * sits in, from `@ship-it-ui/markdown/mermaid`.
 *
 * By default it draws in the hidden, sandboxed frame of the nearest `MermaidSandbox`. The frame
 * has no origin, so the browser blocks every request the text makes while Mermaid draws it (an
 * image, a style, a font), and the page receives only the SVG, which it cleans again. The frame
 * draws with the system font and has no ELK. The app serves the frame's two files, copied by
 * `ship-it-mermaid-frame`, and wraps its diagrams in `MermaidSandbox`. Without one above it, a
 * diagram is not drawn: it shows its source and why, and calls `onError('setup', 'no-provider')`.
 * It never falls back to drawing in the page.
 *
 * With `loadMermaid`, it draws in the page instead, with the app's own Mermaid, for text the app
 * trusts: see `loadMermaid` and `allowImages`.
 *
 * Either way, the text cannot change any of Mermaid's settings, text over 50,000 characters is
 * never drawn, and the cleaned SVG is written into a shadow root of its own, so the drawing's CSS
 * stays in the drawing and the page's CSS stays out of it.
 *
 * The diagram sits in a focusable region with role `img`, named by its `accTitle`, else `label`,
 * else "Diagram", and described by its `accDescr`; a wide diagram scrolls in it, or with `fit`
 * shrinks to it first. Its source is under "Show source". On failure it shows the source and why.
 */
export const MermaidDiagram = forwardRef<HTMLElement, MermaidDiagramProps>(function MermaidDiagram(
  {
    chart,
    label,
    loadMermaid,
    layout = 'dagre',
    allowImages = false,
    fit = false,
    onError,
    labels,
    className,
    ...props
  },
  ref,
) {
  const words = useLabels(labels);
  const descriptionId = useId();
  const sandbox = useMermaidSandbox();
  const areaRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const lastKeyRef = useRef<string | null>(null);
  const onErrorRef = useRef(onError);
  const loadMermaidRef = useRef(loadMermaid);
  const [redraws, setRedraws] = useState(0);

  // Whether `loadMermaid` is given picks where the diagram is drawn, not which function it is.
  const inPage = loadMermaid !== undefined;
  // `allowImages` has no effect in the sandbox, so changing it there draws nothing again.
  const images = inPage && allowImages;
  const inputs = `${inPage ? 'page' : 'frame'}|${layout}|${images ? 1 : 0}|${chart}`;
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
    loadMermaidRef.current = loadMermaid;
  }, [onError, loadMermaid]);

  // The draw: on mount, when an input changes, when the theme changed the colours, and when a
  // frame that was late says it is ready.
  useEffect(() => {
    if (chart.trim() === '') return;
    let live = true;
    const request = {
      chart,
      layout,
      area: () => areaRef.current,
      host: () => hostRef.current,
      isCurrent: () => live,
    };
    // A draw in the sandbox that fails waiting for its frame draws again once the frame says it is
    // ready. It listens from before the draw starts, not from once the failure is shown: a frame
    // that says so in between, or while the draw is on its way, would otherwise go unheard, and
    // the diagram would stay "could not be loaded" until it is mounted again.
    let failedToLoad = false;
    let frameReady = false;
    const drawAgain = () => {
      if (!live || !failedToLoad || !frameReady) return;
      failedToLoad = false;
      setRedraws((n) => n + 1);
    };
    const stopListening =
      !inPage && sandbox
        ? sandbox.onReady(() => {
            frameReady = true;
            drawAgain();
          })
        : undefined;
    const load = loadMermaidRef.current;
    const drawing =
      inPage && load
        ? drawDiagram({ ...request, allowImages: images, loadMermaid: load })
        : drawInFrame(request, sandbox);
    void drawing.then((outcome) => {
      if (!live || outcome.kind === 'skipped') return;
      failedToLoad = outcome.kind === 'failed' && outcome.reason === 'load';
      if (!failedToLoad) stopListening?.();
      setResult({ inputs, outcome });
      if (outcome.kind === 'drawn') lastKeyRef.current = outcome.paletteKey;
      // Text too long to draw is refused before drawing, as blocked text is.
      else
        onErrorRef.current?.(
          outcome.reason === 'tooLong' ? 'blocked' : outcome.reason,
          outcome.detail,
        );
      drawAgain();
    });
    return () => {
      // Unmounting or changing an input makes a waiting job skip and a running one write nothing.
      live = false;
      stopListening?.();
    };
  }, [chart, layout, images, inPage, sandbox, inputs, redraws]);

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
        // Paint containment: nothing in the drawing, fixed or absolutely placed, can be painted
        // outside the area, while a wide drawing still overflows the host and the area scrolls.
        // Inline, so it holds whatever CSS the app builds.
        style={{ contain: 'paint' }}
        // The drawing keeps its own colours in forced colours. Its labels that inherit their colour
        // inherit the theme's text colour, the one Mermaid draws text in, not the system's: black
        // system text on a dark theme's node could not be read. The drawing itself sits in the
        // host's shadow root, which the page's CSS does not reach, so the rule for its `svg` and
        // `foreignObject` (where the browser turns forced colours back on for HTML labels) lives
        // in the shadow root's own style; the area's says the same for anything outside it.
        className={cn(
          'border-border bg-bg text-text overflow-x-auto rounded-md border p-3 forced-color-adjust-none [&_foreignObject]:forced-color-adjust-none',
          FOCUS_RING,
        )}
      >
        {/* The only element the SVG is ever written into, in its shadow root; React renders
            nothing inside it. It is inert, so nothing a label puts in it (a scrolling box, say)
            can take focus, and its text cannot be selected or copied: "Show source" holds the
            text. */}
        <div ref={hostRef} data-fit={fit ? '' : undefined} aria-hidden="true" inert />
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

/** What `createMermaidFence` gives every diagram it draws: any prop of `MermaidDiagram` but its text. */
export type MermaidFenceOptions = Omit<MermaidDiagramProps, 'chart'>;

/**
 * Makes a renderer that draws a `mermaid` fence with `MermaidDiagram` and `options`, such as
 * `labels` or `fit`. Call it once, outside any component, and define the `fences` object there too:
 * `const fences = { mermaid: createMermaidFence({ fit: true }) }`. The object then stays the same
 * between renders, so `Markdown`'s memo holds.
 *
 * The options apply to every fence of the text. So give `loadMermaid`, which draws in the page, or
 * `allowImages` only when all the text is trusted. Without `loadMermaid` the fences are drawn in
 * the sandbox, so they need a `MermaidSandbox` above the `Markdown`.
 */
export function createMermaidFence(options?: MermaidFenceOptions): FenceRenderer {
  return function MermaidFence({ code }) {
    return <MermaidDiagram key={code} {...options} chart={code} />;
  };
}

/**
 * Draws a `mermaid` fence with `MermaidDiagram`, in the sandbox, so it needs a `MermaidSandbox`
 * above the `Markdown`. Pass it as `fences={{ mermaid: mermaidFence }}`, with the object defined
 * outside your component. For fences with options, use `createMermaidFence`.
 */
export const mermaidFence: FenceRenderer = createMermaidFence();
