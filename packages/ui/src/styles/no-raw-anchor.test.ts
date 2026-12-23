// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  rawAnchors,
  readSources,
  sourceFiles,
  type AllowedFiles,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * Every link a component renders goes through `Anchor`, so an app's
 * `LinkProvider` can route it. A raw JSX `<a`, or a `createElement('a', ...)`,
 * bypasses the provider and reloads the page, so this test fails on any that
 * appears outside the allow-list. The scan is in `@ship-it-ui/source-guards`;
 * this file says what it reads here.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Plain modules too: `createElement('a')` needs no JSX. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/** Files that may render a raw `<a>`, keyed by path from `src/`. */
const allowList: AllowedFiles = {
  'components/LinkProvider/LinkProvider.tsx': 'The one file that must render the plain element.',
};

describe('no raw anchors', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('no component in packages/ui/src renders a raw <a> outside LinkProvider.tsx', () => {
    expect(rawAnchors(readSources(srcDir, kinds), allowList)).toEqual([]);
  });
});
