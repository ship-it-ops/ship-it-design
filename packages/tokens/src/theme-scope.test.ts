import { describe, expect, it } from 'vitest';

import { colorSemanticDark, colorSemanticLight } from './color';
import type { ShipItConfig } from './config';
import { buildTokenCss } from './emit-css';
import { emitSparseOverrideCss } from './emit-sparse';

/**
 * A small cascade model, test-only, for the selectors the token emitters write.
 * It answers one question: what value does a custom property have on an
 * element, given the default tokens and a consumer's override file?
 *
 * An element is `{ isRoot, theme, density, parent }`, where `theme` and
 * `density` are its own `data-theme` and `data-density` attributes. The value
 * is the declaration with the highest specificity, then the latest in source
 * order, among the rules whose selector matches the element; with none, the
 * parent's value (custom properties inherit). `@media` blocks are skipped, so
 * `data-density='auto'` behaves here as it does on a fine pointer.
 */
type Theme = 'dark' | 'light';
type El = {
  isRoot: boolean;
  theme?: Theme;
  density?: 'comfortable' | 'touch' | 'auto';
  parent?: El;
};

type Rule = { selectors: string[]; declarations: Map<string, string> };

/** Each supported selector, its test and its specificity (b column only). */
const SELECTORS: Record<string, { matches: (el: El) => boolean; specificity: number }> = {
  ':root': { matches: (el) => el.isRoot, specificity: 10 },
  "[data-theme='dark']": { matches: (el) => el.theme === 'dark', specificity: 10 },
  "[data-theme='light']": { matches: (el) => el.theme === 'light', specificity: 10 },
  ":root:not([data-theme='light'])": {
    matches: (el) => el.isRoot && el.theme !== 'light',
    specificity: 20,
  },
  "[data-density='comfortable']": {
    matches: (el) => el.density === 'comfortable',
    specificity: 10,
  },
  "[data-density='auto']": { matches: (el) => el.density === 'auto', specificity: 10 },
  "[data-density='touch']": { matches: (el) => el.density === 'touch', specificity: 10 },
  ":root[data-density='touch']": {
    matches: (el) => el.isRoot && el.density === 'touch',
    specificity: 20,
  },
};

/** Top-level style rules in source order. At-rules (`@media`) are skipped. */
function parseRules(css: string): Rule[] {
  const source = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules: Rule[] = [];
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf('{', i);
    if (open === -1) break;
    const prelude = source.slice(i, open).trim();
    if (prelude.startsWith('@')) {
      // Skip to the matching close brace of the at-rule.
      let depth = 1;
      let j = open + 1;
      while (depth > 0 && j < source.length) {
        if (source[j] === '{') depth++;
        else if (source[j] === '}') depth--;
        j++;
      }
      i = j;
      continue;
    }
    const close = source.indexOf('}', open);
    const selectors = prelude.split(',').map((s) => s.trim());
    for (const selector of selectors) {
      if (!(selector in SELECTORS)) throw new Error(`Unsupported selector: ${selector}`);
    }
    const declarations = new Map<string, string>();
    for (const declaration of source.slice(open + 1, close).split(';')) {
      const colon = declaration.indexOf(':');
      if (colon === -1) continue;
      declarations.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim());
    }
    rules.push({ selectors, declarations });
    i = close + 1;
  }
  return rules;
}

/** The winning declaration among the rules that match the element itself. */
function ownValueOf(css: string, property: string, el: El): string | undefined {
  let best: { specificity: number; order: number; value: string } | undefined;
  parseRules(css).forEach((rule, order) => {
    const value = rule.declarations.get(property);
    if (value === undefined) return;
    const specificities = rule.selectors
      .filter((selector) => SELECTORS[selector]!.matches(el))
      .map((selector) => SELECTORS[selector]!.specificity);
    if (specificities.length === 0) return;
    const specificity = Math.max(...specificities);
    if (
      !best ||
      specificity > best.specificity ||
      (specificity === best.specificity && order > best.order)
    ) {
      best = { specificity, order, value };
    }
  });
  return best?.value;
}

function valueOf(css: string, property: string, el: El): string | undefined {
  const own = ownValueOf(css, property, el);
  if (own !== undefined) return own;
  return el.parent ? valueOf(css, property, el.parent) : undefined;
}

/**
 * The value a custom property computes to on an element. Finds the nearest
 * element, itself or an ancestor, that has a declaration of its own for the
 * property, and replaces each `var(--name)` or `var(--name, fallback)` in that
 * declaration with the resolved `--name` on that same element, or with the
 * resolved fallback when nothing gives `--name` a value. Undefined when nothing
 * gives the property a value.
 */
function resolvedValue(css: string, property: string, el: El): string | undefined {
  for (let at: El | undefined = el; at; at = at.parent) {
    const declared = ownValueOf(css, property, at);
    if (declared !== undefined) return substituteVars(css, declared, at);
  }
  return undefined;
}

function substituteVars(css: string, value: string, el: El): string | undefined {
  let out = '';
  let i = 0;
  for (let start = value.indexOf('var(', i); start !== -1; start = value.indexOf('var(', i)) {
    // Find the closing parenthesis and the first comma at the top level of this var().
    let depth = 1;
    let comma = -1;
    let close = start + 'var('.length;
    for (; depth > 0; close++) {
      if (close >= value.length) throw new Error(`Unbalanced var() in: ${value}`);
      const char = value[close];
      if (char === '(') depth++;
      else if (char === ')') depth--;
      else if (char === ',' && depth === 1 && comma === -1) comma = close;
    }
    close--; // the loop stepped past the closing parenthesis
    const name = value.slice(start + 'var('.length, comma === -1 ? close : comma).trim();
    const fallback = comma === -1 ? undefined : value.slice(comma + 1, close).trim();
    const replacement =
      resolvedValue(css, name, el) ??
      (fallback === undefined ? undefined : substituteVars(css, fallback, el));
    if (replacement === undefined) return undefined;
    out += value.slice(i, start) + replacement;
    i = close + 1;
  }
  return out + value.slice(i);
}

const DARK_PANEL = '#0d0f14';
const config: ShipItConfig = { color: { dark: { panel: DARK_PANEL } } };
/** Stands in for the radius override a later task emits on `:root`. */
const RADIUS_OVERRIDE = ':root { --radius-md: 12px; }\n';

const stylesheet = (overrides: string) => buildTokenCss() + '\n' + overrides;
const css = stylesheet(emitSparseOverrideCss(config) + RADIUS_OVERRIDE);

const lightRoot: El = { isRoot: true, theme: 'light' };
const darkRoot: El = { isRoot: true, theme: 'dark' };
const bareRoot: El = { isRoot: true };

describe('theme scopes', () => {
  it('a light root ignores a dark-only override', () => {
    expect(valueOf(css, '--color-panel', lightRoot)).toBe(colorSemanticLight.panel);
  });

  it('a dark scope inside a light root gets the dark override', () => {
    const scope: El = { isRoot: false, theme: 'dark', parent: lightRoot };
    expect(valueOf(css, '--color-panel', scope)).toBe(DARK_PANEL);
    expect(valueOf(css, '--color-bg', scope)).toBe(colorSemanticDark.bg);
  });

  it('a dark root gets the dark override, with or without the attribute', () => {
    expect(valueOf(css, '--color-panel', darkRoot)).toBe(DARK_PANEL);
    expect(valueOf(css, '--color-panel', bareRoot)).toBe(DARK_PANEL);
  });

  it('a light scope inside a dark root gets light values', () => {
    for (const root of [darkRoot, bareRoot]) {
      const scope: El = { isRoot: false, theme: 'light', parent: root };
      expect(valueOf(css, '--color-panel', scope)).toBe(colorSemanticLight.panel);
      expect(valueOf(css, '--color-bg', scope)).toBe(colorSemanticLight.bg);
    }
  });

  it('a radius override keeps its value inside a dark scope', () => {
    for (const root of [lightRoot, darkRoot]) {
      const scope: El = { isRoot: false, theme: 'dark', parent: root };
      const child: El = { isRoot: false, parent: scope };
      expect(valueOf(css, '--radius-md', scope)).toBe('12px');
      expect(valueOf(css, '--radius-md', child)).toBe('12px');
    }
  });

  it('can fail: dark overrides under a bare :root leak into a light root', () => {
    const sparse = emitSparseOverrideCss(config);
    const darkSelector = ":root:not([data-theme='light']),\n[data-theme='dark'] {";
    expect(sparse).toContain(darkSelector);
    const old = stylesheet(sparse.replace(darkSelector, ':root {'));
    expect(valueOf(old, '--color-panel', lightRoot)).toBe(DARK_PANEL);
    expect(valueOf(old, '--color-panel', lightRoot)).not.toBe(colorSemanticLight.panel);
  });
});

describe('density scopes', () => {
  const COMFORTABLE = 'var(--density-comfortable-control-h-md, 32px)';
  const TOUCH = 'var(--density-touch-control-h-md, var(--touch-min))';
  const defaults = stylesheet('');
  const comfortableRoot: El = { isRoot: true, density: 'comfortable' };
  const touchRoot: El = { isRoot: true, density: 'touch' };

  it('a bare root gets the comfortable value', () => {
    expect(valueOf(defaults, '--control-h-md', bareRoot)).toBe(COMFORTABLE);
  });

  it('a touch region inside a comfortable root gets the touch value', () => {
    for (const root of [bareRoot, comfortableRoot]) {
      const region: El = { isRoot: false, density: 'touch', parent: root };
      expect(valueOf(defaults, '--control-h-md', region)).toBe(TOUCH);
    }
  });

  it('a comfortable region inside a touch root gets the comfortable value', () => {
    expect(valueOf(defaults, '--control-h-md', touchRoot)).toBe(TOUCH);
    const region: El = { isRoot: false, density: 'comfortable', parent: touchRoot };
    expect(valueOf(defaults, '--control-h-md', region)).toBe(COMFORTABLE);
  });

  it('an auto region inside a touch root gets the comfortable value outside the media rule', () => {
    const region: El = { isRoot: false, density: 'auto', parent: touchRoot };
    expect(valueOf(defaults, '--control-h-md', region)).toBe(COMFORTABLE);
  });

  it('a later bare :root rule does not win on a touch root', () => {
    const later = stylesheet(':root { --control-h-md: 36px; }\n');
    expect(valueOf(later, '--control-h-md', touchRoot)).toBe(TOUCH);
    expect(valueOf(later, '--control-h-md', bareRoot)).toBe('36px');
  });

  it('a default that aliases another token follows an override on the scoped element', () => {
    const regional = stylesheet("[data-density='comfortable'] { --radius-md: 4px; }\n");
    const region: El = { isRoot: false, density: 'comfortable', parent: bareRoot };
    expect(resolvedValue(regional, '--control-radius-md', region)).toBe('4px');
    expect(resolvedValue(regional, '--control-radius-md', bareRoot)).toBe('8px');
  });

  it('a source variable set on the root reaches a nested scope', () => {
    const sourced = stylesheet(':root { --density-touch-control-h-md: 48px; }\n');
    const region: El = { isRoot: false, density: 'touch', parent: bareRoot };
    expect(resolvedValue(sourced, '--control-h-md', region)).toBe('48px');
    expect(resolvedValue(sourced, '--control-h-md', bareRoot)).toBe('32px');
  });
});
