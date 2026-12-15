// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Every link a component renders goes through `Anchor` from `@ship-it-ui/ui`,
 * so an app's `LinkProvider` can route it. A JSX `<a` opening tag, or a
 * `createElement('a', ...)`, in a source file bypasses that.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** A JSX anchor opening: `<a` followed by whitespace, `>` or the end of the line. */
const RAW_ANCHOR = /<a(?=\s|>|$)/;

/** An anchor created without JSX: `createElement('a'` or `createElement("a"`. */
const CREATED_ANCHOR = /createElement\(\s*(['"])a\1/;

/** A line that is only a comment (`//`, `/*`, ` *`, `*\/`). */
const COMMENT_LINE = /^\s*(\/\/|\/\*|\*)/;

/** Every non-test `.ts` and `.tsx` source file under `dir`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** Returns one `file:line` entry for every raw anchor in `source`. */
function scan(file: string, source: string): string[] {
  const problems: string[] = [];
  source.split('\n').forEach((line, index) => {
    if (COMMENT_LINE.test(line)) return;
    if (RAW_ANCHOR.test(line) || CREATED_ANCHOR.test(line)) problems.push(`${file}:${index + 1}`);
  });
  return problems;
}

describe('no raw anchor', () => {
  it('reports a JSX anchor and ignores comments and other tags', () => {
    const sample = [
      `// renders an <a> when href is set`,
      ` * swaps to \`<a>\` for links`,
      `<abbr title="x">x</abbr>`,
      `<Anchor href="/x">x</Anchor>`,
      `      <a`,
      `<area shape="rect" />`,
    ].join('\n');
    expect(scan('sample.tsx', sample)).toEqual(['sample.tsx:5']);
  });

  it('reports an anchor made with `createElement`, with either quote', () => {
    const sample = [
      `const link = createElement('a', { href: '/x' }, 'x');`,
      `const link = React.createElement("a", { href: "/x" }, "x");`,
      `const area = createElement('area', { shape: 'rect' });`,
      `const link = createElement(Anchor, { href: '/x' }, 'x');`,
      `// createElement('a') would bypass the provider`,
    ].join('\n');
    expect(scan('sample.tsx', sample)).toEqual(['sample.tsx:1', 'sample.tsx:2']);
  });

  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(0);
  });

  it('has no raw <a> in packages/markdown/src', () => {
    const problems = sourceFiles(srcDir).flatMap((path) =>
      scan(relative(srcDir, path), readFileSync(path, 'utf8')),
    );
    expect(problems).toEqual([]);
  });
});
