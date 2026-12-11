// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { describe, expect, it } from 'vitest';

/**
 * Each status colour has two roles. The base role (`text-ok`, `text-warn`,
 * `text-err`, `text-info`) is for icons, glyphs and dots, held to 3:1 against
 * surfaces. The text role (`text-ok-text`, ...) is for words, held to 4.5:1. A
 * brand's success colour can be fine as a fill and too faint for words, so
 * words never read the base role.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = join(stylesDir, '..');

/** A base status role used as a text colour, with any variant prefix or opacity suffix. */
const BASE_STATUS_TEXT = /(^|[^a-z-])text-(ok|warn|err|info)(?![-a-z])/;

interface AllowEntry {
  /** How many lines of the file use a base status role as a text colour. */
  count: number;
  /** What icon, glyph or dot each use colours. */
  reason: string;
}

/** Files that may use the base status roles, keyed by path from `src/`. */
const allowList: Readonly<Record<string, AllowEntry>> = {
  'components/StatusDot/StatusDot.tsx': {
    count: 3,
    reason:
      '`stateText` (ok, warn, err) colours the empty dot span only to supply `currentColor` to the decorative `ship-pulse-ring` box-shadow; the label is `text-text-muted`.',
  },
  'components/Toast/Toast.tsx': {
    count: 4,
    reason:
      '`variantTextColor` (info, ok, warn, err) colours the variant glyph (ℹ ✓ ! ×) only; the title and description use neutral text colours.',
  },
  'patterns/Alert/Alert.tsx': {
    count: 4,
    reason:
      '`iconColorClass` (info, ok, warn, err) colours the `aria-hidden` glyph only; the title and description use neutral text colours.',
  },
  'patterns/EmptyState/EmptyState.tsx': {
    count: 3,
    reason: '`plateStyles` (ok, warn, err) colours the `aria-hidden` icon plate only.',
  },
  'patterns/ComparisonTable/ComparisonTable.tsx': {
    count: 2,
    reason:
      'The yes and no cells colour a check and a close icon; their words are screen-reader only.',
  },
  'patterns/ListingCard/ListingCard.tsx': {
    count: 1,
    reason: 'The favourite button colours its heart icon when favourited; it has no visible label.',
  },
};

/** The lines of `source` that use a base status role as a text colour. */
function baseStatusTextLines(source: string): string[] {
  return source.split('\n').filter((line) => BASE_STATUS_TEXT.test(line));
}

/**
 * One problem for every file whose number of base-role lines differs from its
 * allow-list entry. A file the allow-list does not name may have none; a listed
 * file that is missing from `sources` counts as having none.
 */
function mismatches(
  sources: Readonly<Record<string, string>>,
  allowed: Readonly<Record<string, AllowEntry>>,
): string[] {
  const files = new Set([...Object.keys(sources), ...Object.keys(allowed)]);
  const problems: string[] = [];
  for (const file of [...files].sort()) {
    const found = sources[file] === undefined ? 0 : baseStatusTextLines(sources[file]).length;
    const expected = allowed[file]?.count ?? 0;
    if (found !== expected) {
      problems.push(`${file}: ${found} base status text line(s), allow-list says ${expected}`);
    }
  }
  return problems;
}

/** Every non-test `.ts`/`.tsx` source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

async function compileClasses(classes: readonly string[]): Promise<string> {
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

describe('status-coloured text', () => {
  it('matches a base status role, with a variant prefix or an opacity suffix', () => {
    const sample = [
      '<span className="text-ok" />',
      '<span className="hover:text-err" />',
      "warn: 'text-warn/80',",
      "info: 'text-info',",
    ].join('\n');
    expect(baseStatusTextLines(sample)).toHaveLength(4);
  });

  it('does not match a text role, an on-fill role or a non-text status class', () => {
    const sample = [
      '<span className="text-ok-text" />',
      '<span className="text-err-fg" />',
      '<span className="hover:text-warn-text text-info-text" />',
      '<span className="bg-ok border-l-err" />',
    ].join('\n');
    expect(baseStatusTextLines(sample)).toEqual([]);
  });

  it('reports `text-ok` in a file that is not on the allow-list', () => {
    expect(mismatches({ 'Unlisted.tsx': '<span className="text-ok">Saved</span>' }, {})).toEqual([
      'Unlisted.tsx: 1 base status text line(s), allow-list says 0',
    ]);
  });

  it('reports a listed file with more or fewer uses than its entry', () => {
    const allowed = { 'Listed.tsx': { count: 1, reason: 'an icon' } };
    const extra = '<span className="text-ok" />\n<span className="text-err">Failed</span>';
    expect(mismatches({ 'Listed.tsx': extra }, allowed)).toEqual([
      'Listed.tsx: 2 base status text line(s), allow-list says 1',
    ]);
    expect(mismatches({ 'Listed.tsx': '<span className="text-ok-text" />' }, allowed)).toEqual([
      'Listed.tsx: 0 base status text line(s), allow-list says 1',
    ]);
    expect(mismatches({}, allowed)).toEqual([
      'Listed.tsx: 0 base status text line(s), allow-list says 1',
    ]);
  });

  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(10);
  });

  it('every source file uses the base status roles exactly as its allow-list entry says', () => {
    const sources = Object.fromEntries(
      sourceFiles(srcDir).map((path) => [relative(srcDir, path), readFileSync(path, 'utf8')]),
    );
    expect(mismatches(sources, allowList)).toEqual([]);
  });

  it('each text role reads its own colour token', async () => {
    const css = await compileClasses(['text-ok-text', 'text-warn-text', 'text-err-text']);
    expect(css).toContain('color: var(--color-ok-text)');
    expect(css).toContain('color: var(--color-warn-text)');
    expect(css).toContain('color: var(--color-err-text)');
  });
});
