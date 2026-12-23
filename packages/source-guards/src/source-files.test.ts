import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { isCommentLine, readSources, sourceFiles } from './source-files';

describe('source files', () => {
  let root = '';
  let empty = '';
  let onlyTests = '';

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'source-guards-'));
    mkdirSync(join(root, 'nested', 'deeper'), { recursive: true });
    writeFileSync(join(root, 'module.ts'), 'export const a = 1;\n');
    writeFileSync(join(root, 'Component.tsx'), 'export const B = () => null;\n');
    writeFileSync(join(root, 'types.d.ts'), 'declare const c: number;\n');
    writeFileSync(join(root, 'module.test.ts'), '');
    writeFileSync(join(root, 'Component.test.tsx'), '');
    writeFileSync(join(root, 'styles.css'), '');
    writeFileSync(join(root, 'notes.md'), '');
    writeFileSync(join(root, 'nested', 'Inner.tsx'), 'export const D = () => null;\n');
    writeFileSync(join(root, 'nested', 'Inner.test.tsx'), '');
    writeFileSync(join(root, 'nested', 'deeper', 'leaf.ts'), 'export const e = 5;\n');

    empty = mkdtempSync(join(tmpdir(), 'source-guards-empty-'));
    onlyTests = mkdtempSync(join(tmpdir(), 'source-guards-tests-'));
    writeFileSync(join(onlyTests, 'only.test.ts'), '');
    writeFileSync(join(onlyTests, 'styles.css'), '');
  });

  afterAll(() => {
    for (const dir of [root, empty, onlyTests]) rmSync(dir, { recursive: true, force: true });
  });

  it('finds every `.ts` and `.tsx` file under a folder, at any depth, in sorted order', () => {
    expect(sourceFiles(root, ['ts', 'tsx'])).toEqual([
      join(root, 'Component.tsx'),
      join(root, 'module.ts'),
      join(root, 'nested', 'Inner.tsx'),
      join(root, 'nested', 'deeper', 'leaf.ts'),
      join(root, 'types.d.ts'),
    ]);
  });

  it('finds only the kinds it is asked for', () => {
    expect(sourceFiles(root, ['tsx'])).toEqual([
      join(root, 'Component.tsx'),
      join(root, 'nested', 'Inner.tsx'),
    ]);
    expect(sourceFiles(root, ['ts'])).toEqual([
      join(root, 'module.ts'),
      join(root, 'nested', 'deeper', 'leaf.ts'),
      join(root, 'types.d.ts'),
    ]);
  });

  it('leaves out test files of either kind', () => {
    const found = sourceFiles(root, ['ts', 'tsx']);
    expect(found).not.toContain(join(root, 'module.test.ts'));
    expect(found).not.toContain(join(root, 'Component.test.tsx'));
    expect(found).not.toContain(join(root, 'nested', 'Inner.test.tsx'));
  });

  it('throws when a folder holds no source file, so a guard cannot pass by scanning nothing', () => {
    expect(() => sourceFiles(empty, ['ts', 'tsx'])).toThrow(/no \.ts or \.tsx source file/);
    expect(() => sourceFiles(onlyTests, ['ts', 'tsx'])).toThrow(/no \.ts or \.tsx source file/);
    expect(() => sourceFiles(join(root, 'nested', 'deeper'), ['tsx'])).toThrow(
      /no \.tsx source file/,
    );
  });

  it('reads each source file, keyed by its path from the folder with `/` separators', () => {
    expect(readSources(root, ['ts', 'tsx'])).toEqual({
      'Component.tsx': 'export const B = () => null;\n',
      'module.ts': 'export const a = 1;\n',
      'nested/Inner.tsx': 'export const D = () => null;\n',
      'nested/deeper/leaf.ts': 'export const e = 5;\n',
      'types.d.ts': 'declare const c: number;\n',
    });
  });
});

describe('comment lines', () => {
  it.each(['// a note', '  // an indented note', '/* opens a block', ' * inside a block', ' */'])(
    'takes `%s` for a comment line',
    (line) => {
      expect(isCommentLine(line)).toBe(true);
    },
  );

  it.each([
    'const a = 1; // a trailing note',
    '<a href="/x">x</a>',
    "const product = 2 * 3; /* '*' in the middle */",
    '',
  ])('does not take `%s` for a comment line', (line) => {
    expect(isCommentLine(line)).toBe(false);
  });
});
