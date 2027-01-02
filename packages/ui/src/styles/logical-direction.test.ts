// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  physicalDirectionUses,
  readSources,
  sourceFiles,
  type PhysicalDirectionAllowList,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * A component places things by the reading direction: `ms-2`, `pe-4`,
 * `start-0`, `border-s`, `text-start`, `paddingInlineStart`. A class or an
 * inline style key that names left or right (`ml-2`, `right-0`, `text-left`,
 * `paddingLeft`) stays on that side of a right-to-left page, and an `rtl:` or
 * `ltr:` variant also matches inside a part of the page that reads the other
 * way, so this test fails on any that `ALLOWED` does not list. The scan and
 * what it matches are in `@ship-it-ui/source-guards`; this file says what it
 * reads here.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * The left and right tokens a source file may hold, keyed by its path from
 * `src/`. Each is physical because the thing it places is.
 */
const ALLOWED: PhysicalDirectionAllowList = {
  'components/Dialog/Drawer.tsx': {
    tokens: ['left-0', 'right-0', 'border-l', 'border-r'],
    reason:
      'The classes of `side="left"`, `side="right"` and `side="bottom"`. Those values name a side of the screen; `start` and `end` are the ones that follow the reading direction. The bottom sheet spans the full width.',
  },
  'components/Switch/Switch.tsx': {
    tokens: ['left-[1px]'],
    reason:
      'The thumb sits in a track that is mirrored whole in right-to-left, so a logical side would turn the thumb around a second time.',
  },
  'patterns/ComparisonTable/ComparisonTable.tsx': {
    tokens: ['text-left'],
    reason: 'The class of `headerAlign="left"`, which always means that side.',
  },
  'patterns/DataTable/DataTable.tsx': {
    tokens: ['text-left', 'text-right', 'ml-auto', 'mr-auto'],
    reason:
      'The classes of `align: "left"` and `align: "right"` on a column, for its cells and for its placeholder bars. Those values always mean that side.',
  },
  'utils/cn.ts': {
    tokens: ['rounded-l', 'rounded-r', 'rounded-tl', 'rounded-tr', 'rounded-bl', 'rounded-br'],
    reason:
      'The names of tailwind-merge class groups in `conflictingClassGroups`, which tell `cn()` that a left or right corner class and its start or end twin are one slot. They are not classes on an element.',
  },
};

describe('logical direction', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('no source file in packages/ui/src places by left or right, apart from the allowed tokens', () => {
    expect(physicalDirectionUses(readSources(srcDir, kinds), ALLOWED)).toEqual([]);
  });
});
