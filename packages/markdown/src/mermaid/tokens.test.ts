import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  FALLBACK,
  isDark,
  paletteKey,
  readPalette,
  themeVariablesFor,
  toHex,
  type Palette,
  type TokenName,
} from './tokens';

/** A 2D context that records each `fillStyle` it is given and reads every pixel as rgb(1, 2, 3). */
function fakeContext() {
  const fills: string[] = [];
  const context = {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    set fillStyle(value: string) {
      fills.push(value);
    },
    get fillStyle() {
      return fills[fills.length - 1] ?? '';
    },
    getImageData: () => ({ data: new Uint8ClampedArray([1, 2, 3, 255]) }),
  };
  return { context: context as unknown as CanvasRenderingContext2D, fills };
}

const LIGHT: Record<TokenName, string> = {
  bg: '#fbfbfa',
  panel: '#ffffff',
  'panel-2': '#f5f5f3',
  border: '#e8e8e4',
  'border-strong': '#d6d6d0',
  text: '#0e0e10',
  'text-muted': '#5a5a63',
  accent: '#006871',
};

const DARK: Record<TokenName, string> = {
  bg: '#0a0a0b',
  panel: '#111113',
  'panel-2': '#16161a',
  border: '#1f1f24',
  'border-strong': '#2a2a31',
  text: '#ededef',
  'text-muted': '#8a8a94',
  accent: '#4cdbe3',
};

function declarations(colors: Record<string, string>): string {
  return Object.entries(colors)
    .map(([name, value]) => `--color-${name}: ${value};`)
    .join(' ');
}

let sheet: HTMLStyleElement | null = null;

function addStylesheet(css: string) {
  sheet = document.createElement('style');
  sheet.textContent = css;
  document.head.append(sheet);
}

/** An element in the page, inside a scope with `attributes` when given. */
function element(scope?: Record<string, string>): HTMLElement {
  const outer = document.createElement('div');
  for (const [name, value] of Object.entries(scope ?? {})) outer.setAttribute(name, value);
  const inner = document.createElement('div');
  outer.append(inner);
  document.body.append(outer);
  return inner;
}

afterEach(() => {
  sheet?.remove();
  sheet = null;
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

describe('toHex', () => {
  it.each([
    ['#AABBCC', '#aabbcc'],
    ['#abc', '#aabbcc'],
    ['  #0a0A0b ', '#0a0a0b'],
  ])('reads %j as %j with no context', (value, hex) => {
    expect(toHex(value, '#ffffff', null)).toBe(hex);
  });

  it.each(['', '  '])('reads %j as nothing', (value) => {
    expect(toHex(value, '#ffffff', null)).toBeNull();
  });

  it('cannot read a colour that is not hex without a context', () => {
    expect(toHex('oklch(0.5 0.1 200)', '#ffffff', null)).toBeNull();
  });

  it('paints the backdrop, then the value, and reads the pixel', () => {
    const { context, fills } = fakeContext();
    expect(toHex('oklch(0.5 0.1 200)', '#fbfbfa', context)).toBe('#010203');
    expect(fills).toEqual(['#fbfbfa', 'oklch(0.5 0.1 200)']);
  });
});

describe('readPalette', () => {
  const css = `:root { ${declarations(LIGHT)} font-family: Inter, sans-serif; }
    [data-theme='dark'] { ${declarations(DARK)} }`;

  it('reads the light values at the root', () => {
    addStylesheet(css);
    expect(readPalette(element()).colors).toEqual(LIGHT);
  });

  it('reads the values of the nearest data-theme scope', () => {
    addStylesheet(css);
    expect(readPalette(element({ 'data-theme': 'dark' })).colors).toEqual(DARK);
  });

  it('falls back to the light theme without a stylesheet', () => {
    expect(readPalette(element()).colors).toEqual(FALLBACK);
  });

  it('takes the fallback for a token it cannot convert', () => {
    addStylesheet(`${css} .oklch { --color-accent: oklch(0.5 0.1 200); }`);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const colors = readPalette(element({ class: 'oklch' })).colors;
    expect(colors.accent).toBe(FALLBACK.accent);
    expect(colors.bg).toBe(LIGHT.bg);
  });

  it('converts a token that is not hex on the canvas', () => {
    addStylesheet(`${css} .oklch { --color-accent: oklch(0.5 0.1 200); }`);
    const { context, fills } = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as RenderingContext,
    );
    expect(readPalette(element({ class: 'oklch' })).colors.accent).toBe('#010203');
    expect(fills).toEqual([LIGHT.bg, 'oklch(0.5 0.1 200)']);
  });

  it('reads the font from the element', () => {
    addStylesheet(`${css} .mono { font-family: Mono, monospace; }`);
    expect(readPalette(element()).fontFamily).toBe('Inter, sans-serif');
    expect(readPalette(element({ class: 'mono' })).fontFamily).toBe('Mono, monospace');
  });
});

describe('isDark', () => {
  it.each([
    ['#0a0a0b', true],
    ['#fbfbfa', false],
  ])('%s is dark: %s', (hex, dark) => {
    expect(isDark(hex)).toBe(dark);
  });
});

describe('themeVariablesFor', () => {
  /** Every token a different colour, so each variable can be traced to its token. */
  const palette: Palette = {
    colors: {
      bg: '#000001',
      panel: '#000002',
      'panel-2': '#000003',
      border: '#000004',
      'border-strong': '#000005',
      text: '#000006',
      'text-muted': '#000007',
      accent: '#000008',
    },
    fontFamily: 'Inter, sans-serif',
  };

  it.each<[string, TokenName]>([
    ['background', 'bg'],
    ['primaryColor', 'panel'],
    ['primaryTextColor', 'text'],
    ['primaryBorderColor', 'border-strong'],
    ['secondaryColor', 'panel-2'],
    ['secondaryTextColor', 'text'],
    ['secondaryBorderColor', 'border'],
    ['tertiaryColor', 'panel-2'],
    ['tertiaryTextColor', 'text'],
    ['tertiaryBorderColor', 'border'],
    ['mainBkg', 'panel'],
    ['nodeBkg', 'panel'],
    ['nodeBorder', 'border-strong'],
    ['nodeTextColor', 'text'],
    ['textColor', 'text'],
    ['titleColor', 'text'],
    ['lineColor', 'text-muted'],
    ['defaultLinkColor', 'text-muted'],
    ['arrowheadColor', 'text-muted'],
    ['edgeLabelBackground', 'panel'],
    ['clusterBkg', 'panel-2'],
    ['clusterBorder', 'border'],
    ['actorBkg', 'panel'],
    ['actorBorder', 'border-strong'],
    ['actorTextColor', 'text'],
    ['actorLineColor', 'border'],
    ['signalColor', 'text-muted'],
    ['signalTextColor', 'text'],
    ['labelBoxBkgColor', 'panel-2'],
    ['labelBoxBorderColor', 'border'],
    ['labelTextColor', 'text'],
    ['loopTextColor', 'text'],
    ['noteBkgColor', 'panel-2'],
    ['noteBorderColor', 'border'],
    ['noteTextColor', 'text'],
    ['activationBkgColor', 'panel-2'],
    ['activationBorderColor', 'border-strong'],
    ['sequenceNumberColor', 'bg'],
    ['rowOdd', 'panel'],
    ['rowEven', 'panel-2'],
    ['errorBkgColor', 'panel-2'],
    ['errorTextColor', 'text'],
  ])('sets %s from --color-%s', (key, token) => {
    expect((themeVariablesFor(palette) as Record<string, unknown>)[key]).toBe(
      palette.colors[token],
    );
  });

  it('sets the font and dark mode', () => {
    expect(themeVariablesFor(palette)).toMatchObject({
      fontFamily: 'Inter, sans-serif',
      darkMode: true,
    });
    expect(themeVariablesFor({ ...palette, colors: LIGHT }).darkMode).toBe(false);
  });
});

describe('paletteKey', () => {
  const palette: Palette = { colors: LIGHT, fontFamily: 'Inter, sans-serif' };

  it('is the same for equal palettes', () => {
    expect(paletteKey(palette)).toBe(
      paletteKey({ colors: { ...LIGHT }, fontFamily: palette.fontFamily }),
    );
  });

  it('differs when one colour differs', () => {
    expect(paletteKey({ ...palette, colors: { ...LIGHT, accent: '#000000' } })).not.toBe(
      paletteKey(palette),
    );
  });

  it('differs when the font differs', () => {
    expect(paletteKey({ ...palette, fontFamily: 'serif' })).not.toBe(paletteKey(palette));
  });
});
