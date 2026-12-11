// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fontSize } from '@ship-it-ui/tokens';
import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * These tests compile the real stylesheet with Tailwind, because a class that
 * Tailwind does not recognise fails silently: it generates no CSS and nothing
 * throws. jsdom cannot see that; only the compiled output can.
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

/** `bodySm` → `body-sm`, `displayXl` → `display-xl`, `h4` → `h4`. */
const kebab = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

describe('type scale', () => {
  const steps = Object.keys(fontSize).map(kebab);
  let css = '';

  beforeAll(async () => {
    css = await compileClasses(steps.map((step) => `text-${step}`));
  });

  it.each(steps)('`text-%s` sets the font size from its token and no line height', (step) => {
    const rule = ruleFor(css, `text-${step}`);
    expect(rule).toContain(`font-size: var(--font-size-${step})`);
    expect(rule).not.toContain('line-height');
  });

  it('has the caption, small body and title steps', () => {
    expect(fontSize).toMatchObject({
      caption: '11px',
      bodySm: '12px',
      titleSm: '14px',
      title: '16px',
    });
  });
});
