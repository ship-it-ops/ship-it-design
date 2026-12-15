// One draw of a Mermaid diagram, from its text to cleaned DOM nodes in the page: the queue every
// diagram on the page shares, loading Mermaid, its settings, the draw, and writing the SVG.
// Everything here runs from an effect, never while React renders. Mermaid is never imported at the
// top of a file: only `import('mermaid')`, inside a draw, loads it.
import type { Mermaid as MermaidApi, MermaidConfig } from 'mermaid';

import { sanitizeSvg } from './sanitize-svg';
import { asksForImage } from './scan';
import { paletteKey, readPalette, themeVariablesFor, type Palette } from './tokens';

export type DrawOutcome =
  | { kind: 'drawn'; title: string; description: string; paletteKey: string }
  | { kind: 'failed'; reason: 'blocked' | 'load' | 'parse' | 'draw'; detail?: string }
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
  /**
   * Imports Mermaid once, and turns its own drawing on page load off at once. A failed import is
   * forgotten, so a later draw tries again.
   */
  load(): Promise<MermaidApi> {
    if (!loading) {
      loading = import('mermaid').then((module) => stopStartOnLoad(module.default));
      loading.catch(() => {
        loading = null;
      });
    }
    return loading;
  },
};

/** How long loading Mermaid may take before the diagram counts as "could not be loaded". */
export const LOAD_TIMEOUT_MS = 20_000;
/** How long the first draw waits for the page's fonts, at most. */
export const FONTS_WAIT_MS = 3_000;

/** Settles as `promise` does, or rejects after `ms`. The timer is cleared either way. */
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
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

/** A new id for every draw. Mermaid accepts only letters, digits, `_` and `-` in an id. */
let drawCount = 0;

/** The steps of one draw, run in the queue. Never rejects. */
async function draw(request: DrawRequest): Promise<DrawOutcome> {
  // A job whose diagram was unmounted, or whose inputs changed, while it waited imports
  // nothing, sets nothing and draws nothing.
  if (!request.isCurrent()) return { kind: 'skipped' };

  const fail = (reason: 'load' | 'parse' | 'draw', detail?: string): DrawOutcome => {
    // A stale drawing never stays in the page.
    if (request.isCurrent()) request.host()?.replaceChildren();
    return detail === undefined ? { kind: 'failed', reason } : { kind: 'failed', reason, detail };
  };

  try {
    let mermaid: MermaidApi;
    try {
      // A chunk that stalls instead of failing must not hold the queue, and every diagram
      // behind it, for ever.
      mermaid = await withTimeout(mermaidModule.load(), LOAD_TIMEOUT_MS);
    } catch {
      return fail('load');
    }
    await withTimeout(fontsReady(), FONTS_WAIT_MS).catch(() => undefined);

    // The colours of the moment it is drawn, from the diagram's own element, so a diagram
    // inside a `data-theme` scope takes that scope's colours.
    const area = request.area();
    if (!area || !request.isCurrent()) return { kind: 'skipped' };
    const palette = readPalette(area);

    // Parsing does not need the colours, so it comes before Mermaid is set up.
    const parsed = await mermaid.parse(request.chart, { suppressErrors: true });
    if (parsed === false) {
      let detail = '';
      try {
        await mermaid.parse(request.chart);
      } catch (error) {
        detail = firstLine(error);
      }
      return fail('parse', detail);
    }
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
      return fail('draw');
    }
    let svg: string;
    try {
      // `bindFunctions` is never called: under `strict` it only adds a tooltip element to `body`.
      ({ svg } = await rendering);
    } catch {
      // A draw that fails can leave Mermaid's temporary element, the drawing it was making, at the
      // end of `body`.
      document.getElementById(`d${id}`)?.remove();
      return fail('draw');
    }

    const host = request.host();
    if (!request.isCurrent() || !host) return { kind: 'skipped' };
    const { title, description } = writeSvg(
      host,
      sanitizeSvg(svg, { allowImages: request.allowImages }),
    );
    return { kind: 'drawn', title, description, paletteKey: paletteKey(palette) };
  } catch {
    return fail('draw');
  }
}

/**
 * Draws `request.chart` into `request.host()`, in turn with every other diagram on the page.
 * Text that may make a request while Mermaid draws it (an image shape, or CSS that loads from an
 * address: see `scan.ts`) is refused at once, unless `allowImages` is set: Mermaid is not even
 * loaded, because the second cleaning sees the SVG only after such a request was made. Text that
 * merely mentions such CSS, in a label, is refused too. Never rejects.
 */
export function drawDiagram(request: DrawRequest): Promise<DrawOutcome> {
  if (!request.allowImages && asksForImage(request.chart)) {
    return Promise.resolve({ kind: 'failed', reason: 'blocked' });
  }
  return enqueue(() => draw(request));
}
