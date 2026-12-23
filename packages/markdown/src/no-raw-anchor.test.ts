// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { rawAnchors, readSources, sourceFiles, type SourceKind } from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * Every link a component renders goes through `Anchor` from `@ship-it-ui/ui`,
 * so an app's `LinkProvider` can route it. A JSX `<a` opening tag, or a
 * `createElement('a', ...)`, in a source file bypasses that. The scan is in
 * `@ship-it-ui/source-guards`; this file says what it reads here.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** Plain modules too: `createElement('a')` needs no JSX. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

describe('no raw anchor', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('has no raw <a> in packages/markdown/src', () => {
    expect(rawAnchors(readSources(srcDir, kinds))).toEqual([]);
  });
});
