// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Every link a component renders goes through `Anchor`, so an app's
 * `LinkProvider` can route it. A raw JSX `<a`, or a `createElement('a', ...)`,
 * bypasses the provider and reloads the page, so this test fails on any that
 * appears outside `LinkProvider.tsx`, the one file that must render the plain
 * element.
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = join(stylesDir, '..');
const linkProviderFile = join(srcDir, 'components', 'LinkProvider', 'LinkProvider.tsx');

/** Every non-test component source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (name.endsWith('.tsx') && !name.endsWith('.test.tsx')) found.push(path);
  }
  return found;
}

/** A JSX anchor opening: `<a` followed by whitespace, `>` or the end of the line. */
const RAW_ANCHOR = /<a(?:\s|>|$)/;

/** An anchor created without JSX: `createElement('a'` or `createElement("a"`. */
const CREATED_ANCHOR = /createElement\(\s*(['"])a\1/;

/** 1-based numbers of the lines that open a raw anchor, ignoring comment lines. */
function rawAnchorLines(source: string): number[] {
  return source.split('\n').flatMap((line, index) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//')) return [];
    return RAW_ANCHOR.test(line) || CREATED_ANCHOR.test(line) ? [index + 1] : [];
  });
}

describe('no raw anchors', () => {
  it('reports a JSX anchor opening', () => {
    expect(rawAnchorLines('const link = <a href="/x">x</a>;')).toEqual([1]);
  });

  it('ignores comment lines that mention <a>', () => {
    expect(rawAnchorLines('// renders a single <a> element\n * wraps an <a> tag')).toEqual([]);
  });

  it('reports an anchor made with `createElement`, with either quote', () => {
    const sample = [
      "const link = createElement('a', { href: '/x' }, 'x');",
      'const link = React.createElement("a", { href: "/x" }, "x");',
      "const abbr = createElement('abbr', null, 'x');",
      'const link = createElement(Anchor, { href: "/x" }, "x");',
    ].join('\n');
    expect(rawAnchorLines(sample)).toEqual([1, 2]);
  });

  it('no component in packages/ui/src renders a raw <a> outside LinkProvider.tsx', () => {
    const offenders = sourceFiles(srcDir)
      .filter((file) => file !== linkProviderFile)
      .flatMap((file) =>
        rawAnchorLines(readFileSync(file, 'utf8')).map(
          (line) => `${relative(srcDir, file)}:${line}`,
        ),
      );
    expect(offenders).toEqual([]);
  });
});
