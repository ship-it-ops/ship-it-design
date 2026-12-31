// @vitest-environment node
import { fontSize } from '@ship-it-ui/tokens';
import { beforeAll, describe, expect, it } from 'vitest';

import { compileClasses, styleCompiler } from '../test/compile-styles';

/**
 * These tests compile the real stylesheet with Tailwind, because a class that
 * Tailwind does not recognise fails silently: it generates no CSS and nothing
 * throws. jsdom cannot see that; only the compiled output can.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */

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

describe('a line height set for one type step', () => {
  // What `shipit build-tokens` writes for `lineHeight: { body: 1.6 }`.
  const generated = `
:root {
  --line-height-body: 1.6;
}

@theme inline {
  --text-body--line-height: var(--line-height-body);
}
`;
  const lineHeight = 'line-height: var(--tw-leading, var(--line-height-body))';
  let css = '';

  beforeAll(async () => {
    const compiler = await styleCompiler(generated);
    css = compiler.build(['text-body', 'md:text-body', 'text-h1', 'leading-tight']);
  });

  it('is used by the class of that step, with and without a breakpoint', () => {
    expect(css).toContain('--line-height-body: 1.6;');
    expect(ruleFor(css, 'text-body')).toContain('font-size: var(--font-size-body)');
    expect(ruleFor(css, 'text-body')).toContain(lineHeight);
    expect(ruleFor(css, 'md:text-body')).toContain(lineHeight);
  });

  it('leaves the other steps without a line height', () => {
    expect(ruleFor(css, 'text-h1')).toContain('font-size: var(--font-size-h1)');
    expect(ruleFor(css, 'text-h1')).not.toContain('line-height');
  });

  it('gives way to a `leading-*` class, which sets `--tw-leading`', () => {
    expect(ruleFor(css, 'leading-tight')).toMatch(/--tw-leading: \S+;/);
  });
});
