import { describe, expect, it } from 'vitest';

import { physicalDirectionUses } from './physical-direction';

/** What the scan reports for `source`, as the one file `a.tsx`. */
const uses = (source: string) => physicalDirectionUses({ 'a.tsx': source });

describe('physical direction', () => {
  it.each([
    ['ml-2', '<div className="flex ml-2" />'],
    ['mr-auto', "  left: 'mr-auto',"],
    ['hover:pl-[3px]', "const row = 'flex hover:pl-[3px]';"],
    ['pr-4', '<div className={cn("pr-4", className)} />'],
    ['-left-6', '<span className="absolute -left-6" />'],
    ['right-0', "const end = 'top-0 right-0';"],
    ['scroll-ml-4', '<li className="scroll-ml-4" />'],
    ['scroll-pr-2', '<ul className="snap-x scroll-pr-2" />'],
    ['border-l', "const rail = 'border-l border-border';"],
    ['border-l-2', '<div className="border-l-2" />'],
    ['border-r-accent', '<div className="border-r-accent" />'],
    ['rounded-r-none', '<input className="rounded-r-none" />'],
    ['rounded-tl-md', '<div className="rounded-tl-md" />'],
    ['rounded-br', '<div className="rounded-br" />'],
    ['text-left', '<th className="text-left" />'],
    ['text-right', "  right: 'text-right',"],
    ['float-right', '<img className="float-right" />'],
    ['clear-left', '<p className="clear-left" />'],
    ['origin-top-left', '<div className="origin-top-left" />'],
    ['origin-[right_center]', '<div className="origin-[right_center]" />'],
  ])('reports `%s`', (token, line) => {
    expect(uses(line)).toEqual([`a.tsx:1 ${token}`]);
  });

  it.each([
    ['rtl:ml-0', '<div className="rtl:ml-0" />'],
    ['ltr:flex-row', '<div className="ltr:flex-row" />'],
    ['md:rtl:rotate-180', '<svg className="md:rtl:rotate-180" />'],
  ])('reports a class with an `rtl:` or `ltr:` variant, `%s`', (token, line) => {
    expect(uses(line)).toEqual([`a.tsx:1 ${token}`]);
  });

  it.each([
    ['!ml-2', '<div className="!ml-2" />'],
    ['ml-2!', '<div className="ml-2!" />'],
    ['border-l!', '<div className="border-l!" />'],
    ['data-[state=open]:-mr-px', '<div className="data-[state=open]:-mr-px" />'],
    ['[&>svg]:pl-1', '<div className="[&>svg]:pl-1" />'],
    ['ml-${gap}', 'const indent = `ml-${gap}`;'],
  ])('reports `%s`, behind a variant, a sign or an important mark', (token, line) => {
    expect(uses(line)).toEqual([`a.tsx:1 ${token}`]);
  });

  it('reports a class on a line inside a template that spans lines', () => {
    const sample = ['const classes = `', '  flex items-center', '  pl-3 text-right', '`;'].join(
      '\n',
    );
    expect(uses(sample)).toEqual(['a.tsx:3 pl-3', 'a.tsx:3 text-right']);
  });

  it.each([
    ['paddingLeft', '<div style={{ paddingLeft: 4 }} />'],
    ['paddingRight', '  paddingRight: gap,'],
    ['marginLeft', "const style = { marginLeft: 'auto' };"],
    ['marginRight', '<span style={{ marginRight: -1 }} />'],
  ])('reports the inline style key `%s`', (key, line) => {
    expect(uses(line)).toEqual([`a.tsx:1 ${key}`]);
  });

  it.each([
    ['paddingLeft', '<div style={{ paddingLeft }} />'],
    ['marginRight', 'const style = { marginRight, color };'],
    ['marginLeft', '<div style={{ color, marginLeft}} />'],
    ['paddingRight', '  paddingRight ,'],
  ])('reports the inline style key `%s` written in shorthand', (key, line) => {
    expect(uses(line)).toEqual([`a.tsx:1 ${key}`]);
  });

  it('reports each shorthand inline style key of a line', () => {
    expect(uses('<div style={{ paddingLeft, marginRight, gap }} />')).toEqual([
      'a.tsx:1 paddingLeft',
      'a.tsx:1 marginRight',
    ]);
  });

  it.each([
    ['a logical class', '<div className="ms-2 pe-4 start-0 -end-6 border-s rounded-e-md" />'],
    ['a logical alignment', '<th className="text-start text-end" />'],
    ['a class for both sides', '<div className="mx-2 px-4 inset-x-0 border-x rounded-t-md" />'],
    ['`left-1/2`, which centres', '<div className="absolute left-1/2 -translate-x-1/2" />'],
    ['`left-1/2` behind a variant', "const tap = 'after:absolute after:left-1/2';"],
    ['a side given as a prop', '<Drawer side="left" align="right" />'],
    ['a side given as a value', "const side: 'left' | 'right' = rtl ? 'left' : 'right';"],
    ['a direction given as a value', "const dir: 'ltr' | 'rtl' = 'rtl';"],
    ['a direction as an object key', "const next = { ltr: 'ArrowRight', rtl: 'ArrowLeft' };"],
    ['a side as an object key', "  left: 'text-start',"],
    ['the word `left-to-right`', "const hint = 'A left-to-right page is unchanged.';"],
    ['the word `right-to-left`', '    in right-to-left. The span is a grid box. */}'],
    ['a colour or a size that starts the same', '<div className="border-red rounded-lg" />'],
    ['an origin with no side', '<div className="origin-center origin-top" />'],
    ['a name with no value', "  'scroll-ms': ['scroll-ml'], ml: ['ms'], left: ['start'],"],
    ['a logical inline style key', '<div style={{ paddingInlineStart: 4, marginInlineEnd: 2 }} />'],
    ['a logical inline style key in shorthand', '<div style={{ paddingInlineStart, gap }} />'],
    ['a side read from a measured style', 'const inner = width - sum(box.paddingLeft, 2);'],
    ['an animation named for a side', "'animate-[ship-slide-in-left_220ms_var(--easing-out)]'"],
  ])('does not report %s', (_what, line) => {
    expect(uses(line)).toEqual([]);
  });

  it('does not read a comment line, a JSX comment or what follows `//`', () => {
    const sample = [
      '// was ml-2',
      '/* pl-4 */',
      ' * `text-left` stays for the `left` value.',
      '{/* The badge had ml-2 here. */}',
      '<div className="flex" /> {/* not mr-2 */}',
      "const gap = 'ms-2'; // not ml-2",
    ].join('\n');
    expect(uses(sample)).toEqual([]);
  });

  it('reads a class that follows `//` inside an address', () => {
    expect(uses("const link = 'https://example.com ml-2';")).toEqual(['a.tsx:1 ml-2']);
  });

  it('reports each use as `file:line token`, in file order and then line order', () => {
    const sources = {
      'b/Row.tsx': '<div className="flex" />\n<div className="ml-2 pr-1" />',
      'a/Cell.tsx': '<td style={{ paddingLeft: 4 }} className="text-right" />',
      'Clean.tsx': '<div className="ms-2" />',
    };
    expect(physicalDirectionUses(sources)).toEqual([
      'a/Cell.tsx:1 text-right',
      'a/Cell.tsx:1 paddingLeft',
      'b/Row.tsx:2 ml-2',
      'b/Row.tsx:2 pr-1',
    ]);
  });

  it('does not report an allowed token in its file, and still reports every other one', () => {
    const sources = {
      'Drawer.tsx': "  left: 'top-0 left-0 border-r ml-2',",
      'Other.tsx': '<div className="left-0" />',
    };
    const allowed = {
      'Drawer.tsx': { tokens: ['left-0', 'border-r'], reason: 'the classes of the `left` side' },
    };
    expect(physicalDirectionUses(sources, allowed)).toEqual([
      'Drawer.tsx:1 ml-2',
      'Other.tsx:1 left-0',
    ]);
  });

  it('allows a token exactly as written: the same class behind a variant is another token', () => {
    const allowed = { 'a.tsx': { tokens: ['left-0'], reason: 'the `left` side' } };
    expect(physicalDirectionUses({ 'a.tsx': "'left-0 md:left-0'" }, allowed)).toEqual([
      'a.tsx:1 md:left-0',
    ]);
  });

  it('reports an allowed token the file no longer holds, and one for a file that is gone', () => {
    const allowed = {
      'Drawer.tsx': { tokens: ['left-0', 'border-r'], reason: 'the classes of the `left` side' },
      'Gone.tsx': { tokens: ['text-left'], reason: 'the `left` value' },
    };
    expect(
      physicalDirectionUses({ 'Drawer.tsx': "  left: 'top-0 left-0 border-e'," }, allowed),
    ).toEqual([
      'Drawer.tsx: allowed token border-r is no longer in the file',
      'Gone.tsx: allowed token text-left is no longer in the file',
    ]);
  });
});
