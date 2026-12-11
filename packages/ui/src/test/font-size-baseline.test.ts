// @vitest-environment node
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fontSize, fontSizeMobile } from '@ship-it-ui/tokens';
import { describe, expect, it } from 'vitest';

/**
 * Records every font size each source file names, so that replacing a pixel
 * size with a type-scale utility of the same size leaves the record unchanged,
 * and a wrong swap (another size, or a lost variant prefix) fails here.
 *
 * A size is written as its variant prefixes and its pixels: `text-[12px]` is
 * `12`, `md:text-[56px]` is `md:56`, `text-m-body` is `15`.
 *
 * To rewrite the baseline from the source as it is:
 * `UPDATE_FONT_SIZE_BASELINE=1 pnpm --filter @ship-it-ui/ui exec vitest run src/test/font-size-baseline.test.ts`
 */
const testDir = dirname(fileURLToPath(import.meta.url));
const srcDir = join(testDir, '..');
const baselinePath = join(testDir, 'font-size-baseline.json');

/** Left out, because their size classes are restructured separately. Relative to `src`. */
const SKIP = new Set([
  'components/Button/Button.tsx',
  'components/Button/IconButton.tsx',
  'components/Input/Input.tsx',
  'components/Input/SearchInput.tsx',
  'components/Select/Select.tsx',
  'components/NumberInput/NumberInput.tsx',
  'components/Checkbox/Checkbox.tsx',
  'components/Radio/Radio.tsx',
  'components/Switch/Switch.tsx',
  'components/Chip/Chip.tsx',
  'components/Card/Card.tsx',
  'patterns/Topbar/Topbar.tsx',
  'patterns/Pagination/Pagination.tsx',
]);

/** `bodySm` → `body-sm`, `displayXl` → `display-xl`, `h4` → `h4`. */
const kebab = (key: string) => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** Each type-scale utility name (`body-sm`, `m-body`) and its size in pixels. */
const SCALE: ReadonlyMap<string, number> = new Map([
  ...Object.entries(fontSize).map(([key, value]) => [kebab(key), parseInt(value, 10)] as const),
  ...Object.entries(fontSizeMobile).map(
    ([key, value]) => [`m-${kebab(key)}`, parseInt(value, 10)] as const,
  ),
]);

/** A pixel font size: `text-[12px]`, with any variant prefixes before it. */
const LITERAL = /((?:[\w@[\]=-]+:)*)text-\[(\d+)px\]/g;

/** One pattern per scale utility: `text-body`, with any variant prefixes before it. */
const UTILITIES = [...SCALE].map(
  ([name, px]) => [new RegExp(`((?:[\\w@\\[\\]=-]+:)*)text-(${name})(?![\\w-])`, 'g'), px] as const,
);

/** A match counts only when it does not continue a longer name. */
const startsName = (source: string, index: number) => !/[\w-]/.test(source[index - 1] ?? '');

/** Every font size `source` names, as `prefixes` + `pixels`, sorted. */
function sizes(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(LITERAL)) {
    if (startsName(source, match.index)) found.push(`${match[1] ?? ''}${match[2] ?? ''}`);
  }
  for (const [pattern, px] of UTILITIES) {
    for (const match of source.matchAll(pattern)) {
      if (startsName(source, match.index)) found.push(`${match[1] ?? ''}${px}`);
    }
  }
  return found.sort();
}

/** Every non-test `.ts` and `.tsx` source file under `dir`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** The sizes of every scanned file that names at least one, keyed by its path under `src`. */
function record(): Record<string, string[]> {
  const files = sourceFiles(srcDir)
    .map((path) => relative(srcDir, path).split(sep).join('/'))
    .sort();
  const found: Record<string, string[]> = {};
  for (const file of files) {
    if (SKIP.has(file)) continue;
    const named = sizes(readFileSync(join(srcDir, file), 'utf8'));
    if (named.length > 0) found[file] = named;
  }
  return found;
}

describe('font size baseline', () => {
  it('reads pixel sizes and scale utilities with their variant prefixes', () => {
    const sample = [
      `'text-[12px] md:text-[56px] @sm:text-[28px]'`,
      `'text-body text-body-sm hover:text-m-body'`,
      `'context-[12px] my-text-body text-body-x text-[length:var(--x)]'`,
    ].join('\n');
    expect(sizes(sample)).toEqual(['12', '12', '13', '@sm:28', 'hover:15', 'md:56']);
  });

  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(10);
  });

  it('names the same font sizes in each file as the baseline', () => {
    const actual = record();
    if (process.env.UPDATE_FONT_SIZE_BASELINE === '1') {
      writeFileSync(baselinePath, `${JSON.stringify(actual, null, 2)}\n`);
      return;
    }
    const baseline = JSON.parse(readFileSync(baselinePath, 'utf8')) as Record<string, string[]>;
    const files = [...new Set([...Object.keys(actual), ...Object.keys(baseline)])].sort();
    const changed = files
      .filter((file) => JSON.stringify(actual[file]) !== JSON.stringify(baseline[file]))
      .map(
        (file) =>
          `${file}: baseline ${JSON.stringify(baseline[file] ?? [])}, now ${JSON.stringify(actual[file] ?? [])}`,
      );
    expect(changed).toEqual([]);
  });
});
