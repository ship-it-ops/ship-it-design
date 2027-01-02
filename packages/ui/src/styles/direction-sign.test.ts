// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';

import { compileClasses } from '../test/compile-styles';
import { FLIP_IN_RTL } from '../utils/direction';

/**
 * `--ship-dir` is the reading direction as a number: `1` left-to-right, `-1`
 * right-to-left. These tests compile the real stylesheet and read the output,
 * because a class Tailwind does not know generates no CSS and throws nothing.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */

/** Mirrors a glyph in a right-to-left region. `FLIP_IN_RTL` holds the same class. */
const GLYPH_MIRROR = 'scale-x-[var(--ship-dir,1)]';
/** A quarter turn, the other way in a right-to-left region. */
const QUARTER_TURN = 'rotate-[calc(-90deg*var(--ship-dir,1))]';

/** A class name as it appears in a CSS selector. */
const selector = (className: string) => `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;

interface StyleRule {
  /** The selectors of the rule, one for each part of its comma-separated list. */
  selectors: string[];
  declarations: string;
}

/** Every style rule in `css`, in the order of the output. */
function styleRules(css: string): StyleRule[] {
  const rules: StyleRule[] = [];
  const preludes: string[] = [];
  let text = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      // A statement before the block (`@layer a, b;`) is not part of its prelude.
      preludes.push(text.slice(text.lastIndexOf(';') + 1).trim());
      text = '';
    } else if (char === '}') {
      const prelude = preludes.pop() ?? '';
      if (!prelude.startsWith('@')) {
        // An escaped comma is part of a class name, as in `.scale-x-\[var\(--ship-dir\,1\)\]`.
        const selectors = prelude.split(/(?<!\\),/).map((part) => part.trim());
        rules.push({ selectors, declarations: text.trim() });
      }
      text = '';
    } else {
      text += char;
    }
  }
  return rules;
}

/** The value a rule gives `--ship-dir`, or `undefined` when it does not set it. */
function sign(rule: StyleRule): string | undefined {
  return /(?:^|;)\s*--ship-dir:\s*([^;]+)/.exec(rule.declarations)?.[1]?.trim();
}

describe('the direction sign', () => {
  let rules: StyleRule[] = [];

  beforeAll(async () => {
    rules = styleRules(await compileClasses([GLYPH_MIRROR, QUARTER_TURN]));
  });

  /** The rules that set `--ship-dir`, in the order of the output. */
  const signRules = () => rules.filter((rule) => sign(rule) !== undefined);

  it("declares --ship-dir: 1 for :root and [dir='ltr']", () => {
    const positive = signRules().filter((rule) => sign(rule) === '1');
    expect(positive.map((rule) => rule.selectors)).toEqual([[':root', "[dir='ltr']"]]);
  });

  it("declares --ship-dir: -1 for [dir='rtl']", () => {
    const negative = signRules().filter((rule) => sign(rule) === '-1');
    expect(negative.map((rule) => rule.selectors)).toEqual([["[dir='rtl']"]]);
  });

  it('declares it nowhere else, and right-to-left last, so <html dir="rtl"> ends at -1', () => {
    // `:root` and `[dir='rtl']` weigh the same, so on `<html dir="rtl">` the later rule wins.
    expect(signRules().map(sign)).toEqual(['1', '-1']);
  });

  it.each([
    {
      name: 'the glyph mirror',
      className: GLYPH_MIRROR,
      declaration: '--tw-scale-x:var(--ship-dir,1)',
    },
    {
      name: 'the quarter turn',
      className: QUARTER_TURN,
      declaration: 'rotate:calc(-90deg*var(--ship-dir,1))',
    },
  ])('generates a rule for $name: $className', ({ className, declaration }) => {
    const matching = rules.filter((rule) => rule.selectors.includes(selector(className)));
    expect(matching).toHaveLength(1);
    expect(matching[0]?.declarations.replace(/\s/g, '')).toContain(declaration);
  });

  it('gives FLIP_IN_RTL the class of the glyph mirror', () => {
    expect(FLIP_IN_RTL).toBe(GLYPH_MIRROR);
  });
});
