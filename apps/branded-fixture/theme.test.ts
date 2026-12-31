import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

import type * as ThemeEntry from '@ship-it-ui/ui/theme';
import { describe, expect, it } from 'vitest';

/**
 * Loads the built `@ship-it-ui/ui/theme` as a consumer's server code or build script does:
 * in plain Node, with no DOM. Turbo builds `@ship-it-ui/ui` before this suite runs.
 */
const require = createRequire(import.meta.url);
const distDir = dirname(require.resolve('@ship-it-ui/ui/theme'));

const REACT_IMPORT = /from\s*["']react|require\(\s*["']react|import\s*["']react/;
const CLIENT_DIRECTIVES = ["'use client'", '"use client"'];

/** A relative module specifier in built code: `from`, `import(`, a bare `import` or `require(`. */
const RELATIVE_SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*|\brequire\(\s*)["'](\.{1,2}\/[^"']+)["']/g;

/** The entry files and every relative file they load, followed recursively. */
function loadedFiles(entries: string[]): string[] {
  const seen = new Set<string>();
  const queue = entries.map((name) => join(distDir, name));
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of readFileSync(file, 'utf8').matchAll(RELATIVE_SPECIFIER)) {
      queue.push(resolve(dirname(file), match[1] ?? ''));
    }
  }
  return [...seen].sort();
}

function firstNonEmptyLine(file: string): string | undefined {
  return readFileSync(join(distDir, file), 'utf8')
    .split('\n')
    .find((line) => line.trim() !== '');
}

describe('the built @ship-it-ui/ui/theme entry', () => {
  const files = loadedFiles(['theme.js', 'theme.cjs']);

  it('runs without a DOM', () => {
    expect(typeof document).toBe('undefined');
  });

  it('starts from both entry files', () => {
    expect(files).toContain(join(distDir, 'theme.js'));
    expect(files).toContain(join(distDir, 'theme.cjs'));
  });

  it.each([
    'export { a } from "./chunk-A.js";',
    "import { a } from './chunk-A.js';",
    'import "./chunk-A.js";',
    'const m = import("./chunk-A.js");',
    'var m = require("./chunk-A.js");',
  ])('follows the relative file in %s', (source) => {
    expect([...source.matchAll(RELATIVE_SPECIFIER)].map((match) => match[1])).toEqual([
      './chunk-A.js',
    ]);
  });

  it('does not follow a package import', () => {
    expect([...'import { useState } from "react";'.matchAll(RELATIVE_SPECIFIER)]).toEqual([]);
  });

  it('carries no client directive in any file it loads', () => {
    const offenders = files.filter((file) => {
      const source = readFileSync(file, 'utf8');
      return CLIENT_DIRECTIVES.some((directive) => source.includes(directive));
    });
    expect(offenders).toEqual([]);
  });

  it('imports nothing from react in any file it loads', () => {
    const offenders = files.filter((file) => REACT_IMPORT.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('is published with types, import and require', () => {
    const pkg = require('@ship-it-ui/ui/package.json') as { exports: Record<string, unknown> };
    expect(pkg.exports['./theme']).toEqual({
      import: { types: './dist/theme.d.ts', default: './dist/theme.js' },
      require: { types: './dist/theme.d.cts', default: './dist/theme.cjs' },
    });
  });

  it('loads as ESM and as CJS, and both build the same script', async () => {
    const esm: typeof ThemeEntry = await import('@ship-it-ui/ui/theme');
    const cjs = require('@ship-it-ui/ui/theme') as typeof ThemeEntry;

    expect(typeof esm.createThemeController).toBe('function');
    expect(typeof esm.getThemeController).toBe('function');
    expect(typeof esm.themeScript).toBe('function');
    expect(esm.getThemeController()).toBeUndefined();
    expect(() => esm.createThemeController().start()).not.toThrow();
    expect(cjs.themeScript()).toBe(esm.themeScript());
  });
});

describe('the built root entry', () => {
  it('starts with the client directive', () => {
    expect(firstNonEmptyLine('index.js')).toBe("'use client';");
    expect(firstNonEmptyLine('index.cjs')).toBe("'use client';");
  });

  it('imports react, so the check on the theme entry can see an import', () => {
    // The ES root only names files, so the import is in the file that defines a component.
    const button = join(distDir, 'components/Button/Button.js');
    expect(REACT_IMPORT.test(readFileSync(button, 'utf8'))).toBe(true);
    expect(REACT_IMPORT.test(readFileSync(join(distDir, 'index.cjs'), 'utf8'))).toBe(true);
  });

  it('leaves the theme functions to the subpath', () => {
    const root = require('@ship-it-ui/ui') as Record<string, unknown>;
    const theme = require('@ship-it-ui/ui/theme') as Record<string, unknown>;
    for (const name of ['createThemeController', 'getThemeController', 'themeScript']) {
      expect(root).not.toHaveProperty(name);
      expect(theme).toHaveProperty(name);
    }
  });
});
