// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Corner radii come from the radius tokens (`rounded-xs` … `rounded-xl`,
 * `rounded-m-card`), so a consumer that overrides a radius token reaches every
 * component. A literal such as `rounded-[5px]` or `rounded-[0.5rem]`, Tailwind's
 * bare `rounded` or `rounded-2xl` and up bypasses the tokens, and an override
 * would not reach it. A bracket that reads a variable (`rounded-[var(--name)]`)
 * or `rounded-[inherit]` still follows a token.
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

/** A bracket radius holding a length in any unit: its content starts with a digit or a dot. */
const literalRadius = /rounded-(?:[a-z]+-)?\[[\d.][^\]]*\]/;
/** Tailwind's bare `rounded`, on its own or behind a variant prefix (`md:rounded`). */
const bareRounded = /(?<=[\s'"`:])rounded(?=[\s'"`])/;
/** Tailwind's scale past the tokens, on all corners or one side (`rounded-t-2xl`). */
const tailwindScale = /(?<![\w-])rounded-(?:[a-z]+-)?[234]xl(?![\w-])/;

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

  it('reports a bracket length in any unit, on all corners or one side', () => {
    const sample = [
      `<div className="rounded-[0.5rem]" />`,
      `<div className="rounded-t-[0.25rem]" />`,
      `<div className="rounded-[.5em]" />`,
      `<div className="rounded-bl-[12%]" />`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual([
      '1:rounded-[0.5rem]',
      '2:rounded-t-[0.25rem]',
      '3:rounded-[.5em]',
      '4:rounded-bl-[12%]',
    ]);
  });

  it('ignores a bracket radius that reads a variable', () => {
    const sample = [
      `<div className="rounded-[var(--card-radius)]" />`,
      `<div className="rounded-t-[var(--card-radius)]" />`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual([]);
  });

  it('reports a bare `rounded` behind a variant prefix', () => {
    const sample = [
      `<div className="md:rounded p-2" />`,
      `<div className="p-2 hover:rounded" />`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual(['1:rounded', '2:rounded']);
  });

  it('reports the Tailwind scale past the tokens, on all corners or one side', () => {
    const sample = [
      `<div className="rounded-3xl" />`,
      `<div className="rounded-4xl" />`,
      `<div className="rounded-t-2xl" />`,
      `<div className="md:rounded-br-3xl" />`,
    ].join('\n');
    expect(radiusLiterals(sample)).toEqual([
      '1:rounded-3xl',
      '2:rounded-4xl',
      '3:rounded-t-2xl',
      '4:rounded-br-3xl',
    ]);
  });

  it('ignores the radius tokens', () => {
    const sample = `<div className="rounded-xs rounded-xl rounded-t-xl rounded-m-card md:rounded-md" />`;
    expect(radiusLiterals(sample)).toEqual([]);
  });

  it('no component bypasses the radius tokens', () => {
    const offenders = sourceFiles(srcDir).flatMap((file) =>
      radiusLiterals(readFileSync(file, 'utf8')).map((hit) => `${relative(srcDir, file)}:${hit}`),
    );
    expect(offenders).toEqual([]);
  });
});
