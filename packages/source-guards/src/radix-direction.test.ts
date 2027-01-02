import { describe, expect, it } from 'vitest';

import { radixDirectionGaps } from './radix-direction';

const READS = ['react-tabs', 'react-radio-group', 'react-dropdown-menu'];
const IGNORES = ['react-dialog', 'react-slot'];

/** What the scan reports for `lines`, as the one file `a.tsx`. */
const gaps = (lines: readonly string[]) =>
  radixDirectionGaps({ 'a.tsx': lines.join('\n') }, READS, IGNORES);

const TABS = "import * as RadixTabs from '@radix-ui/react-tabs';";

describe('radix direction', () => {
  it('reports a root of a direction-reading package that has no `dir`', () => {
    expect(
      gaps([TABS, 'const tabs = <RadixTabs.Root className="x">', '</RadixTabs.Root>;']),
    ).toEqual(['a.tsx:2 <RadixTabs.Root> has no dir']);
  });

  it('reports a root whose only attributes are spread', () => {
    expect(gaps([TABS, 'const tabs = <RadixTabs.Root {...props} />;'])).toEqual([
      'a.tsx:2 <RadixTabs.Root> has no dir',
    ]);
  });

  it('does not report a root with `dir` on a later line of the same tag', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root',
      '    ref={ref}',
      "    className={cn('flex flex-col', className)}",
      '    {...props}',
      '    dir={direction}',
      '  />',
      ');',
    ];
    expect(gaps(sample)).toEqual([]);
  });

  it('does not take a `>` in a class, or the arrow of a handler, for the end of the tag', () => {
    const sample = [
      "import * as RadixRadio from '@radix-ui/react-radio-group';",
      'const group = (',
      '  <RadixRadio.Root',
      "    className={cn('inline-flex', '[&>input]:x', className)}",
      '    onValueChange={(next) => onChange(next)}',
      '    dir={direction}',
      '  >',
      '    {children}',
      '  </RadixRadio.Root>',
      ');',
    ];
    expect(gaps(sample)).toEqual([]);
  });

  it('does not take a `>` in an attribute string, a template or a comment for the end of the tag', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root',
      '    className="[&>div]:flex"',
      "    // It isn't closed by a > here, nor by one in `a > b`.",
      '    aria-label={`Today\'s ${count > 1 ? "views" : "view"}`}',
      '    /* nor by this one: > */',
      '    dir={direction}',
      '  />',
      ');',
    ];
    expect(gaps(sample)).toEqual([]);
  });

  it('reports a root whose `dir` is only a word in a string or an expression', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root className="dir=rtl" data-dir={direction} onValueChange={() => (dir = next)}>',
      '    <RadixTabs.List dir={direction} />',
      '  </RadixTabs.Root>',
      ');',
    ];
    expect(gaps(sample)).toEqual(['a.tsx:3 <RadixTabs.Root> has no dir']);
  });

  // A `dir` that is commented out is not a direction: the root still reads the context.
  it('reports a root whose only `dir` is inside a `{/* … */}` comment in the tag', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root',
      '    {/* dir={direction} */}',
      '    className="x"',
      '  />',
      ');',
      'const more = <RadixTabs.Root {/* dir="rtl" */} className="x" />;',
    ];
    expect(gaps(sample)).toEqual([
      'a.tsx:3 <RadixTabs.Root> has no dir',
      'a.tsx:8 <RadixTabs.Root> has no dir',
    ]);
  });

  it('reports a root whose only `dir` is inside a `/* … */` comment in the tag', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root',
      '    /* dir={direction} */',
      '    className="x"',
      '  />',
      ');',
    ];
    expect(gaps(sample)).toEqual(['a.tsx:3 <RadixTabs.Root> has no dir']);
  });

  it('reports a root whose only `dir` follows `//` in the tag', () => {
    const sample = [
      TABS,
      'const tabs = (',
      '  <RadixTabs.Root',
      '    // dir={direction}',
      '    className="x"',
      '  />',
      ');',
      'const more = (',
      '  <RadixTabs.Root // dir={direction}',
      '    className="x"',
      '  />',
      ');',
    ];
    expect(gaps(sample)).toEqual([
      'a.tsx:3 <RadixTabs.Root> has no dir',
      'a.tsx:9 <RadixTabs.Root> has no dir',
    ]);
  });

  it('reports each root of a file, and reads the tag after one that is complete', () => {
    const sample = [
      TABS,
      'const one = <RadixTabs.Root dir={direction} />;',
      'const two = <RadixTabs.Root />;',
      'const three = <RadixTabs.Root>',
      '  <RadixTabs.List />',
      '</RadixTabs.Root>;',
    ];
    expect(gaps(sample)).toEqual([
      'a.tsx:3 <RadixTabs.Root> has no dir',
      'a.tsx:4 <RadixTabs.Root> has no dir',
    ]);
  });

  it('reports a root that is passed on bare', () => {
    const sample = [
      "import * as RadixMenu from '@radix-ui/react-dropdown-menu';",
      'export const A = RadixMenu.Root;',
      'export const B = withLabel(RadixMenu.Root);',
    ];
    expect(gaps(sample)).toEqual([
      'a.tsx:2 RadixMenu.Root is passed on without dir',
      'a.tsx:3 RadixMenu.Root is passed on without dir',
    ]);
  });

  it('does not report another part of the package, a type, or a mention in a comment', () => {
    const sample = [
      "import * as RadixMenu from '@radix-ui/react-dropdown-menu';",
      '// RadixMenu.Root takes `dir`; <RadixMenu.Root> without it reads the context.',
      '/** Wraps `<RadixMenu.Root>`. */',
      'export const Trigger = RadixMenu.Trigger;',
      'type RootProps = ComponentProps<typeof RadixMenu.Root> & RadixMenu.DropdownMenuProps;',
      'const menu = <RadixMenu.Sub><RadixMenu.RadioGroup /></RadixMenu.Sub>;',
    ];
    expect(gaps(sample)).toEqual([]);
  });

  it('does not report a root of a package that reads no direction', () => {
    const sample = [
      "import * as RadixDialog from '@radix-ui/react-dialog';",
      'export const DialogRoot = RadixDialog.Root;',
      'const dialog = <RadixDialog.Root open={open}>{children}</RadixDialog.Root>;',
    ];
    expect(gaps(sample)).toEqual([]);
  });

  it('reports an import of a package in neither list, whatever its form', () => {
    const sample = [
      "import * as RadixToggle from '@radix-ui/react-toggle-group';",
      'import {',
      '  Root,',
      "} from '@radix-ui/react-toolbar';",
      "export { Label } from '@radix-ui/react-label';",
      "import { Slot } from '@radix-ui/react-slot';",
      "// import * as Old from '@radix-ui/react-collapsible';",
      'const toggle = <RadixToggle.Root />;',
    ];
    expect(gaps(sample)).toEqual([
      'a.tsx:1 @radix-ui/react-toggle-group is in neither list',
      'a.tsx:4 @radix-ui/react-toolbar is in neither list',
      'a.tsx:5 @radix-ui/react-label is in neither list',
    ]);
  });

  it('reports files in name order', () => {
    const sources = {
      'b/Tabs.tsx': `${TABS}\nconst tabs = <RadixTabs.Root />;`,
      'a/Menu.tsx':
        "import * as RadixMenu from '@radix-ui/react-dropdown-menu';\nexport const Menu = RadixMenu.Root;",
      'Plain.tsx': 'export const Plain = () => null;',
    };
    expect(radixDirectionGaps(sources, READS, IGNORES)).toEqual([
      'a/Menu.tsx:2 RadixMenu.Root is passed on without dir',
      'b/Tabs.tsx:2 <RadixTabs.Root> has no dir',
    ]);
  });
});
