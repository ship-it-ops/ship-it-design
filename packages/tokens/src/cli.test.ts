import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runBuildTokens } from './cli';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

describe('shipit build-tokens', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'shipit-cli-'));
  });

  afterEach(() => {
    execSync(`rm -rf "${dir}"`);
  });

  it('exits cleanly without writing a file when no config exists', async () => {
    const result = await runBuildTokens({ cwd: dir });
    expect(result.code).toBe(0);
    expect(result.wrote).toBe(null);
  });

  it('writes a sparse override file to `.ship-it/tokens.css` when a config is present', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig({ accentH: 280, color: { dark: { panel: '#0d0f14' } } });`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.code).toBe(0);
    expect(result.wrote).toBe(join(dir, '.ship-it', 'tokens.css'));
    const css = readFileSync(result.wrote!, 'utf8');
    expect(css).toContain('--accent-h: 280;');
    expect(css).toContain('--color-panel: #0d0f14;');
  });

  it('honors the `output` config option', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig({ accentH: 280, output: 'custom/path.css' });`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.wrote).toBe(join(dir, 'custom', 'path.css'));
    expect(existsSync(result.wrote!)).toBe(true);
  });

  it('exits 1 with a clear message when a color value is invalid', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig({ color: { dark: { panel: 'not-a-color' } } });`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.code).toBe(1);
    expect(result.error).toMatch(/Invalid CSS color/);
  });

  it('returns no warnings for a clean config', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig({ accentH: 280 });`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.warnings).toEqual([]);
  });

  it('writes radius, shadow and heading overrides and returns the warnings', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default {
         ...defineConfig({
           color: { dark: { accent: '#7c3aed', focusRing: 'var(--color-accent-text)' } },
           radius: { md: '6px' },
           shadow: { light: { sm: 'none' } },
           typography: { fontFamily: { heading: 'Georgia, serif' } },
         }),
         brand: 'x',
       };`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.code).toBe(0);
    const css = readFileSync(result.wrote!, 'utf8');
    expect(css).toContain('--radius-md: 6px;');
    expect(css).toContain('--shadow-sm: 0 0 #0000;');
    expect(css).toContain('--font-family-heading: Georgia, serif;');
    expect(css).toContain('--color-focus-ring: var(--color-accent-text);');
    expect(css).toContain('--color-accent-dim: color-mix(in oklab, #7c3aed 12%, transparent);');
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings).toContainEqual(
      expect.stringMatching(/^color\.dark\.accent is overridden but accentText is not/),
    );
    expect(result.warnings).toContainEqual(expect.stringContaining('"brand"'));
  });

  it.each([
    ['a unitless radius', `{ radius: { md: '12' } }`, /radius\.md/],
    ['a radius that closes the rule', `{ radius: { md: 'calc(1px);}' } }`, /radius\.md/],
    [
      'a shadow containing ;',
      `{ shadow: { dark: { sm: '0 1px #000; x: y' } } }`,
      /shadow\.dark\.sm/,
    ],
    [
      'a heading font containing }',
      `{ typography: { fontFamily: { heading: 'Inter }' } } }`,
      /typography\.fontFamily\.heading/,
    ],
  ])('exits 1 on %s', async (_label, body, keyPattern) => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig(${body});`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.code).toBe(1);
    expect(result.wrote).toBe(null);
    expect(result.error).toMatch(keyPattern);
  });
});
