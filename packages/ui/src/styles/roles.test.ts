// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * The role tokens (`primary`, `onPrimary`, `info`, `infoFg`, `infoText`, and
 * the `heading` font family) only reach components through the `@theme inline`
 * bridge in `globals.base.css`. A class Tailwind does not know generates no CSS
 * and no error, so these tests compile the real stylesheet and look for each
 * rule.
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

/** The rule Tailwind emitted for `className`, or `''` when it emitted none. */
function ruleFor(css: string, className: string): string {
  const start = css.indexOf(`${selector(className)} {`);
  return start === -1 ? '' : css.slice(start, css.indexOf('}', start) + 1);
}

/** Each role utility and the variable its rule must read. */
const roleClasses: ReadonlyArray<readonly [className: string, variable: string]> = [
  ['bg-primary', 'var(--color-primary)'],
  ['text-on-primary', 'var(--color-on-primary)'],
  ['border-primary', 'var(--color-primary)'],
  ['ring-primary', 'var(--color-primary)'],
  ['bg-info', 'var(--color-info)'],
  ['text-info', 'var(--color-info)'],
  ['text-info-fg', 'var(--color-info-fg)'],
  ['text-info-text', 'var(--color-info-text)'],
  ['font-heading', 'var(--font-family-heading)'],
];

describe('role utilities', () => {
  let css = '';

  beforeAll(async () => {
    css = await compileClasses([...roleClasses.map(([className]) => className), 'bg-primaryy']);
  });

  it.each(roleClasses)('`%s` reads `%s`', (className, variable) => {
    const rule = ruleFor(css, className);
    expect(rule).not.toBe('');
    expect(rule).toContain(variable);
  });

  it('an unknown role class generates no rule', () => {
    expect(ruleFor(css, 'bg-primaryy')).toBe('');
  });
});
