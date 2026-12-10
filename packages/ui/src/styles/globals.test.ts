// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { zIndex } from '@ship-it-ui/tokens';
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
const srcDir = join(stylesDir, '..');

async function compileClasses(classes: readonly string[]): Promise<string> {
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

/** Every non-test component source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (name.endsWith('.tsx') && !name.endsWith('.test.tsx')) found.push(path);
  }
  return found;
}

/** A class name as it appears in a CSS selector. */
const selector = (className: string) => `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;

/** The rule Tailwind emitted for `className`, or `''` when it emitted none. */
function ruleFor(css: string, className: string): string {
  const start = css.indexOf(`${selector(className)} {`);
  return start === -1 ? '' : css.slice(start, css.indexOf('}', start) + 1);
}

describe('z-index layers', () => {
  const layers = Object.keys(zIndex);
  let css = '';

  beforeAll(async () => {
    css = await compileClasses(layers.map((layer) => `z-${layer}`));
  });

  it.each(layers)('`z-%s` sets z-index from its token', (layer) => {
    expect(ruleFor(css, `z-${layer}`)).toContain(`z-index: var(--z-${layer})`);
  });

  it('every z-index class used by a component generates CSS', async () => {
    const used = new Map<string, string>();
    for (const file of sourceFiles(srcDir)) {
      const source = readFileSync(file, 'utf8');
      for (const match of source.matchAll(/(?<![\w-])z-(?:\[[^\]\s]+\]|[a-z0-9]+)(?![\w-])/g)) {
        // `z-index` is the CSS property named in a comment or a style object.
        if (match[0] !== 'z-index') used.set(match[0], relative(srcDir, file));
      }
    }
    const compiled = await compileClasses([...used.keys()]);
    const silent = [...used].filter(([className]) => ruleFor(compiled, className) === '');
    expect(silent.map(([className, file]) => `${className} (${file})`)).toEqual([]);
  });
});

describe('focus ring', () => {
  it('`ring-focus-ring` reads the focus-ring colour token', async () => {
    const css = await compileClasses(['ring-focus-ring']);
    expect(ruleFor(css, 'ring-focus-ring')).toContain('--tw-ring-color: var(--color-focus-ring)');
  });

  /**
   * `accent-dim` is the accent at about 12% opacity: a halo, far below the 3:1
   * a focus indicator needs against the page (WCAG 1.4.11). It may only
   * decorate a control whose border also turns accent on focus, so the border
   * is the indicator. Anywhere else the ring is the only indicator and must be
   * `ring-focus-ring`.
   */
  it('no component uses the dim halo as its only focus indicator', () => {
    const offenders: string[] = [];
    for (const file of sourceFiles(srcDir)) {
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          for (const match of line.matchAll(/(focus(?:-visible|-within)?):ring-accent-dim/g)) {
            const state = match[1];
            const borderCarriesIt =
              line.includes(`${state}:border-accent`) || line.includes(`${state}:border-err`);
            if (!borderCarriesIt) offenders.push(`${relative(srcDir, file)}:${index + 1}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });
});
