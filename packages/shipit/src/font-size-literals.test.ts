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
 * An `icon glyph` is a fixed symbol (a caret, `✦`, a quotation mark); an
 * `icon slot` sizes an icon or glyph the caller passes in or the component
 * looks up; `off the scale` is text at a size the type scale does not have.
 */
const ALLOWED: FontSizeAllowList = {
  'ai/AskBar.tsx': [
    { literal: 'text-[18px]', reason: 'icon glyph' },
    { literal: 'text-[16px]', reason: 'icon glyph' },
  ],
  'ai/CopilotMessage.tsx': [{ literal: 'text-[11px]', reason: 'icon glyph' }],
  'ai/ReasoningBlock.tsx': [{ literal: 'text-[11px]', reason: 'icon glyph' }],
  'data/ConnectorCard.tsx': [{ literal: 'text-[16px]', reason: 'icon slot' }],
  'entity/EntityCard.tsx': [{ literal: 'text-[20px]', reason: 'icon slot' }],
  'graph/GraphInspector.tsx': [{ literal: 'text-[17px]', reason: 'off the scale' }],
  'marketing/FeatureGrid.tsx': [{ literal: 'text-[22px]', reason: 'icon slot' }],
  'marketing/Hero.tsx': [
    { literal: 'text-[44px]', reason: 'off the scale' },
    { literal: 'text-[17px]', reason: 'off the scale' },
  ],
  'marketing/Testimonial.tsx': [{ literal: 'text-[40px]', reason: 'icon glyph' }],
};

describe('font size literals', () => {
  it('every font-size literal in a component is allowed, and every allowed one is still there', () => {
    expect(fontSizeLiteralsByFile(readSources(srcDir, kinds))).toEqual(
      allowedFontSizeLiterals(ALLOWED),
    );
  });
});
