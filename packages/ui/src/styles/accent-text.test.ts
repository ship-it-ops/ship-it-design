// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { describe, expect, it } from 'vitest';

/**
 * A brand's accent is often too light to read as text, so accent-coloured text
 * uses `text-accent-text`, never `text-accent`. Fills, borders, rings, strokes
 * and the like (`bg-accent`, `border-accent`, ...) are not text and stay on the
 * accent.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = join(stylesDir, '..');

/**
 * Accent-coloured text: a `text-accent` class token, with any variant prefix or
 * opacity suffix; the same colour read through a bracket class,
 * `text-[var(--color-accent)]`; or an inline style, `color: 'var(--color-accent)'`.
 */
const textAccentForms: readonly RegExp[] = [
  /(^|[^a-z-])text-accent([^-a-z]|$)/,
  /(^|[^a-z-])text-\[var\(--color-accent\)\]/,
  /(^|[^\w-])color:\s*(['"])var\(--color-accent\)\2/,
];

/**
 * Files that may keep `text-accent`, each with the reason. Every entry here is
 * a decorative mark, not text.
 */
const allowList: readonly { file: string; reason: string }[] = [
  {
    file: 'components/StatusDot/StatusDot.tsx',
    reason:
      '`stateText` colours the empty dot span only to supply `currentColor` to the decorative `ship-pulse-ring` box-shadow; no label or glyph reads it.',
  },
];

/** Every non-test `.ts`/`.tsx` source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** `file:line` for every line of `source` that sets text colour from the accent. */
function textAccentUses(file: string, source: string): string[] {
  const found: string[] = [];
  source.split('\n').forEach((line, index) => {
    if (textAccentForms.some((pattern) => pattern.test(line))) found.push(`${file}:${index + 1}`);
  });
  return found;
}

async function compileClasses(classes: readonly string[]): Promise<string> {
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

describe('accent-coloured text', () => {
  it('reports a `text-accent` token with a variant prefix and opacity suffix', () => {
    const sample = [
      '<a className="underline">',
      '  <span className="hover:text-accent/80" />',
    ].join('\n');
    expect(textAccentUses('Sample.tsx', sample)).toEqual(['Sample.tsx:2']);
  });

  it('does not report `text-accent-text` or non-text accent classes', () => {
    const sample =
      'className="text-accent-text hover:text-accent-text/80 bg-accent border-accent ring-accent-dim"';
    expect(textAccentUses('Sample.tsx', sample)).toEqual([]);
  });

  it('reports the accent read through a bracket class or an inline style', () => {
    const sample = [
      '<span className="text-[var(--color-accent)]" />',
      '<span className="hover:text-[var(--color-accent)]" />',
      "<span style={{ color: 'var(--color-accent)' }} />",
      '<span style={{ color: "var(--color-accent)" }} />',
    ].join('\n');
    expect(textAccentUses('Sample.tsx', sample)).toEqual([
      'Sample.tsx:1',
      'Sample.tsx:2',
      'Sample.tsx:3',
      'Sample.tsx:4',
    ]);
  });

  it('does not report the accent-text colour or an accent fill read through a variable', () => {
    const sample = [
      '<span className="text-[var(--color-accent-text)]" />',
      "<span style={{ color: 'var(--color-accent-text)' }} />",
      "<span style={{ backgroundColor: 'var(--color-accent)' }} />",
      "<span style={{ borderColor: 'var(--color-accent)' }} />",
      "<path style={{ stroke: 'var(--color-accent)' }} />",
    ].join('\n');
    expect(textAccentUses('Sample.tsx', sample)).toEqual([]);
  });

  it('no component outside the allow-list sets text colour from the accent', () => {
    const allowed = new Set(allowList.map((entry) => entry.file));
    const offenders = sourceFiles(srcDir)
      .map((path) => relative(srcDir, path))
      .filter((file) => !allowed.has(file))
      .flatMap((file) => textAccentUses(file, readFileSync(join(srcDir, file), 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('every allow-listed file still uses `text-accent`', () => {
    for (const { file } of allowList) {
      expect(textAccentUses(file, readFileSync(join(srcDir, file), 'utf8'))).not.toEqual([]);
    }
  });

  it('`text-accent-text` reads the accent-text colour token', async () => {
    const css = await compileClasses(['text-accent-text']);
    expect(css).toContain('color: var(--color-accent-text)');
  });
});
