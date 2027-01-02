// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  physicalDirectionUses,
  readSources,
  sourceFiles,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * A component places things by the reading direction: `ms-2`, `pe-4`,
 * `start-0`, `border-s`, `text-start`, `paddingInlineStart`. A class or an
 * inline style key that names left or right (`ml-2`, `right-0`, `text-left`,
 * `paddingLeft`) stays on that side of a right-to-left page, and an `rtl:` or
 * `ltr:` variant also matches inside a part of the page that reads the other
 * way, so this test fails on any. The scan and what it matches are in
 * `@ship-it-ui/source-guards`; this file says what it reads here.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

describe('logical direction', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('no source file in packages/markdown/src places by left or right', () => {
    expect(physicalDirectionUses(readSources(srcDir, kinds))).toEqual([]);
  });
});
