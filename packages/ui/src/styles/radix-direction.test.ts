// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  radixDirectionGaps,
  readSources,
  sourceFiles,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * A Radix primitive that reads the reading direction takes it from the `dir`
 * on its root, and a component here hands it the one from `useDirection()`.
 * Without it the primitive asks Radix's own direction context, which nothing
 * in this package sets, and behaves as left-to-right in a right-to-left page.
 * So this test fails on a root of a package in `READS` that has no `dir`, on
 * an import of such a package that is not `import * as Name`, which the scan
 * cannot follow to a root, and on an import of a Radix package that is in
 * neither list. The scan is in `@ship-it-ui/source-guards`; this file says
 * what it reads here.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** A root is JSX, but a plain module can pass one on or export one again. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * The packages whose root reads a direction, so every root of one is given
 * `dir`. The two menus are here because their roots hand `dir` to
 * `@radix-ui/react-menu`, which reads it.
 */
const READS = [
  'react-accordion',
  'react-context-menu',
  'react-dropdown-menu',
  'react-menubar',
  'react-navigation-menu',
  'react-radio-group',
  'react-scroll-area',
  'react-select',
  'react-slider',
  'react-tabs',
];

/**
 * Every other Radix package the source imports. A package goes in `READS`
 * instead when its installed code calls `useDirection`, or hands `dir` to a
 * Radix package that does: look again when its version changes.
 */
const IGNORES = [
  'react-alert-dialog',
  'react-avatar',
  'react-checkbox',
  'react-dialog',
  'react-focus-scope',
  'react-hover-card',
  'react-popover',
  'react-popper',
  'react-slot',
  'react-switch',
  'react-toast',
  'react-tooltip',
];

describe('radix direction', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('every direction-reading Radix root in packages/ui/src is given `dir`, and every Radix package is listed', () => {
    expect(radixDirectionGaps(readSources(srcDir, kinds), READS, IGNORES)).toEqual([]);
  });
});
