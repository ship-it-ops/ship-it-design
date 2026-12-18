// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  allowedFontSizeLiterals,
  fontSizeLiteralsByFile,
  readSources,
  type FontSizeAllowList,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * Font sizes come from the type scale or, for a control, from a density
 * variable, so a consumer that overrides `typography.fontSize` reaches every
 * component. A literal (`text-[12px]`, `text-sm`) bypasses the scale and may
 * stay only where `ALLOWED` lists it. The scan and what it matches are in
 * `@ship-it-ui/source-guards`; this file says what it reads here.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * Each font-size literal a source file may hold, keyed by its path under `src`.
 * No literal is allowed in this package, so the list is empty.
 */
const ALLOWED: FontSizeAllowList = {};

describe('font size literals', () => {
  it('every font-size literal in a component is allowed, and every allowed one is still there', () => {
    expect(fontSizeLiteralsByFile(readSources(srcDir, kinds))).toEqual(
      allowedFontSizeLiterals(ALLOWED),
    );
  });
});
