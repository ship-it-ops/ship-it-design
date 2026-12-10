// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Corner radii come from the radius tokens (`rounded-xs` … `rounded-xl`,
 * `rounded-m-card`), so a consumer that overrides a radius token reaches every
 * component. A literal such as `rounded-[5px]`, Tailwind's bare `rounded` or
 * `rounded-2xl` bypasses the tokens, and an override would not reach it.
 */
const srcDir = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Every non-test component source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (name.endsWith('.tsx') && !name.endsWith('.test.tsx')) found.push(path);
  }
  return found;
}

const literalRadius = /rounded-(?:[a-z]+-)?\[\d+px\]/;
const bareRounded = /(?<=[\s'"`])rounded(?=[\s'"`])/;
const tailwindScale = /(?<![\w-])rounded-2xl(?![\w-])/;

/** `line:class` for each radius that bypasses the tokens, skipping comment lines. */
function radiusLiterals(source: string): string[] {
  return source.split('\n').flatMap((line, index) => {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('*') || trimmed.startsWith('/*') || trimmed.startsWith('//')) return [];
    return [literalRadius, bareRounded, tailwindScale].flatMap((pattern) => {
      const match = line.match(pattern);
      return match ? [`${index + 1}:${match[0]}`] : [];
    });
  });
}

describe('radius literals', () => {
  it('reports a pixel literal and a bare `rounded`', () => {
    const sample = [
      `<div className="h-6 rounded-[5px] px-2" />`,
      `<img className="h-20 rounded border" />`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual(['1:rounded-[5px]', '2:rounded']);
  });

  it('ignores `rounded-[inherit]` and comment text', () => {
    const sample = [
      `<div className="h-full rounded-[inherit]" />`,
      ` * Joins a row of buttons; the group owns the rounded corners.`,
      `// a rounded panel`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual([]);
  });

  it('no component bypasses the radius tokens', () => {
    const offenders = sourceFiles(srcDir).flatMap((file) =>
      radiusLiterals(readFileSync(file, 'utf8')).map((hit) => `${relative(srcDir, file)}:${hit}`),
    );
    expect(offenders).toEqual([]);
  });
});
