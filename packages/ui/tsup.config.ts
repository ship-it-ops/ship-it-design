import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { preserveDirectivesPlugin } from 'esbuild-plugin-preserve-directives';
import { defineConfig, type Options } from 'tsup';

import { buildRoot } from './scripts/build-root.mjs';

/**
 * The CommonJS build is one file per entry. The ES build is one file per source file, behind a
 * root that names every export (`scripts/build-root.mjs`), so that an app ships only what it
 * imports.
 *
 * A bundler drops a file that nothing it keeps imports from, but inside a file it keeps every
 * call and every property write that it cannot prove harmless: a `forwardRef()`, a `cva()`, a
 * `Button.displayName = …`. In one large file those hold on to every component and all that the
 * components import. `sideEffects` in `package.json` is what allows a bundler to drop a file, so
 * no source file may do something just by being imported. `test-setup.ts` does, and is listed there.
 */

const packageDir = fileURLToPath(new URL('.', import.meta.url));

const shared: Options = {
  tsconfig: './tsconfig.build.json',
  sourcemap: true,
  // Both builds write to `dist`, at the same time, so the `build` script empties it instead.
  clean: false,
  // Disabled: tsup's `treeshake: true` re-runs the output through Rollup, which strips top-level
  // `'use client'` directives. esbuild itself already tree-shakes.
  treeshake: false,
  external: [
    /^react/,
    /^@radix-ui\//,
    /^@fontsource-variable\//,
    /^@ship-it-ui\//,
    'class-variance-authority',
    'clsx',
    'tailwind-merge',
  ],
};

const publicEntries = ['src/index.ts', 'src/theme.ts', 'src/test-setup.ts'];

/** Every published source file, relative to the package. */
function sourceFiles(): string[] {
  return readdirSync(path.join(packageDir, 'src'), { recursive: true, encoding: 'utf8' })
    .map((file) => path.posix.join('src', file.split(path.sep).join('/')))
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => !/\.(test|stories)\.tsx?$/.test(file) && !file.startsWith('src/test/'))
    .sort();
}

/**
 * Leaves each relative import as an import of the other built file. The path is written out in
 * full, `./Button/index.js` for `./Button`, because Node does not complete one.
 */
const importBuiltFiles: NonNullable<Options['esbuildPlugins']>[number] = {
  name: 'import-built-files',
  setup(build) {
    build.onResolve({ filter: /^\.\.?(\/|$)/ }, ({ path: specifier, importer, kind }) => {
      if (kind === 'entry-point') return undefined;

      const target = path.resolve(path.dirname(importer), specifier);
      const source = ['.ts', '.tsx', '/index.ts', '/index.tsx']
        .map((ending) => `${target}${ending}`)
        .find((file) => existsSync(file));
      if (source === undefined) {
        return { errors: [{ text: `No source file for "${specifier}" in ${importer}` }] };
      }
      const relative = path
        .relative(path.dirname(importer), source)
        .split(path.sep)
        .join('/')
        .replace(/\.tsx?$/, '.js');
      return { path: relative.startsWith('.') ? relative : `./${relative}`, external: true };
    });
  },
};

export default defineConfig([
  {
    ...shared,
    name: 'cjs',
    entry: publicEntries,
    format: ['cjs'],
    dts: true,
    esbuildPlugins: [
      preserveDirectivesPlugin({
        directives: ['use client', 'use server'],
        include: /\.(js|ts|jsx|tsx)$/,
        exclude: /node_modules/,
      }),
    ],
  },
  {
    ...shared,
    name: 'esm',
    entry: sourceFiles(),
    format: ['esm'],
    splitting: false,
    dts: { entry: publicEntries },
    // Each file is an entry of its own, so esbuild keeps its `'use client'` without the plugin.
    esbuildPlugins: [importBuiltFiles],
    esbuildOptions(options) {
      // Listed again for each build, so that `tsup --watch` builds a file added since it started.
      options.entryPoints = sourceFiles();
    },
    onSuccess: async () => buildRoot(path.join(packageDir, 'dist')),
  },
]);
