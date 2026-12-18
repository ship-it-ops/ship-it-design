// One draw of a Mermaid diagram, from its text to cleaned DOM nodes in the page: the queue every
// diagram on the page shares, loading Mermaid, its settings, the draw, and writing the SVG.
// Everything here runs from an effect, never while React renders. Mermaid is never imported at the
// top of a file: only `import('mermaid')`, inside a draw, loads it.
import type { Mermaid as MermaidApi, MermaidConfig } from 'mermaid';

import { sanitizeSvg } from './sanitize-svg';
import { asksForImage, isTooLong } from './scan';
import { paletteKey, readPalette, themeVariablesFor, type Palette } from './tokens';

/**
 * Why a diagram was not drawn. `'tooLong'` is text over Mermaid's limit; the component reports it
 * to `onError` as `'blocked'`.
 */
export type FailReason = 'blocked' | 'tooLong' | 'load' | 'parse' | 'draw';

export type DrawOutcome =
  | { kind: 'drawn'; title: string; description: string; paletteKey: string }
  | { kind: 'failed'; reason: FailReason; detail?: string }
  | { kind: 'skipped' };

export interface DrawRequest {
  chart: string;
  layout: 'dagre' | 'elk';
  allowImages: boolean;
  /** The diagram area: its colours and font are read from it. */
  area: () => HTMLElement | null;
  /** The `aria-hidden` element inside the area that the SVG is written into. */
  host: () => HTMLElement | null;
  /** False once the diagram was unmounted or its inputs changed. */
  isCurrent: () => boolean;
}

// ---------------------------------------------------------------------------------------------
// The queue. Mermaid's settings are global: `initialize` replaces them all, and Mermaid reads some
// of them only after `render` has started. So a job is "read the colours, parse, set Mermaid up,
// draw" as one unit, and the jobs of every diagram on the page run one at a time.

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

let loading: Promise<MermaidApi> | null = null;

/**
 * Turns off Mermaid's own drawing on page load. Mermaid listens for the window's `load` event and,
 * while `startOnLoad` is on, draws every `.mermaid` element on the page with its default settings;
 * a draw of ours can start before that event, and before the first `initialize`.
 */
function stopStartOnLoad(mermaid: MermaidApi): MermaidApi {
  try {
    mermaid.startOnLoad = false;
  } catch {
    // A read-only property throws here in strict mode. `initialize` still sets `startOnLoad: false`
    // before every draw.
  }
  return mermaid;
}

export const mermaidModule = {
  /** The import itself, apart from `load` so that a test can make it fail or stall. */
  importMermaid(): Promise<{ default: MermaidApi }> {
    return import('mermaid');
  },

  /**
   * Imports Mermaid once, and turns its own drawing on page load off at once. The import has one
   * deadline, `LOAD_TIMEOUT_MS` after it starts, shared by every diagram waiting for it: a stalled
   * download fails them all at the same moment, not each in turn. A failed import is forgotten once
   * every diagram already queued has seen it fail, so a diagram that comes later tries again.
   */
  load(): Promise<MermaidApi> {
    if (!loading) {
      const attempt = withTimeout(mermaidModule.importMermaid(), LOAD_TIMEOUT_MS).then((module) =>
        stopStartOnLoad(module.default),
      );
      loading = attempt;
      attempt.catch(() => {
        // Queued after every job waiting now, so each of them fails with this attempt.
        void enqueue(async () => {
          if (loading === attempt) loading = null;
        });
      });
    }
    return loading;
  },
};

/** How long loading Mermaid may take before the diagrams waiting count as "could not be loaded". */
export const LOAD_TIMEOUT_MS = 20_000;
/** How long one draw (parse, set up, draw) may take before it counts as "could not be drawn". */
export const DRAW_TIMEOUT_MS = 20_000;
/** How long the first draw waits for the page's fonts, at most. */
export const FONTS_WAIT_MS = 3_000;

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
// Mermaid's settings.

/**
 * Settings the diagram's own text (front matter, `%%{init}%%`) may not change. This list replaces
 * Mermaid's own, so it starts with Mermaid's six. `buildConfig` adds every top-level key of the
 * installed Mermaid's default settings.
 * Checked against Mermaid 12.4.1. After a Mermaid upgrade, run the check in the package README's
 * "Upgrading Mermaid" section, then update the version on this line.
 */
export const SECURE_KEYS = [
  'secure',
  'securityLevel',
  'startOnLoad',
  'maxTextSize',
  'suppressErrorRendering',
  'maxEdges',
  'theme',
  'themeVariables',
  'themeCSS',
  'fontFamily',
  'altFontFamily',
  'darkMode',
  'look',
  'layout',
  'htmlLabels',
  'handDrawnSeed',
  'dompurifyConfig',
  'elk',
  'layered',
  'flowchart',
  'sequence',
  'class',
  'state',
  'er',
] as const;

/**
 * Mermaid cleans each label with this: no image, link, style, nested SVG, frame or embedded
 * object, form control, media element, image map, dialog or disclosure (`details`, `summary`), and
 * no address, `tabindex`, `popover`, `popovertarget` or `usemap` attribute, may come from the
 * text. Nor may an `id` or a `name`: either can make an element of the label a page-level name
 * (`window.<id>`) that other code reads. A label keeps its `class`.
 */
export const LABEL_PURIFY = {
  FORBID_TAGS: [
    'img',
    'image',
    'svg',
    'style',
    'iframe',
    'object',
    'embed',
    'video',
    'audio',
    'picture',
    'source',
    'a',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'datalist',
    'track',
    'map',
    'area',
    'dialog',
    'details',
    'summary',
  ],
  FORBID_ATTR: [
    'style',
    'src',
    'srcset',
    'href',
    'xlink:href',
    'background',
    'tabindex',
    'popover',
    'popovertarget',
    'usemap',
    'id',
    'name',
  ],
};

/**
 * Every setting Mermaid draws with. `mermaidDefaults` is the installed Mermaid's own default
 * settings: every one of its top-level keys is locked too, so no per-diagram section can be
 * changed by a diagram's text, even one the written list does not name.
 */
export function buildConfig(
  palette: Palette,
  layout: 'dagre' | 'elk',
  mermaidDefaults: object,
): MermaidConfig {
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    theme: 'base',
    look: 'classic',
    layout,
    fontFamily: palette.fontFamily,
    themeVariables: themeVariablesFor(palette),
    // Entity-diagram markers are drawn with a hard-coded white fill.
    themeCSS: `marker circle { fill: ${palette.colors.panel}; }`,
    // Every top-level setting and every per-diagram section, not only the written ones.
    secure: [...new Set<string>([...SECURE_KEYS, ...Object.keys(mermaidDefaults)])],
    dompurifyConfig: {
      FORBID_TAGS: [...LABEL_PURIFY.FORBID_TAGS],
      FORBID_ATTR: [...LABEL_PURIFY.FORBID_ATTR],
    },
  };
}

// ---------------------------------------------------------------------------------------------
// One draw.

/** The first line of a parser's message, without its trailing colon or caret drawing. */
function firstLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (message.split('\n')[0] ?? '').trim().replace(/:$/, '').slice(0, 200);
}

/**
 * Writes the cleaned SVG into the diagram's host. `svg` is the fragment `sanitizeSvg`
 * returned: the nodes DOMPurify checked are the nodes put in the page, never turned back
 * into a string and parsed again. Nothing else may ever be written here.
 */
export function writeSvg(
  host: HTMLElement,
  svg: DocumentFragment,
): { title: string; description: string } {
  host.replaceChildren(svg);
  const element = host.querySelector('svg');
  if (!element) return { title: '', description: '' };
  const box = (element.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (box.length === 4 && box.every(Number.isFinite) && (box[2] ?? 0) > 0 && (box[3] ?? 0) > 0) {
    element.setAttribute('width', String(box[2]));
    element.setAttribute('height', String(box[3]));
  }
  element.style.maxWidth = 'none';
  return {
    title: element.querySelector(':scope > title')?.textContent?.trim() ?? '',
    description: element.querySelector(':scope > desc')?.textContent?.trim() ?? '',
  };
}

/**
 * Clears the accessible title and description Mermaid kept from the diagram drawn before. Mermaid
 * keeps both in one store that every diagram type shares, and each type clears it before it reads
 * its text, except C4 (checked on Mermaid 12.4.1): drawn after a flowchart, a C4 diagram took that
 * flowchart's title as its name, and its description. The draw sets them again from the text, if
 * the text has them. A C4 diagram's own `accTitle` sets its visible title, not this one, so a C4
 * diagram is named by `label`. Mermaid reaches this store only through a parsed diagram, so the
 * text is parsed once more for it. Best effort: when that fails, nothing is cleared and the draw
 * goes on.
 */
export async function clearAccessibleText(mermaid: MermaidApi, chart: string): Promise<void> {
  try {
    const { db } = await mermaid.mermaidAPI.getDiagramFromText(chart);
    db.setAccTitle?.('');
    db.setAccDescription?.('');
  } catch {
    // The draw itself reports a text Mermaid cannot read.
  }
}

/** A new id for every draw. Mermaid accepts only letters, digits, `_` and `-` in an id. */
let drawCount = 0;

/** A failure of `request`. A stale drawing never stays in the page. */
function failed(
  request: DrawRequest,
  reason: 'load' | 'parse' | 'draw',
  detail?: string,
): DrawOutcome {
  if (request.isCurrent()) request.host()?.replaceChildren();
  return detail === undefined ? { kind: 'failed', reason } : { kind: 'failed', reason, detail };
}

/** One draw, run in the queue. Never rejects: anything that throws is a failed draw. */
function draw(request: DrawRequest): Promise<DrawOutcome> {
  return drawSteps(request).catch(() => failed(request, 'draw'));
}

/** The steps of one draw: load Mermaid, read the colours, then draw within the time limit. */
async function drawSteps(request: DrawRequest): Promise<DrawOutcome> {
  // A job whose diagram was unmounted, or whose inputs changed, while it waited imports
  // nothing, sets nothing and draws nothing.
  if (!request.isCurrent()) return { kind: 'skipped' };

  let mermaid: MermaidApi;
  try {
    // A stalled import fails every diagram waiting for it at once: see `load`.
    mermaid = await mermaidModule.load();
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
  mermaid: MermaidApi,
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
    let rendering: ReturnType<MermaidApi['render']>;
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
 * Draws `request.chart` into `request.host()`, in turn with every other diagram on the page.
 * Text over 50,000 characters is refused first, with or without `allowImages`. Then text that may
 * make a request while Mermaid draws it (an image shape, an actor's icon, a CSS call that could
 * load from another host, or an import rule: see `scan.ts`) is refused, unless `allowImages` is
 * set: Mermaid is not even loaded, because the second cleaning sees the SVG only after such a
 * request was made. Never rejects.
 */
export function drawDiagram(request: DrawRequest): Promise<DrawOutcome> {
  if (isTooLong(request.chart)) return Promise.resolve({ kind: 'failed', reason: 'tooLong' });
  if (!request.allowImages && asksForImage(request.chart)) {
    return Promise.resolve({ kind: 'failed', reason: 'blocked' });
  }
  return enqueue(() => draw(request));
}
