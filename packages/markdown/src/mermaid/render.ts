// One draw of a Mermaid diagram, from its text to cleaned DOM nodes in the diagram's shadow root.
// By default the diagram is drawn in the sandboxed frame (`drawInFrame`); with the app's own
// `loadMermaid`, it is drawn in the page (`drawDiagram`): the queue every such diagram shares,
// loading Mermaid, its settings and the draw. Everything here runs from an effect, never while React
// renders. This package never imports Mermaid itself: the page loads it only through the app's
// `loadMermaid`.
import { buildConfig, clearAccessibleText, type MermaidLike } from './config';
import type { FrameClient } from './frame/client';
import { sanitizeSvg } from './sanitize-svg';
import { asksForImage, isTooLong } from './scan';
import { paletteKey, readPalette, type Palette } from './tokens';

/**
 * Why a diagram was not drawn. `'tooLong'` is text over Mermaid's limit; the component reports it
 * to `onError` as `'blocked'`. `'setup'` is a sandbox that cannot be used: none above the diagram
 * (detail `'no-provider'`), or a frame from another build.
 */
export type FailReason = 'blocked' | 'tooLong' | 'setup' | 'load' | 'parse' | 'draw';

export type DrawOutcome =
  | { kind: 'drawn'; title: string; description: string; paletteKey: string }
  | { kind: 'failed'; reason: FailReason; detail?: string }
  | { kind: 'skipped' };

/** Loads Mermaid for drawing in the page: Mermaid itself, or a module whose `default` is Mermaid. */
export type LoadMermaid = () => Promise<MermaidLike | { default: MermaidLike }>;

/** What both ways of drawing need. */
export interface DiagramRequest {
  chart: string;
  layout: 'dagre' | 'elk';
  /** The diagram area: its colours and font are read from it. */
  area: () => HTMLElement | null;
  /** The `aria-hidden` element inside the area whose shadow root the SVG is written into. */
  host: () => HTMLElement | null;
  /** False once the diagram was unmounted or its inputs changed. */
  isCurrent: () => boolean;
}

/** A draw in the page, with the app's own Mermaid. */
export interface DrawRequest extends DiagramRequest {
  allowImages: boolean;
  loadMermaid: LoadMermaid;
}

// ---------------------------------------------------------------------------------------------
// The queue. Mermaid's settings are global: `initialize` replaces them all, and Mermaid reads some
// of them only after `render` has started. So a job is "read the colours, parse, set Mermaid up,
// draw" as one unit, and the jobs of every diagram drawn in the page run one at a time. A draw in
// the frame never waits here: the frame has its own Mermaid.

let tail: Promise<unknown> = Promise.resolve();

/** Runs `job` after every job queued before it. A job that fails does not stop the ones after it. */
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = tail.then(job);
  tail = run.catch(() => undefined);
  return run;
}

/** Settles once every job queued so far has finished. The tests wait on it after each test. */
export function idle(): Promise<void> {
  return tail.then(() => undefined);
}

// ---------------------------------------------------------------------------------------------
// Loading Mermaid.

/** The load of each loader function, while it loads, and once it has loaded. */
const loads = new WeakMap<LoadMermaid, Promise<MermaidLike>>();

/**
 * Turns off Mermaid's own drawing on page load. Mermaid listens for the window's `load` event and,
 * while `startOnLoad` is on, draws every `.mermaid` element on the page with its default settings;
 * a draw of ours can start before that event, and before the first `initialize`.
 */
function stopStartOnLoad(mermaid: MermaidLike): MermaidLike {
  try {
    mermaid.startOnLoad = false;
  } catch {
    // A read-only property throws here in strict mode. `initialize` still sets `startOnLoad: false`
    // before every draw.
  }
  return mermaid;
}

/** Mermaid itself, from what a loader returned: Mermaid, or a module whose `default` is Mermaid. */
function unwrap(loaded: MermaidLike | { default: MermaidLike }): MermaidLike {
  return 'default' in loaded && loaded.default ? loaded.default : (loaded as MermaidLike);
}

/**
 * Loads Mermaid with `loadMermaid` once, and turns its own drawing on page load off at once. Every
 * diagram given the same loader function shares that load, and its one deadline,
 * `LOAD_TIMEOUT_MS` after it starts: a stalled download fails them all at the same moment, not
 * each in turn. A failed load is forgotten once every diagram already queued has seen it fail, so
 * a diagram that comes later tries again.
 */
function load(loadMermaid: LoadMermaid): Promise<MermaidLike> {
  const existing = loads.get(loadMermaid);
  if (existing) return existing;
  // A loader that throws, rather than return a promise that rejects, fails the same way.
  const attempt = withTimeout(
    Promise.resolve().then(() => loadMermaid()),
    LOAD_TIMEOUT_MS,
  ).then((loaded) => stopStartOnLoad(unwrap(loaded)));
  loads.set(loadMermaid, attempt);
  attempt.catch(() => {
    // Queued after every job waiting now, so each of them fails with this attempt.
    void enqueue(async () => {
      if (loads.get(loadMermaid) === attempt) loads.delete(loadMermaid);
    });
  });
  return attempt;
}

/** How long loading Mermaid may take before the diagrams waiting count as "could not be loaded". */
export const LOAD_TIMEOUT_MS = 20_000;
/** How long one draw (parse, set up, draw) may take before it counts as "could not be drawn". */
export const DRAW_TIMEOUT_MS = 20_000;
/** How long the first draw waits for the page's fonts, at most. */
export const FONTS_WAIT_MS = 3_000;
/**
 * The font a diagram drawn in the frame is drawn with: the frame lays its labels out with the
 * fonts of the system, not the page's, and the drawing names the same font in the page, so the
 * labels fit the boxes measured for them.
 */
export const SYSTEM_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/**
 * Runs `work` with a deadline: settles as it does, or rejects once `ms` have passed. `work` is
 * given a function that is true from the moment the deadline passes, so it can stop at its next
 * step instead of acting after the caller has given up on it. The timer is cleared either way.
 */
function withDeadline<T>(ms: number, work: (expired: () => boolean) => Promise<T>): Promise<T> {
  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      expired = true;
      reject(new Error(`timed out after ${ms}ms`));
    }, ms);
  });
  return Promise.race([work(() => expired), deadline]).finally(() => clearTimeout(timer));
}

/** Settles as `promise` does, or rejects after `ms`. The timer is cleared either way. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return withDeadline(ms, () => promise);
}

let fonts: Promise<unknown> | null = null;

/** Settles once the page's fonts are loaded, so labels are measured with the real font. */
function fontsReady(): Promise<unknown> {
  fonts ??=
    typeof document !== 'undefined' && 'fonts' in document
      ? document.fonts.ready.catch(() => undefined)
      : Promise.resolve();
  return fonts;
}

// ---------------------------------------------------------------------------------------------
// Writing the drawing.

/**
 * The shadow root's own style. Text settings the page sets on the area (its font, line height,
 * letter spacing) would otherwise reach the labels through inheritance, so the host starts from
 * nothing but the colour, which labels that inherit theirs must take from the theme. The drawing
 * keeps its own colours in forced colours: the browser turns them back on for a `foreignObject`,
 * where most labels are, so the rule names it too. With `fit`, which sets `data-fit` on the host, a
 * drawing whose natural width `writeSvg` knows takes the host's width, between 0.625 of its natural
 * width and all of it. The `!important` is there to beat the inline `max-width: none`.
 */
const SHADOW_STYLE =
  ':host { all: initial; display: block; color: inherit; } svg { display: block; } svg, foreignObject { forced-color-adjust: none; } ' +
  // 0.625 is 10px over 16px, the computed size of a flowchart's labels: shrunk further, they would
  // be under 10px.
  ':host([data-fit]) > svg[data-sized] { width: 100%; height: auto; min-width: calc(var(--ship-mermaid-width) * 0.625); max-width: var(--ship-mermaid-width) !important; }';

/**
 * Writes the cleaned SVG into the shadow root of the diagram's host, after the root's own style,
 * in place of whatever was there. `svg` is the fragment `sanitizeSvg` returned: the nodes DOMPurify
 * checked are the nodes put in the page, never turned back into a string and parsed again. Nothing
 * else may ever be written here. A shadow root keeps the drawing's CSS to the drawing, and the
 * page's CSS out of it.
 */
export function writeSvg(
  host: HTMLElement,
  svg: DocumentFragment,
): { title: string; description: string } {
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  const style = host.ownerDocument.createElement('style');
  style.textContent = SHADOW_STYLE;
  root.replaceChildren(style, svg);
  const element = root.querySelector('svg');
  if (!element) return { title: '', description: '' };
  const box = (element.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (box.length === 4 && box.every(Number.isFinite) && (box[2] ?? 0) > 0 && (box[3] ?? 0) > 0) {
    element.setAttribute('width', String(box[2]));
    element.setAttribute('height', String(box[3]));
    // What `fit` shrinks the drawing from: see SHADOW_STYLE.
    element.setAttribute('data-sized', '');
    element.style.setProperty('--ship-mermaid-width', `${box[2]}px`);
  }
  // Inline, because Mermaid's own inline `max-width` beats any stylesheet but an `!important` one.
  element.style.maxWidth = 'none';
  return { title: childText(element, 'title'), description: childText(element, 'desc') };
}

/**
 * The text of the first child of `svg` named `name`, trimmed, or `''`. Read from the children
 * rather than with `:scope > …`, which jsdom does not match inside a shadow root.
 */
function childText(svg: Element, name: string): string {
  const child = [...svg.children].find((element) => element.localName === name);
  return child?.textContent?.trim() ?? '';
}

/** A failure of `request`. A stale drawing never stays in the page. */
function failed(request: DiagramRequest, reason: FailReason, detail?: string): DrawOutcome {
  if (request.isCurrent()) request.host()?.shadowRoot?.replaceChildren();
  return detail === undefined ? { kind: 'failed', reason } : { kind: 'failed', reason, detail };
}

// ---------------------------------------------------------------------------------------------
// One draw in the page.

/** A new id for every draw. Mermaid accepts only letters, digits, `_` and `-` in an id. */
let drawCount = 0;

/** The first line of a parser's message, without its trailing colon or caret drawing. */
function firstLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (message.split('\n')[0] ?? '').trim().replace(/:$/, '').slice(0, 200);
}

/** One draw, run in the queue. Never rejects: anything that throws is a failed draw. */
function draw(request: DrawRequest): Promise<DrawOutcome> {
  return drawSteps(request).catch(() => failed(request, 'draw'));
}

/** The steps of one draw: load Mermaid, read the colours, then draw within the time limit. */
async function drawSteps(request: DrawRequest): Promise<DrawOutcome> {
  // A job whose diagram was unmounted, or whose inputs changed, while it waited loads
  // nothing, sets nothing and draws nothing.
  if (!request.isCurrent()) return { kind: 'skipped' };

  let mermaid: MermaidLike;
  try {
    // A stalled load fails every diagram waiting for it at once: see `load`.
    mermaid = await load(request.loadMermaid);
  } catch {
    return failed(request, 'load');
  }
  await withTimeout(fontsReady(), FONTS_WAIT_MS).catch(() => undefined);

  // The colours of the moment it is drawn, from the diagram's own element, so a diagram inside a
  // `data-theme` scope takes that scope's colours.
  const area = request.area();
  if (!area || !request.isCurrent()) return { kind: 'skipped' };
  const palette = readPalette(area);

  try {
    // A parse or a draw that never settles must not hold the queue, and every diagram behind it,
    // for ever. Once its time is up, this draw stops at its next step: it sets nothing, draws
    // nothing and writes nothing. Mermaid runs its own calls one at a time too, so a call of its
    // own that never settles still holds every later Mermaid call: each later diagram then fails
    // after its own limit, instead of waiting for ever.
    return await withDeadline(DRAW_TIMEOUT_MS, (expired) =>
      drawWith(mermaid, palette, {
        ...request,
        isCurrent: () => !expired() && request.isCurrent(),
      }),
    );
  } catch {
    return failed(request, 'draw');
  }
}

/** Parses, sets Mermaid up, draws and writes the SVG. Never rejects. */
async function drawWith(
  mermaid: MermaidLike,
  palette: Palette,
  request: DrawRequest,
): Promise<DrawOutcome> {
  try {
    // Parsing does not need the colours, so it comes before Mermaid is set up.
    const parsed = await mermaid.parse(request.chart, { suppressErrors: true });
    if (parsed === false) {
      let detail = '';
      try {
        await mermaid.parse(request.chart);
      } catch (error) {
        detail = firstLine(error);
      }
      return failed(request, 'parse', detail);
    }
    if (!request.isCurrent()) return { kind: 'skipped' };

    await clearAccessibleText(mermaid, request.chart);
    if (!request.isCurrent()) return { kind: 'skipped' };

    // Set up immediately before the draw, with no `await` between `initialize` and `render`:
    // any gap is a moment in which other code could restore Mermaid's defaults.
    const id = `ship-mermaid-${++drawCount}`;
    let rendering: ReturnType<MermaidLike['render']>;
    try {
      mermaid.initialize(buildConfig(palette, request.layout, mermaid.mermaidAPI.defaultConfig));
      rendering = mermaid.render(id, request.chart);
    } catch {
      // Mermaid keeps its previous settings when `initialize` throws: nothing is drawn.
      return failed(request, 'draw');
    }
    let svg: string;
    try {
      // `bindFunctions` is never called: under `strict` it only adds a tooltip element to `body`.
      ({ svg } = await rendering);
    } catch {
      // A draw that fails can leave Mermaid's temporary element, the drawing it was making, at the
      // end of `body`.
      document.getElementById(`d${id}`)?.remove();
      return failed(request, 'draw');
    }

    const host = request.host();
    if (!request.isCurrent() || !host) return { kind: 'skipped' };
    const { title, description } = writeSvg(
      host,
      sanitizeSvg(svg, { allowImages: request.allowImages }),
    );
    return { kind: 'drawn', title, description, paletteKey: paletteKey(palette) };
  } catch {
    return failed(request, 'draw');
  }
}

/**
 * Draws `request.chart` in the page with the app's own Mermaid, in turn with every other diagram
 * drawn in the page. Text over 50,000 characters is refused first, with or without `allowImages`.
 * Then text that may make a request while Mermaid draws it (an image shape, an actor's icon, a CSS
 * call that could load from another host, or an import rule: see `scan.ts`) is refused, unless
 * `allowImages` is set: Mermaid is not even loaded, because the second cleaning sees the SVG only
 * after such a request was made. Never rejects.
 */
export function drawDiagram(request: DrawRequest): Promise<DrawOutcome> {
  if (isTooLong(request.chart)) return Promise.resolve(failed(request, 'tooLong'));
  if (!request.allowImages && asksForImage(request.chart)) {
    return Promise.resolve(failed(request, 'blocked'));
  }
  return enqueue(() => draw(request));
}

// ---------------------------------------------------------------------------------------------
// One draw in the frame.

/**
 * Draws `request.chart` in the sandboxed frame of `client`, and writes the SVG it answers, cleaned
 * again, into the diagram's shadow root. The frame blocks every request the text makes while it is
 * drawn, so the text check is not applied; the 50,000-character limit is. The frame has no ELK,
 * so `layout: 'elk'` fails at once. Without a client, nothing is drawn: the diagram fails with
 * `'setup'`. It does not wait in the page's queue: the client sends one draw at a time and keeps
 * the time limits itself. Never rejects.
 */
export async function drawInFrame(
  request: DiagramRequest,
  client: FrameClient | null,
): Promise<DrawOutcome> {
  try {
    if (!client) return failed(request, 'setup', 'no-provider');
    if (isTooLong(request.chart)) return failed(request, 'tooLong');
    if (request.layout === 'elk') return failed(request, 'draw', 'elk-unavailable');
    if (!request.isCurrent()) return { kind: 'skipped' };

    // The colours of the moment it is drawn, from the diagram's own element, as in the page. The
    // key is taken before the font is replaced, so a theme change that leaves the colours as they
    // were does not draw it again.
    const area = request.area();
    if (!area) return { kind: 'skipped' };
    const read = readPalette(area);
    const key = paletteKey(read);
    const outcome = await client.draw({
      chart: request.chart,
      layout: request.layout,
      width: document.body.clientWidth,
      palette: { ...read, fontFamily: SYSTEM_FONT },
      isCurrent: request.isCurrent,
    });
    if (outcome.kind === 'skipped' || !request.isCurrent()) return { kind: 'skipped' };
    if (outcome.kind === 'failed') return failed(request, outcome.reason, outcome.detail);

    const host = request.host();
    if (!host) return { kind: 'skipped' };
    // The frame's answer is untrusted: it is cleaned as the page's own draw is, and an image
    // shape's address is never kept, since the frame could not load it anyway.
    const { title, description } = writeSvg(host, sanitizeSvg(outcome.svg, { allowImages: false }));
    return { kind: 'drawn', title, description, paletteKey: key };
  } catch {
    return failed(request, 'draw');
  }
}
