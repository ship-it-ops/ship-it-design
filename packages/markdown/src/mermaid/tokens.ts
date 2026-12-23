// Mermaid does its own colour arithmetic and throws "Unsupported color format" on `oklch()` and
// `var()`, which this system's tokens use. So every colour reaches Mermaid as `#rrggbb`, read from
// the diagram's own element (the nearest `data-theme` scope decides) and converted on a 1×1
// canvas: the backdrop is painted first, then the value, and the pixel is read, which also
// flattens a translucent colour over the backdrop. A plain hex value needs no canvas.

export const TOKEN_NAMES = [
  'bg',
  'panel',
  'panel-2',
  'border',
  'border-strong',
  'text',
  'text-muted',
  'accent',
] as const;

export type TokenName = (typeof TOKEN_NAMES)[number];

/** The colours and the font a diagram is drawn with. */
export interface Palette {
  colors: Record<TokenName, string>;
  fontFamily: string;
}

/** This repository's light theme, used for a token that is missing or cannot be converted. */
export const FALLBACK: Record<TokenName, string> = {
  bg: '#fbfbfa',
  panel: '#ffffff',
  'panel-2': '#f5f5f3',
  border: '#e8e8e4',
  'border-strong': '#d6d6d0',
  text: '#0e0e10',
  'text-muted': '#5a5a63',
  accent: '#006871',
};

const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX3 = /^#[0-9a-f]{3}$/i;

/** Any CSS colour as '#rrggbb', flattened over `backdrop`; null when it cannot be read. */
export function toHex(
  value: string,
  backdrop: string,
  context: CanvasRenderingContext2D | null,
): string | null {
  const v = value.trim();
  if (!v) return null;
  if (HEX6.test(v)) return v.toLowerCase();
  if (HEX3.test(v)) return `#${[...v.slice(1)].map((c) => c + c).join('')}`.toLowerCase();
  if (!context) return null;
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && !CSS.supports('color', v))
    return null;
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = v;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/** A 1×1 canvas to convert colours on, made once per `readPalette` call; null when there is none. */
function createContext(): CanvasRenderingContext2D | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.getContext('2d', { willReadFrequently: true });
  } catch {
    return null;
  }
}

/** The eight colour tokens and the font, as `element` sees them: the nearest `data-theme` scope decides. */
export function readPalette(element: Element): Palette {
  const style = getComputedStyle(element);
  let context: CanvasRenderingContext2D | null | undefined;
  const convert = (name: TokenName, backdrop: string) => {
    const value = style.getPropertyValue(`--color-${name}`).trim();
    if (value && !HEX6.test(value) && !HEX3.test(value)) context ??= createContext();
    return toHex(value, backdrop, context ?? null) ?? FALLBACK[name];
  };
  const bg = convert('bg', '#ffffff');
  const colors = { bg } as Record<TokenName, string>;
  for (const name of TOKEN_NAMES) if (name !== 'bg') colors[name] = convert(name, bg);
  return { colors, fontFamily: style.fontFamily || 'sans-serif' };
}

/** Whether a '#rrggbb' colour is dark, by its relative luminance. */
export function isDark(hex: string): boolean {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.5;
}

/** One string that differs whenever a colour or the font differs. */
export function paletteKey(palette: Palette): string {
  return [...TOKEN_NAMES.map((name) => palette.colors[name]), palette.fontFamily].join('|');
}

/**
 * Mermaid's theme variables, every one of them: with fewer, a sequence diagram's notes stayed
 * yellow and an entity diagram's rows stayed light on a dark scope. `darkMode` matters for entity
 * diagrams, which also need `rowOdd` and `rowEven`.
 */
export function themeVariablesFor({ colors: c, fontFamily }: Palette) {
  return {
    darkMode: isDark(c.bg),
    fontFamily,
    background: c.bg,
    primaryColor: c.panel,
    primaryTextColor: c.text,
    primaryBorderColor: c['border-strong'],
    secondaryColor: c['panel-2'],
    secondaryTextColor: c.text,
    secondaryBorderColor: c.border,
    tertiaryColor: c['panel-2'],
    tertiaryTextColor: c.text,
    tertiaryBorderColor: c.border,
    mainBkg: c.panel,
    nodeBkg: c.panel,
    nodeBorder: c['border-strong'],
    nodeTextColor: c.text,
    textColor: c.text,
    titleColor: c.text,
    lineColor: c['text-muted'],
    defaultLinkColor: c['text-muted'],
    arrowheadColor: c['text-muted'],
    edgeLabelBackground: c.panel,
    clusterBkg: c['panel-2'],
    clusterBorder: c.border,
    // sequence diagrams
    actorBkg: c.panel,
    actorBorder: c['border-strong'],
    actorTextColor: c.text,
    actorLineColor: c.border,
    signalColor: c['text-muted'],
    signalTextColor: c.text,
    labelBoxBkgColor: c['panel-2'],
    labelBoxBorderColor: c.border,
    labelTextColor: c.text,
    loopTextColor: c.text,
    noteBkgColor: c['panel-2'],
    noteBorderColor: c.border,
    noteTextColor: c.text,
    activationBkgColor: c['panel-2'],
    activationBorderColor: c['border-strong'],
    sequenceNumberColor: c.bg,
    // entity and class rows
    rowOdd: c.panel,
    rowEven: c['panel-2'],
    errorBkgColor: c['panel-2'],
    errorTextColor: c.text,
  };
}
