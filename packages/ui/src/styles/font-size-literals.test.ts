// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Font sizes come from the type scale (`text-caption`, `text-body-sm`, …) or,
 * for a control, from a density variable (`text-[length:var(--control-text-md)]`),
 * so a consumer that overrides `typography.fontSize` reaches every component.
 * A literal bypasses the scale: a bracket length (`text-[12px]`,
 * `text-[length:12px]`), a CSS function (`text-[clamp(1rem,2vw,2rem)]`) or one
 * of Tailwind's named sizes (`text-sm`, `text-lg`). One stays only for an icon
 * or for a size the scale does not have, and each is listed in `ALLOWED` with
 * its reason. A variable read without `length:` (`text-[var(--x)]`,
 * `text-(--x)`) compiles to a colour, not a size, so it is never allowed.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

type Reason = 'icon glyph' | 'icon slot' | 'off the scale';

/**
 * Each font-size literal a source file may hold, keyed by its path under `src`.
 * An `icon glyph` is a fixed symbol (a caret, `×`, `✓`); an `icon slot` sizes
 * an icon or glyph the caller passes in; `off the scale` is text at a size the
 * type scale does not have.
 */
const ALLOWED: Record<string, { literal: string; reason: Reason }[]> = {
  'components/Button/FAB.tsx': [{ literal: 'text-lg', reason: 'icon slot' }],
  'components/Card/StatCard.tsx': [
    { literal: 'text-[14px]', reason: 'icon slot' },
    { literal: 'text-[26px]', reason: 'off the scale' },
  ],
  'components/ContextMenu/ContextMenu.tsx': [{ literal: 'text-[12px]', reason: 'icon slot' }],
  'components/Dialog/Drawer.tsx': [{ literal: 'text-[18px]', reason: 'icon glyph' }],
  'components/DropdownMenu/DropdownMenu.tsx': [
    { literal: 'text-[12px]', reason: 'icon slot' },
    { literal: 'text-[10px]', reason: 'icon glyph' },
  ],
  'components/OTP/OTP.tsx': [{ literal: 'text-[20px]', reason: 'off the scale' }],
  'components/Select/Select.tsx': [{ literal: 'text-[11px]', reason: 'icon glyph' }],
  'components/Toast/Toast.tsx': [
    { literal: 'text-[14px]', reason: 'icon glyph' },
    { literal: 'text-[15px]', reason: 'icon glyph' },
  ],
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

/** Every non-test `.ts` and `.tsx` source file under `dir`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** A bracket font size, unless it reads a variable as a length. */
const BRACKET = /(?<![\w-])text-\[(?!length:var\()[^\]]*\]/g;
/**
 * A bracket holding a length (it starts with a digit or a dot), a `length:`
 * hint on a literal, or a CSS function: a bare `var(`, `calc(`, `clamp(`, ….
 * A colour function (`rgb(`, `oklch(`, `color-mix(`, …) sets a colour, not a
 * size, so it is not reported.
 */
const SIZE_OR_VARIABLE =
  /^text-\[(?:[\d.]|length:|(?!(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\()[a-z-]+\()/;
/** The parenthesis shorthand, a colour unless it says `length:`. */
const SHORTHAND = /(?<![\w-])text-\((?!length:)[^)]*\)/g;
/** One of Tailwind's named sizes, `text-xs` to `text-9xl`. */
const NAMED_SIZE = /(?<![\w-])text-(?:xs|sm|base|lg|[2-9]?xl)(?![\w-])/g;

/** Each font-size literal in `source`, and each variable read as a colour, skipping comment lines. */
function fontSizeLiterals(source: string): string[] {
  return source.split('\n').flatMap((line) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//')) return [];
    const brackets = [...line.matchAll(BRACKET)]
      .map((match) => match[0])
      .filter((literal) => SIZE_OR_VARIABLE.test(literal));
    const shorthands = [...line.matchAll(SHORTHAND)].map((match) => match[0]);
    const named = [...line.matchAll(NAMED_SIZE)].map((match) => match[0]);
    return [...brackets, ...shorthands, ...named];
  });
}

const sorted = (list: string[]) => [...list].sort();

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

  it('every font-size literal in a component is allowed, and every allowed one is still there', () => {
    const found: Record<string, string[]> = {};
    for (const path of sourceFiles(srcDir)) {
      const literals = fontSizeLiterals(readFileSync(path, 'utf8'));
      if (literals.length > 0)
        found[relative(srcDir, path).split(sep).join('/')] = sorted(literals);
    }
    const allowed = Object.fromEntries(
      Object.entries(ALLOWED).map(([file, entries]) => [
        file,
        sorted(entries.map((entry) => entry.literal)),
      ]),
    );
    expect(found).toEqual(allowed);
  });
});
