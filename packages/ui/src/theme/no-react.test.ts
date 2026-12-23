// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { sourceFiles as sourceFilesUnder } from '@ship-it-ui/source-guards';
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
/**
 * A directive counts only in the file's prologue: after nothing but white space and comments.
 * So the check reads the opening of the file, and a comment or a string later in it that names
 * the directive is not taken for it. Imports are looked for in the whole raw source: stripping
 * comments first would let a `/*` inside a string or a `//` line hide a real import.
 *
 * Each part of the prologue can be read in one way only: one white-space character at a time, and
 * a block comment as `[^*]*\*+(?:[^/*][^*]*\*+)*`. A `\s+` or a lazy `[\s\S]*?` inside the
 * repeated group could split the same text in many ways and take exponential time on a file that
 * has no directive.
 */
const CLIENT_DIRECTIVE = /^(?:\s|\/\/[^\n]*\n|\/\*[^*]*\*+(?:[^/*][^*]*\*+)*\/)*(['"])use client\1/;

function hasClientDirective(source: string): boolean {
  return CLIENT_DIRECTIVE.test(source);
}

function readSource(name: string): string {
  return readFileSync(join(srcDir, name), 'utf8');
}

/**
 * The entry and every `.ts` and `.tsx` file under the folder, test files left out, relative
 * to `src`.
 */
function sourceFiles(): string[] {
  const inFolder = sourceFilesUnder(themeDir, ['ts', 'tsx']).map((path) => relative(srcDir, path));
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
    ["// Built from src/*.ts\n'use client';\nimport { useState } from 'react';\n/** x */", true],
    ["/** A file. */\n// another line\n\n'use client';\nexport {};", true],
    ['export const note = "\'use client\'";', false],
    // Code between two comments ends the prologue: the string after it is not a directive.
    ["/* a */ export {};\n/* b */ 'use client';", false],
    ["/* a */ /* b **/\n/*/ c */ 'use client';", true],
  ])('finds a client directive in %j: %s', (source, expected) => {
    expect(hasClientDirective(source)).toBe(expected);
  });

  it('recognises an import that follows a string holding a comment opener', () => {
    expect(
      REACT_IMPORT.test("export const GLOB = 'src/*';\nimport x from 'react';\n/** x */"),
    ).toBe(true);
  });

  it('imports nothing from react in any source file', () => {
    const offenders = sourceFiles().filter((name) => REACT_IMPORT.test(readSource(name)));
    expect(offenders).toEqual([]);
  });

  it('carries no client directive in any source file', () => {
    const offenders = sourceFiles().filter((name) => hasClientDirective(readSource(name)));
    expect(offenders).toEqual([]);
  });
});
