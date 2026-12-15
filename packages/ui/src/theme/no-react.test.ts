// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * Node loads this folder (a Vite config, a server layout), so nothing in it may import
 * React or carry the client directive. Test files are left out: they may use either.
 */
const themeDir = dirname(fileURLToPath(import.meta.url));

const REACT_IMPORT = /from\s+['"]react|require\(\s*['"]react|import\s+['"]react/;
const CLIENT_DIRECTIVES = ["'use client'", '"use client"'];

/** Every `.ts` and `.tsx` file under the folder, test files left out, relative to it. */
function sourceFiles(): string[] {
  return readdirSync(themeDir, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .sort();
}

describe('the theme folder', () => {
  it('finds its source files', () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThan(0);
    expect(files).toContain('script.ts');
    expect(files).not.toContain('no-react.test.ts');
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

  it('imports nothing from react in any source file', () => {
    const offenders = sourceFiles().filter((name) =>
      REACT_IMPORT.test(readFileSync(join(themeDir, name), 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('carries no client directive in any source file', () => {
    const offenders = sourceFiles().filter((name) => {
      const source = readFileSync(join(themeDir, name), 'utf8');
      return CLIENT_DIRECTIVES.some((directive) => source.includes(directive));
    });
    expect(offenders).toEqual([]);
  });
});
