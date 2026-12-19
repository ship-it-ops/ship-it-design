// Mermaid's settings, and the clearing of the accessible text it keeps between draws: what a draw
// in the page and a draw in the sandboxed frame share. The frame bundles this file, so it imports
// nothing that touches the DOM or React.
import type { MermaidConfig } from 'mermaid';

import { themeVariablesFor, type Palette } from './tokens';

/**
 * The part of Mermaid a draw uses: the module the page imports, the copy the frame bundles, or a
 * test's stand-in.
 */
export interface MermaidLike {
  startOnLoad?: boolean;
  initialize(config: object): void;
  parse(text: string, options?: { suppressErrors?: boolean }): Promise<unknown>;
  render(id: string, text: string): Promise<{ svg: string }>;
  mermaidAPI: {
    defaultConfig: object;
    getDiagramFromText(text: string): Promise<{
      db: { setAccTitle?(text: string): void; setAccDescription?(text: string): void };
    }>;
  };
}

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
export async function clearAccessibleText(mermaid: MermaidLike, chart: string): Promise<void> {
  try {
    const { db } = await mermaid.mermaidAPI.getDiagramFromText(chart);
    db.setAccTitle?.('');
    db.setAccDescription?.('');
  } catch {
    // The draw itself reports a text Mermaid cannot read.
  }
}
