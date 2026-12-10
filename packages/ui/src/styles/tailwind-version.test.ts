// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * `@tailwindcss/node` compiles, but the stylesheet behind `@import 'tailwindcss'`
 * comes from whichever `tailwindcss` package resolves from here. If the two
 * drift (a stale prerelease copy nested in `node_modules`), the engine runs
 * against a base layer from another release and nothing fails loudly.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));

describe('tailwindcss stylesheet version', () => {
  let stylesheetVersion = '';
  let engineVersion = '';

  beforeAll(async () => {
    const dependencies: string[] = [];
    const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
    const compiler = await compile(entry, {
      base: stylesDir,
      onDependency: (path) => dependencies.push(path),
    });
    const css = compiler.build([]);

    const stylesheet = dependencies.find((path) =>
      path.replace(/\\/g, '/').endsWith('tailwindcss/index.css'),
    );
    if (!stylesheet) throw new Error(`no tailwindcss/index.css among ${dependencies.join(', ')}`);
    const pkg = JSON.parse(readFileSync(join(dirname(stylesheet), 'package.json'), 'utf8'));
    stylesheetVersion = pkg.version;

    const banner = /^\/\*! tailwindcss v(\S+)/.exec(css.split('\n')[0] ?? '');
    if (!banner) throw new Error(`no tailwindcss banner on the first line: ${css.split('\n')[0]}`);
    engineVersion = banner[1]!;
  });

  it('is a stable release', () => {
    expect(stylesheetVersion).not.toMatch(/-(beta|rc|alpha)/);
  });

  it('matches the engine version', () => {
    expect(stylesheetVersion).toBe(engineVersion);
  });
});
