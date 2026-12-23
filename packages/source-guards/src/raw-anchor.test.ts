import { describe, expect, it } from 'vitest';

import { rawAnchorLines, rawAnchors } from './raw-anchor';

describe('no raw anchor', () => {
  it('reports a JSX anchor opening', () => {
    expect(rawAnchorLines('const link = <a href="/x">x</a>;')).toEqual([1]);
  });

  it('ignores comment lines that mention <a>', () => {
    expect(rawAnchorLines('// renders a single <a> element\n * wraps an <a> tag')).toEqual([]);
  });

  it('reports a JSX anchor and ignores comments and other tags', () => {
    const sample = [
      `// renders an <a> when href is set`,
      ` * swaps to \`<a>\` for links`,
      `<abbr title="x">x</abbr>`,
      `<Anchor href="/x">x</Anchor>`,
      `      <a`,
      `<area shape="rect" />`,
    ].join('\n');
    expect(rawAnchorLines(sample)).toEqual([5]);
  });

  it('reports an anchor made with `createElement`, with either quote', () => {
    const sample = [
      `const link = createElement('a', { href: '/x' }, 'x');`,
      `const link = React.createElement("a", { href: "/x" }, "x");`,
      `const abbr = createElement('abbr', null, 'x');`,
      `const area = createElement('area', { shape: 'rect' });`,
      `const link = createElement(Anchor, { href: '/x' }, 'x');`,
      `// createElement('a') would bypass the provider`,
    ].join('\n');
    expect(rawAnchorLines(sample)).toEqual([1, 2]);
  });

  it('reports each raw anchor as `file:line`, in file order', () => {
    const sources = {
      'nav/Menu.tsx': 'const item = (\n  <a href="/x">x</a>\n);',
      'Card.tsx': `const link = createElement('a', { href: '/x' });`,
      'Clean.tsx': '<Anchor href="/x">x</Anchor>',
    };
    expect(rawAnchors(sources)).toEqual(['Card.tsx:1', 'nav/Menu.tsx:2']);
  });

  it('reports nothing for sources that only use `Anchor`', () => {
    expect(rawAnchors({ 'Clean.tsx': '<Anchor href="/x">x</Anchor>' })).toEqual([]);
  });

  it('does not scan a file on the allow-list, and still scans the rest', () => {
    const sources = {
      'LinkProvider.tsx': '<a ref={ref} href={href}>',
      'Other.tsx': '<a href="/x">x</a>',
    };
    const allowed = { 'LinkProvider.tsx': 'the one file that renders the plain element' };
    expect(rawAnchors(sources, allowed)).toEqual(['Other.tsx:1']);
  });
});
