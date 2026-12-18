import { describe, expect, it } from 'vitest';

import {
  allowedFontSizeLiterals,
  fontSizeLiterals,
  fontSizeLiteralsByFile,
} from './font-size-literals';

describe('font size literals', () => {
  it.each([
    ['text-[12px]', 'text-[12px]'],
    ['md:text-[0.75rem]', 'text-[0.75rem]'],
    ['text-[var(--x)]', 'text-[var(--x)]'],
    ['text-(--x)', 'text-(--x)'],
    ['text-lg', 'text-lg'],
    ['md:text-sm', 'text-sm'],
    ['text-[length:12px]', 'text-[length:12px]'],
    ['text-[clamp(1rem,2vw,2rem)]', 'text-[clamp(1rem,2vw,2rem)]'],
    ['text-[calc(1rem+2px)]', 'text-[calc(1rem+2px)]'],
  ])('reports `%s`', (utility, literal) => {
    expect(fontSizeLiterals(`<div className="p-2 ${utility} font-mono" />`)).toEqual([literal]);
  });

  it.each([
    'text-[length:var(--x)]',
    'text-(length:--x)',
    'text-body-sm',
    'text-text-dim',
    'text-[color:var(--x)]',
    'text-large-title',
    'text-body-lg',
    'text-text',
    'text-[oklch(0.5_0.1_200)]',
    'text-[color-mix(in_oklab,red,blue)]',
  ])('ignores `%s`', (utility) => {
    expect(fontSizeLiterals(`<div className="p-2 ${utility} font-mono" />`)).toEqual([]);
  });

  it('ignores comment lines', () => {
    const sample = [
      ` * <Heading className="text-[18px] font-semibold">`,
      `// was text-[12px]`,
      `/* text-(--x) */`,
    ].join('\n');
    expect(fontSizeLiterals(sample)).toEqual([]);
  });

  it('lists the literals of each file in sorted order, and leaves out a file with none', () => {
    const sources = {
      'NavBar.tsx': [
        '<span className="text-[18px]" />',
        '<span className="text-[10px]" />',
        '<span className="text-[10px] text-body-sm" />',
      ].join('\n'),
      'Plain.tsx': '<span className="text-body-sm text-text-dim" />',
      'ui/FAB.tsx': "const size = 'text-lg';",
    };
    expect(fontSizeLiteralsByFile(sources)).toEqual({
      'NavBar.tsx': ['text-[10px]', 'text-[10px]', 'text-[18px]'],
      'ui/FAB.tsx': ['text-lg'],
    });
  });

  it('lists the allowed literals of each file in sorted order, a repeated one once for each use', () => {
    expect(
      allowedFontSizeLiterals({
        'NavBar.tsx': [
          { literal: 'text-[18px]', reason: 'icon glyph' },
          { literal: 'text-[10px]', reason: 'icon glyph' },
          { literal: 'text-[10px]', reason: 'icon glyph' },
        ],
        'ui/FAB.tsx': [{ literal: 'text-lg', reason: 'icon slot' }],
      }),
    ).toEqual({
      'NavBar.tsx': ['text-[10px]', 'text-[10px]', 'text-[18px]'],
      'ui/FAB.tsx': ['text-lg'],
    });
  });

  it('a literal that is not allowed, and an allowed one that is gone, both make the two lists differ', () => {
    const allowed = allowedFontSizeLiterals({
      'Hero.tsx': [{ literal: 'text-[44px]', reason: 'off the scale' }],
    });
    const asAllowed = { 'Hero.tsx': '<h1 className="text-[44px]" />' };
    expect(fontSizeLiteralsByFile(asAllowed)).toEqual(allowed);

    const extra = { ...asAllowed, 'New.tsx': '<p className="text-[13px]" />' };
    expect(fontSizeLiteralsByFile(extra)).not.toEqual(allowed);

    const gone = { 'Hero.tsx': '<h1 className="text-display" />' };
    expect(fontSizeLiteralsByFile(gone)).not.toEqual(allowed);
  });
});
