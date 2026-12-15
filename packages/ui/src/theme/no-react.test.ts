// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Node loads this folder and its entry `src/theme.ts` (a Vite config, a server layout), so
 * nothing in them may import React or carry the client directive. Test files are left out:
 * they may use either.
 */
const themeDir = dirname(fileURLToPath(import.meta.url));
const srcDir = dirname(themeDir);
/** The entry of `@ship-it-ui/ui/theme`, beside the folder. */
const ENTRY = 'theme.ts';

const REACT_IMPORT = /from\s+['"]react|require\(\s*['"]react|import\s+['"]react/;
const CLIENT_DIRECTIVES = ["'use client'", '"use client"'];

/** The source without its comments, so a comment that names the directive is not taken for it. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function hasClientDirective(source: string): boolean {
  const code = withoutComments(source);
  return CLIENT_DIRECTIVES.some((directive) => code.includes(directive));
}

function readSource(name: string): string {
  return readFileSync(join(srcDir, name), 'utf8');
}

/**
 * The entry and every `.ts` and `.tsx` file under the folder, test files left out, relative
 * to `src`.
 */
function sourceFiles(): string[] {
  const inFolder = readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .map((name) => relative(srcDir, join(themeDir, name)));
  return [ENTRY, ...inFolder].sort();
}

describe('the theme folder and its entry', () => {
  it('finds its source files and the entry', () => {
    const files = sourceFiles();
    expect(files).toContain(ENTRY);
    expect(files).toContain(join('theme', 'script.ts'));
    expect(files).not.toContain(join('theme', 'no-react.test.ts'));
  });

  it.each([
    "import { useState } from 'react';",
    'import React from "react";',
    "import 'react';",
    "const React = require('react');",
    "import { createRoot } from 'react-dom/client';",
  ])('recognises the import %s', (source) => {
    expect(REACT_IMPORT.test(source)).toBe(true);
  });

  it.each([
    ["'use client';\nexport {};", true],
    ['"use client";\nexport {};', true],
    ["/** No `'use client'` and no React. */\nexport {};", false],
    ["// No 'use client' here.\nexport {};", false],
  ])('finds a client directive in %j: %s', (source, expected) => {
    expect(hasClientDirective(source)).toBe(expected);
  });

  it('imports nothing from react in any source file', () => {
    const offenders = sourceFiles().filter((name) =>
      REACT_IMPORT.test(withoutComments(readSource(name))),
    );
    expect(offenders).toEqual([]);
  });

  it('carries no client directive in any source file', () => {
    const offenders = sourceFiles().filter((name) => hasClientDirective(readSource(name)));
    expect(offenders).toEqual([]);
  });
});
