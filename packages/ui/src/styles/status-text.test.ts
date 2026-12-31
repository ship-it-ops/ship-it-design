// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  readSources,
  sourceFiles,
  statusTextMismatches,
  type SourceKind,
  type StatusTextAllowList,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

import { compileClasses } from '../test/compile-styles';

/**
 * Words never read a base status role (`text-ok`, `text-warn`, `text-err`,
 * `text-info`): it is held to 3:1, for icons, glyphs and dots. Words read the
 * text role (`text-ok-text`, ...), held to 4.5:1. The scan and what it matches
 * are in `@ship-it-ui/source-guards`; this file says what it reads here, and
 * checks the text roles in the stylesheet this package owns.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/** Files that may use the base status roles, keyed by path from `src/`. */
const allowList: StatusTextAllowList = {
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

/** Each tint that carries its own text role, as `<fill> <percent>`. */
const textTints = [
  'accent 18',
  'err 15',
  'err 18',
  'info 15',
  'info 18',
  'ok 15',
  'ok 18',
  'ok 25',
  'warn 15',
  'warn 18',
  'warn 25',
];

const TINT = /bg-\[color-mix\(in_oklab,var\(--color-([a-z]+)\),transparent_(\d+)%\)\]/g;

/** The tints of the class strings that also hold the text role of the same fill. */
const tintsWithText = (source: string): string[] =>
  // Without the quotes of `content-['']`, splitting at quotes keeps each class string whole.
  source
    .replace(/-\[(['"]).*?\1\]/g, '-[]')
    .split(/['"`]/)
    .flatMap((classes) =>
      [...classes.matchAll(TINT)]
        .filter(([, fill]) => classes.split(/\s+/).includes(`text-${fill}-text`))
        .map(([, fill, transparent]) => `${fill} ${100 - Number(transparent)}`),
    );

describe('status-coloured text', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('every source file uses the base status roles exactly as its allow-list entry says', () => {
    expect(statusTextMismatches(readSources(srcDir, kinds), allowList)).toEqual([]);
  });

  it('sits only on the tints that the contrast check measures', () => {
    const found = Object.values(readSources(srcDir, kinds)).flatMap(tintsWithText);
    expect(
      [...new Set(found)].sort(),
      'The tints under status text changed: change `TEXT_ON_TINT` in `packages/tokens/src/check.ts` and the list in its test as well as this list.',
    ).toEqual(textTints);
  });

  it('each text role reads its own colour token', async () => {
    const css = await compileClasses(['text-ok-text', 'text-warn-text', 'text-err-text']);
    expect(css).toContain('color: var(--color-ok-text)');
    expect(css).toContain('color: var(--color-warn-text)');
    expect(css).toContain('color: var(--color-err-text)');
  });
});
