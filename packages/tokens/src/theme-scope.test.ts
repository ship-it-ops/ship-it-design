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
 * An element is `{ isRoot, theme, parent }`, where `theme` is its own
 * `data-theme` attribute. The value is the declaration with the highest
 * specificity, then the latest in source order, among the rules whose selector
 * matches the element; with none, the parent's value (custom properties
 * inherit).
 */
type Theme = 'dark' | 'light';
type El = { isRoot: boolean; theme?: Theme; parent?: El };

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

function valueOf(css: string, property: string, el: El): string | undefined {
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
  if (best) return best.value;
  return el.parent ? valueOf(css, property, el.parent) : undefined;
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
