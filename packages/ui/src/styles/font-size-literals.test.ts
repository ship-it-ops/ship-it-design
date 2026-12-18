// @vitest-environment node
import { dirname, join } from 'node:path';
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
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * Each font-size literal a source file may hold, keyed by its path under `src`.
 * An `icon glyph` is a fixed symbol (a caret, `×`, `✓`); an `icon slot` sizes
 * an icon or glyph the caller passes in; `off the scale` is text at a size the
 * type scale does not have.
 */
const ALLOWED: FontSizeAllowList = {
  'components/Button/FAB.tsx': [{ literal: 'text-lg', reason: 'icon slot' }],
  'components/Card/StatCard.tsx': [
    { literal: 'text-[14px]', reason: 'icon slot' },
    { literal: 'text-[26px]', reason: 'off the scale' },
  ],
  'components/ContextMenu/ContextMenu.tsx': [{ literal: 'text-[12px]', reason: 'icon slot' }],
  'components/DropdownMenu/DropdownMenu.tsx': [{ literal: 'text-[12px]', reason: 'icon slot' }],
  'components/OTP/OTP.tsx': [{ literal: 'text-[20px]', reason: 'off the scale' }],
  'components/Select/Select.tsx': [{ literal: 'text-[11px]', reason: 'icon glyph' }],
  'patterns/Alert/Alert.tsx': [{ literal: 'text-[14px]', reason: 'icon slot' }],
  'patterns/CommandPalette/CommandPalette.tsx': [{ literal: 'text-[12px]', reason: 'icon slot' }],
  'patterns/Dropzone/Dropzone.tsx': [{ literal: 'text-[28px]', reason: 'icon slot' }],
  'patterns/EmptyState/EmptyState.tsx': [{ literal: 'text-[22px]', reason: 'icon slot' }],
  'patterns/FileChip/FileChip.tsx': [
    { literal: 'text-[9px]', reason: 'off the scale' },
    { literal: 'text-[14px]', reason: 'icon glyph' },
  ],
  'patterns/FilterPanel/FilterPanel.tsx': [{ literal: 'text-[10px]', reason: 'icon glyph' }],
  'patterns/ListingDetail/ListingDetail.tsx': [{ literal: 'text-[20px]', reason: 'off the scale' }],
  'patterns/NavBar/NavBar.tsx': [
    { literal: 'text-[18px]', reason: 'icon glyph' },
    { literal: 'text-[10px]', reason: 'icon glyph' },
    { literal: 'text-[10px]', reason: 'icon glyph' },
  ],
  'patterns/Sidebar/Sidebar.tsx': [{ literal: 'text-[10px]', reason: 'icon glyph' }],
  'patterns/TabBar/TabBar.tsx': [{ literal: 'text-[9px]', reason: 'off the scale' }],
  'patterns/Timeline/ActivityTimeline.tsx': [{ literal: 'text-[12px]', reason: 'icon slot' }],
  'patterns/Tree/Tree.tsx': [
    { literal: 'text-[10px]', reason: 'icon glyph' },
    { literal: 'text-[12px]', reason: 'icon slot' },
  ],
};

describe('font size literals', () => {
  it('every font-size literal in a component is allowed, and every allowed one is still there', () => {
    expect(fontSizeLiteralsByFile(readSources(srcDir, kinds))).toEqual(
      allowedFontSizeLiterals(ALLOWED),
    );
  });
});
