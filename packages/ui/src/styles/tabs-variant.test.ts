// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * The `tabs-vertical:` variant switches the Tabs layout by CSS alone, so the
 * first paint is right. A variant Tailwind does not know fails silently: the
 * class generates no CSS and nothing throws, so these tests compile the real
 * stylesheet and read the output.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));

async function compileClasses(classes: readonly string[]): Promise<string> {
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

/** A class name as it appears in a CSS selector. */
const selector = (className: string) => `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;

interface StyleRule {
  selector: string;
  /** The `@media` queries around the rule, outermost first. */
  media: string[];
  declarations: string;
}

/** Every style rule in `css`, with the media queries it sits in. */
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
        const media = preludes.filter((outer) => outer.startsWith('@media'));
        rules.push({ selector: prelude, media, declarations: text.trim() });
      }
      text = '';
    } else {
      text += char;
    }
  }
  return rules;
}

describe('tabs-vertical variant', () => {
  const className = 'tabs-vertical:flex-row';
  let rules: StyleRule[] = [];

  beforeAll(async () => {
    rules = styleRules(await compileClasses([className, 'sm:hidden', 'md:hidden', 'lg:hidden']));
  });

  it.each([
    { layout: 'vertical', media: [] },
    { layout: 'vertical-sm', media: ['@media (width >= 40rem)'] },
    { layout: 'vertical-md', media: ['@media (width >= 48rem)'] },
    { layout: 'vertical-lg', media: ['@media (width >= 64rem)'] },
  ])('applies to the element\'s own data-tabs-layout="$layout"', ({ layout, media }) => {
    const attribute = `[data-tabs-layout='${layout}']`;
    const matching = rules.filter((rule) => rule.selector.includes(attribute));
    expect(matching.map((rule) => rule.media)).toEqual([media]);
    const [rule] = matching;
    // The attribute sits on the element that carries the class, not on an
    // ancestor, so a horizontal Tabs nested in a vertical one is unaffected.
    expect(rule?.selector).toBe(`${selector(className)}${attribute}`);
    expect(rule?.declarations).toContain('flex-direction: row');
  });

  it.each([
    { breakpoint: 'sm', query: '@media (width >= 40rem)' },
    { breakpoint: 'md', query: '@media (width >= 48rem)' },
    { breakpoint: 'lg', query: '@media (width >= 64rem)' },
  ])("uses Tailwind's own `$breakpoint` width", ({ breakpoint, query }) => {
    const hidden = rules.filter((rule) => rule.selector === selector(`${breakpoint}:hidden`));
    expect(hidden.map((rule) => rule.media)).toEqual([[query]]);
  });
});
