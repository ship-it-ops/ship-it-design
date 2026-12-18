import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  buildMetadata,
  getThemeFromCookies,
  parseThemeCookie,
  THEME_COOKIE_MAX_AGE,
  THEME_COOKIE_NAME,
} from './server';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, '../dist');

/**
 * A value import from the root of `@ship-it-ui/ui`, in source or in built code. The root is
 * client code: what a server module imports from it is a client-reference proxy, not the
 * function. `import type` is erased, and the React-free `@ship-it-ui/ui/theme` is safe.
 */
const ROOT_UI_VALUE_IMPORT =
  /\bimport\s+(?!type\b)[^;]*?\bfrom\s*["']@ship-it-ui\/ui["']|\brequire\(\s*["']@ship-it-ui\/ui["']\s*\)/;

/** A relative module a source file loads, type-only imports and exports left out. */
const RELATIVE_SOURCE_IMPORT =
  /\b(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s*["'](\.\/[^"']+)["']/g;

/** `server.ts` and every source file it loads, followed recursively. */
function serverSourceFiles(): string[] {
  const seen = new Set<string>();
  const queue = [resolve(__dirname, 'server.ts')];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of readFileSync(file, 'utf8').matchAll(RELATIVE_SOURCE_IMPORT)) {
      const base = resolve(dirname(file), match[1] ?? '');
      queue.push(existsSync(`${base}.ts`) ? `${base}.ts` : `${base}.tsx`);
    }
  }
  return [...seen].sort();
}

/** A relative file built code loads: `from`, a bare `import` or `require(`. */
const RELATIVE_BUILT_IMPORT = /(?:\bfrom\s*|\bimport\s*|\brequire\(\s*)["'](\.\/[^"']+)["']/g;

/** The built entry files and every relative file they load, followed recursively. */
function builtFiles(entries: string[]): string[] {
  const seen = new Set<string>();
  const queue = entries.map((name) => resolve(DIST, name));
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of readFileSync(file, 'utf8').matchAll(RELATIVE_BUILT_IMPORT)) {
      queue.push(resolve(dirname(file), match[1] ?? ''));
    }
  }
  return [...seen].sort();
}

/**
 * Regression test for the server-entry split. Importing from `./server` (the
 * source of `dist/server.{js,cjs}`) must NOT pull in React or any module that
 * carries a `'use client'` directive — otherwise the App Router treats it as
 * a client reference and the helpers throw "not a function" when called from
 * a server `layout.tsx`. The shape assertions below are cheap; the real
 * guarantee is the build-time bundle, but importing here at least proves the
 * source graph is clean.
 */
describe('@ship-it-ui/next/server entry', () => {
  it('re-exports cookie helpers without pulling in client components', () => {
    expect(typeof getThemeFromCookies).toBe('function');
    expect(typeof parseThemeCookie).toBe('function');
    expect(THEME_COOKIE_NAME).toBe('ship-it-theme');
    expect(THEME_COOKIE_MAX_AGE).toBeGreaterThan(0);
  });

  it('parses a value through the App Router cookie shape', () => {
    expect(parseThemeCookie('dark')).toBe('dark');
    expect(getThemeFromCookies({ get: () => ({ value: 'light' }) })).toBe('light');
    expect(getThemeFromCookies({ get: () => undefined })).toBeUndefined();
  });

  it('exposes buildMetadata as a callable that returns a Metadata object', () => {
    // The whole point of the /server entry: buildMetadata must be reachable
    // here (its only use is a Server Component `export const metadata`) and
    // actually be a function, not a client-reference proxy stub.
    expect(typeof buildMetadata).toBe('function');
    const meta = buildMetadata({
      title: 'Pricing',
      description: 'Plans that scale with your team.',
      url: 'https://ship.it/pricing',
      twitterHandle: 'shipit',
    });
    expect(meta.title).toBe('Pricing');
    expect(meta.description).toBe('Plans that scale with your team.');
  });

  it.each([
    ["import { parseThemeMode } from '@ship-it-ui/ui';", true],
    ["import {\n  parseThemeMode,\n} from '@ship-it-ui/ui';", true],
    ['var ui = require("@ship-it-ui/ui");', true],
    ["import type { Theme } from '@ship-it-ui/ui';", false],
    ["import { parseThemeMode } from '@ship-it-ui/ui/theme';", false],
    [
      "import type { Theme } from '@ship-it-ui/ui';\nimport { a } from '@ship-it-ui/ui/theme';",
      false,
    ],
  ])('finds a value import from the root of @ship-it-ui/ui in %j: %s', (source, expected) => {
    expect(ROOT_UI_VALUE_IMPORT.test(source)).toBe(expected);
  });

  // The cookie helpers take their rules from `@ship-it-ui/ui/theme` at run time. Taken from
  // the root instead, they would reach a server layout as proxies that throw when called.
  it('loads nothing from the root of @ship-it-ui/ui but types', () => {
    const files = serverSourceFiles();
    expect(files).toContain(resolve(__dirname, 'theme-cookie.ts'));
    expect(files).toContain(resolve(__dirname, 'metadata.ts'));
    const offenders = files.filter((file) => ROOT_UI_VALUE_IMPORT.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('reads a stored system as no theme, for the pre-paint script to settle', () => {
    expect(parseThemeCookie('system')).toBeUndefined();
    expect(getThemeFromCookies({ get: () => ({ value: 'system' }) })).toBeUndefined();
  });

  // Build-output guarantee: the source graph being clean isn't enough — the
  // real failure mode is tsup hoisting a `'use client'` into dist/server.*,
  // which makes every export a client reference that throws in a Server
  // Component. Assert the built bundles carry no such directive. Runs after a
  // build (CI builds before publish; skips cleanly on a source-only test run).
  it.skipIf(!existsSync(resolve(DIST, 'server.js')))(
    'built server bundles carry no "use client" directive',
    () => {
      for (const file of ['server.js', 'server.cjs']) {
        const path = resolve(DIST, file);
        if (!existsSync(path)) continue;
        const src = readFileSync(path, 'utf8');
        expect(src.includes("'use client'"), `${file} must not carry 'use client'`).toBe(false);
        expect(src.includes('"use client"'), `${file} must not carry "use client"`).toBe(false);
      }
    },
  );

  // The ESM build puts the helpers in a chunk the entry loads, so the chunk is read too.
  it.skipIf(!existsSync(resolve(DIST, 'server.js')))(
    'built server bundles, and the chunks they load, load nothing from the root of @ship-it-ui/ui',
    () => {
      const files = builtFiles(
        ['server.js', 'server.cjs'].filter((file) => existsSync(resolve(DIST, file))),
      );
      expect(files.some((file) => /chunk-/.test(file))).toBe(true);
      const offenders = files.filter((file) =>
        ROOT_UI_VALUE_IMPORT.test(readFileSync(file, 'utf8')),
      );
      expect(offenders).toEqual([]);
    },
  );
});
