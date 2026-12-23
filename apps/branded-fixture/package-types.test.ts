import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * The packages are `"type": "module"`, so TypeScript on `node16` or `nodenext` reads a `.d.ts`
 * as ES. Each package that builds ES modules and CommonJS must name the `.d.ts` for `import`
 * and the `.d.cts` for `require`, or a CommonJS consumer is typed as ES.
 */
const here = dirname(fileURLToPath(import.meta.url));
const packagesDir = resolve(here, '../../packages');
const require = createRequire(import.meta.url);

const DUAL_PACKAGES = [
  'ui',
  'next',
  'tokens',
  'icons',
  'shipit',
  'boards',
  'cytoscape',
  'graph-editor',
  'graph-tokens',
  'map',
];

// Turbo builds only the fixture's dependencies before this test, so only their files are checked.
const BUILT_BEFORE_THIS_TEST = ['ui', 'tokens', 'icons', 'boards'];

type Conditions = { types: string; default: string };
type DualEntry = { import: Conditions; require: Conditions };

function dualEntries(dir: string): [string, DualEntry][] {
  const pkg = JSON.parse(readFileSync(join(packagesDir, dir, 'package.json'), 'utf8')) as {
    exports: Record<string, unknown>;
  };
  return Object.entries(pkg.exports).filter(
    (entry): entry is [string, DualEntry] =>
      typeof entry[1] === 'object' && entry[1] !== null && 'require' in entry[1],
  );
}

describe.each(DUAL_PACKAGES)('the exports of @ship-it-ui/%s', (dir) => {
  const entries = dualEntries(dir);

  it('include an entry with a require condition', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  it.each(entries)('type %s from a .d.ts for import and a .d.cts for require', (_, entry) => {
    expect(entry).toEqual({
      import: { types: expect.stringMatching(/\.d\.ts$/), default: expect.stringMatching(/\.js$/) },
      require: {
        types: expect.stringMatching(/\.d\.cts$/),
        default: expect.stringMatching(/\.cjs$/),
      },
    });
  });
});

describe.each(BUILT_BEFORE_THIS_TEST)('the built @ship-it-ui/%s', (dir) => {
  it.each(dualEntries(dir))('has the four files %s points at', (_, entry) => {
    const paths = [
      entry.import.types,
      entry.import.default,
      entry.require.types,
      entry.require.default,
    ];
    const missing = paths.filter((path) => !existsSync(join(packagesDir, dir, path)));
    expect(missing).toEqual([]);
  });
});

describe('a TypeScript consumer on node16', () => {
  it('requires and imports @ship-it-ui/ui/theme and @ship-it-ui/tokens with no error', () => {
    const tsc = require.resolve('typescript/bin/tsc');
    const result = spawnSync(
      process.execPath,
      [tsc, '--project', join(here, 'types-check'), '--pretty', 'false'],
      { encoding: 'utf8' },
    );
    expect(result.stdout + result.stderr).toBe('');
    expect(result.status).toBe(0);
  }, 60_000);
});
