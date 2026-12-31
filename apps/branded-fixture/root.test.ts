import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * The shape of the built `@ship-it-ui/ui` that lets a bundler ship only the components an app
 * imports: one ES file per source file, behind a client root that names every export. Turbo
 * builds `@ship-it-ui/ui` before this suite runs.
 */
const require = createRequire(import.meta.url);
const distDir = dirname(require.resolve('@ship-it-ui/ui'));
const srcDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../packages/ui/src');

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).sort();

const parse = (file: string): ts.SourceFile =>
  ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);

/** Whether a file's first statement is `'use client'`, in either kind of quotes. */
function isClientFile(file: string): boolean {
  const first = parse(file).statements[0];
  return (
    first !== undefined &&
    ts.isExpressionStatement(first) &&
    ts.isStringLiteral(first.expression) &&
    first.expression.text === 'use client'
  );
}

const sources = filesUnder(srcDir).filter(
  (file) =>
    /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file) && !/^test[\\/]/.test(file),
);
const builtFiles = filesUnder(distDir).filter((file) => file.endsWith('.js'));
const builtFrom = (source: string): string => source.replace(/\.tsx?$/, '.js');

describe('the built ES root', () => {
  it('names its exports, with no `export *`', () => {
    const exports = parse(join(distDir, 'index.js')).statements.filter(ts.isExportDeclaration);
    expect(exports.length).toBeGreaterThan(0);
    expect(exports.filter((statement) => statement.exportClause === undefined)).toEqual([]);
  });

  it('has the names of the CommonJS root', async () => {
    const esm = (await import('@ship-it-ui/ui')) as Record<string, unknown>;
    const cjs = require('@ship-it-ui/ui') as Record<string, unknown>;
    expect(Object.keys(esm).sort()).toEqual(Object.keys(cjs).sort());
  });
});

describe('the built ES files', () => {
  it('are one per source file', () => {
    expect(sources).toContain('index.ts');
    expect(sources.filter((source) => !existsSync(join(distDir, builtFrom(source))))).toEqual([]);
  });

  it('start with the client directive exactly when their source does', () => {
    // The root is generated: its source has no directive and its built file does.
    const compared = sources.filter((source) => source !== 'index.ts');
    const clientSources = compared.filter((source) => isClientFile(join(srcDir, source)));
    const clientBuilt = compared.filter((source) => isClientFile(join(distDir, builtFrom(source))));
    expect(clientSources).not.toEqual([]);
    expect(clientBuilt).toEqual(clientSources);
  });

  it('write out the `.js` of every relative import, as Node needs', () => {
    const relative = builtFiles.flatMap((file) =>
      ts
        .preProcessFile(readFileSync(join(distDir, file), 'utf8'), true, true)
        .importedFiles.map(({ fileName }) => fileName)
        .filter((specifier) => specifier.startsWith('.'))
        .map((specifier) => `${file}: ${specifier}`),
    );
    expect(relative).not.toEqual([]);
    expect(relative.filter((specifier) => !specifier.endsWith('.js'))).toEqual([]);
  });
});

describe('the built test setup', () => {
  it.each(['test-setup.js', 'test-setup.cjs'])(
    '%s imports nothing and has no directive',
    (name) => {
      const file = join(distDir, name);
      const { importedFiles } = ts.preProcessFile(readFileSync(file, 'utf8'), true, true);
      expect(importedFiles.map(({ fileName }) => fileName)).toEqual([]);

      const directives = parse(file)
        .statements.filter(ts.isExpressionStatement)
        .map(({ expression }) => expression)
        .filter(ts.isStringLiteral)
        .map(({ text }) => text);
      // esbuild starts every CommonJS file with this one, which says nothing about client or server.
      expect(directives.filter((text) => text !== 'use strict')).toEqual([]);
    },
  );

  it('is a subpath for `import` and for `require`', async () => {
    await expect(import('@ship-it-ui/ui/test-setup')).resolves.toBeDefined();
    expect(require.resolve('@ship-it-ui/ui/test-setup')).toMatch(/[\\/]dist[\\/]test-setup\.cjs$/);
  });
});
