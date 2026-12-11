// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * The accent is for marks. Text set in the accent colour uses `text-accent-text`
 * (one step stronger, so it stays readable on any surface), and a text field
 * shows focus with a `focus-ring` border, so a brand's focus colour reaches it.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

const RULES: readonly { name: string; pattern: RegExp }[] = [
  { name: 'text-accent', pattern: /(^|[^a-z-])text-accent(?=[^-a-z]|$)/ },
  { name: 'text-[var(--color-accent)]', pattern: /(^|[^a-z-])text-\[var\(--color-accent\)\]/ },
  {
    name: 'accent inline text colour',
    pattern: /(^|[^\w-])color:\s*(['"])var\(--color-accent\)\2/,
  },
  {
    // Also a `group-` or `peer-` focus state, which ends in the same variant.
    name: 'accent focus border',
    pattern: /(focus-within|focus|focus-visible|data-\[state=open\]):border-accent(?=[^-a-z]|$)/,
  },
];

/** Every non-test `.ts` and `.tsx` source file under `dir`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) found.push(path);
  }
  return found;
}

/** Returns one `file:line: rule` entry for every forbidden class in `source`. */
function scan(file: string, source: string): string[] {
  const problems: string[] = [];
  source.split('\n').forEach((line, index) => {
    for (const rule of RULES) {
      if (rule.pattern.test(line)) problems.push(`${file}:${index + 1}: ${rule.name}`);
    }
  });
  return problems;
}

describe('accent usage', () => {
  it('reports accent-coloured text and an accent focus border', () => {
    const sample = [
      `<span className="text-accent font-mono">1.</span>`,
      `'focus-within:border-accent focus-within:ring-accent-dim'`,
      `<span className="text-accent-text bg-accent border-accent">ok</span>`,
    ].join('\n');
    expect(scan('sample.tsx', sample)).toEqual([
      'sample.tsx:1: text-accent',
      'sample.tsx:2: accent focus border',
    ]);
  });

  it('reports the accent read as text colour through a bracket class or an inline style', () => {
    const sample = [
      `<span className="hover:text-[var(--color-accent)]">1.</span>`,
      `<span style={{ color: 'var(--color-accent)' }}>1.</span>`,
      `<span style={{ color: "var(--color-accent)" }}>1.</span>`,
      `<span className="text-[var(--color-accent-text)]">ok</span>`,
      `<span style={{ color: 'var(--color-accent-text)' }}>ok</span>`,
      `<path style={{ stroke: 'var(--color-accent)', fill: "var(--color-accent)" }} />`,
    ].join('\n');
    expect(scan('sample.tsx', sample)).toEqual([
      'sample.tsx:1: text-[var(--color-accent)]',
      'sample.tsx:2: accent inline text colour',
      'sample.tsx:3: accent inline text colour',
    ]);
  });

  it('reports an accent border on a group or peer focus and when open', () => {
    const sample = [
      `'group-focus-within:border-accent'`,
      `'peer-focus:border-accent'`,
      `'data-[state=open]:border-accent'`,
      `'group-focus-within:border-focus-ring hover:border-accent'`,
      `'peer-focus:border-accent-dim'`,
    ].join('\n');
    expect(scan('sample.tsx', sample)).toEqual([
      'sample.tsx:1: accent focus border',
      'sample.tsx:2: accent focus border',
      'sample.tsx:3: accent focus border',
    ]);
  });

  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(10);
  });

  it('has no accent-coloured text and no accent focus border in packages/shipit/src', () => {
    const problems = sourceFiles(srcDir).flatMap((path) =>
      scan(relative(srcDir, path), readFileSync(path, 'utf8')),
    );
    expect(problems).toEqual([]);
  });
});
