// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACCENT_TEXT_RULES,
  accentOffenders,
  accentUses,
  readSources,
  sourceFiles,
  type AllowedFiles,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

import { compileClasses } from '../test/compile-styles';

/**
 * A brand's accent is often too light to read as text, so accent-coloured text
 * uses `text-accent-text`, never `text-accent`. Fills, borders, rings, strokes
 * and the like (`bg-accent`, `border-accent`, ...) are not text and stay on the
 * accent. The scan and what it matches are in `@ship-it-ui/source-guards`; this
 * file says what it reads here, and checks `text-accent-text` in the stylesheet
 * this package owns. The accent focus border is checked in `globals.test.ts`.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * Files that may keep `text-accent`, each with the reason, keyed by path from
 * `src/`. Every entry here is a decorative mark, not text.
 */
const allowList: AllowedFiles = {
  'components/StatusDot/StatusDot.tsx':
    '`stateText` colours the empty dot span only to supply `currentColor` to the decorative `ship-pulse-ring` box-shadow; no label or glyph reads it.',
};

describe('accent-coloured text', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('no component outside the allow-list sets text colour from the accent', () => {
    expect(accentOffenders(readSources(srcDir, kinds), ACCENT_TEXT_RULES, allowList)).toEqual([]);
  });

  it('every allow-listed file still uses `text-accent`', () => {
    const sources = readSources(srcDir, kinds);
    for (const file of Object.keys(allowList)) {
      // A listed file that is gone reads as empty, so it fails here too.
      expect(accentUses(sources[file] ?? '', ACCENT_TEXT_RULES), file).not.toEqual([]);
    }
  });

  it('`text-accent-text` reads the accent-text colour token', async () => {
    const css = await compileClasses(['text-accent-text']);
    expect(css).toContain('color: var(--color-accent-text)');
  });
});
