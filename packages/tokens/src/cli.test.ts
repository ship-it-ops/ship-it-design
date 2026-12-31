import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { PairResult } from './check';
import { parseArgs, report, runBuildTokens, type RunResult } from './cli';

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

  describe('--check', () => {
    const writeConfig = (body: string) =>
      writeFileSync(
        join(dir, 'ship-it.config.ts'),
        `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
         export default defineConfig(${body});`,
      );

    it('returns code 1 naming the failing pair for a config that fails', async () => {
      writeConfig(`{ color: { light: { primary: '#222222', onPrimary: '#222222' } } }`);
      const result = await runBuildTokens({ cwd: dir, check: true });
      expect(result.code).toBe(1);
      expect(result.wrote).toBe(join(dir, '.ship-it', 'tokens.css'));
      expect(result.check!.filter((pair) => pair.status === 'fail')).toEqual([
        expect.objectContaining({ theme: 'light', pair: 'onPrimary on primary' }),
      ]);
    });

    it('returns code 1 for an unreadable colour, and 0 with allowUnverified', async () => {
      writeConfig(`{ color: { dark: { text: 'lab(90% 0 0)' } } }`);
      const strict = await runBuildTokens({ cwd: dir, check: true });
      expect(strict.code).toBe(1);
      expect(strict.check!.some((pair) => pair.status === 'unverified')).toBe(true);
      const lenient = await runBuildTokens({ cwd: dir, check: true, allowUnverified: true });
      expect(lenient.code).toBe(0);
    });

    it('returns code 0 for a good config', async () => {
      writeConfig(`{ accentH: 280, color: { dark: { panel: '#0d0f14' } } }`);
      const result = await runBuildTokens({ cwd: dir, check: true });
      expect(result.code).toBe(0);
      expect(result.check).toHaveLength(108);
    });

    it('checks the defaults when there is no config', async () => {
      const result = await runBuildTokens({ cwd: dir, check: true });
      expect(result.code).toBe(0);
      expect(result.check).toHaveLength(108);
    });

    it('checks a config that emits no CSS', async () => {
      writeConfig(`{ output: 'custom/path.css' }`);
      const result = await runBuildTokens({ cwd: dir, check: true });
      expect(result.code).toBe(0);
      expect(result.wrote).toBe(null);
      expect(result.check).toHaveLength(108);
    });

    it('does not check without the option', async () => {
      writeConfig(`{ color: { light: { primary: '#222222', onPrimary: '#222222' } } }`);
      const result = await runBuildTokens({ cwd: dir });
      expect(result.code).toBe(0);
      expect(result.check).toBeUndefined();
      expect(result.tints).toBeUndefined();
    });

    describe('text on tints', () => {
      // Written out, so that these results do not depend on the default text colours.
      const failingTints = `{ color: { light: {
        okText: 'oklch(0.5 0.17 150)',
        warnText: 'oklch(0.5 0.17 75)',
        errText: 'oklch(0.5 0.19 25)',
      } } }`;
      const unreadableFill = `{ color: { light: {
        ok: 'lab(50% 0 0)',
        okText: '#000000',
        warnText: '#000000',
        errText: '#000000',
      } } }`;

      it('reports failing tints without failing the check', async () => {
        writeConfig(failingTints);
        const result = await runBuildTokens({ cwd: dir, check: true });
        expect(result.code).toBe(0);
        const { out, err } = report(result);
        expect(err).toEqual([]);
        expect(out.filter((line) => line.startsWith('~ '))).toHaveLength(14);
        expect(out).toContain('~ light: okText on 15% ok over bg 4.28:1 (below 4.5:1)');
        expect(out.slice(-2)).toEqual([
          'tints: 66 pairs, 14 below 4.5:1, 0 unverified',
          'contrast: 108 pairs, 0 failing, 0 unverified',
        ]);
      });

      it('returns code 1 for failing tints with strictTints', async () => {
        writeConfig(failingTints);
        const result = await runBuildTokens({ cwd: dir, check: true, strictTints: true });
        expect(result.code).toBe(1);
        expect(result.check!.every((pair) => pair.status === 'pass')).toBe(true);
      });

      it('lets an unreadable fill pass strictTints only with allowUnverified', async () => {
        writeConfig(unreadableFill);
        const options = { cwd: dir, check: true, strictTints: true };
        const strict = await runBuildTokens(options);
        expect(strict.code).toBe(1);
        expect(strict.tints!.filter((pair) => pair.status === 'unverified')).toHaveLength(9);
        expect(strict.tints!.some((pair) => pair.status === 'fail')).toBe(false);
        const lenient = await runBuildTokens({ ...options, allowUnverified: true });
        expect(lenient.code).toBe(0);
      });
    });
  });
});

describe('parseArgs', () => {
  it('defaults every flag off and the directory to the working directory', () => {
    expect(parseArgs(['build-tokens'])).toEqual({
      check: false,
      allowUnverified: false,
      strictTints: false,
      watch: false,
      cwd: process.cwd(),
    });
  });

  it('accepts each flag', () => {
    expect(
      parseArgs([
        'build-tokens',
        '--strict-tints',
        '--check',
        '--allow-unverified',
        '--watch',
        '--cwd',
        'some/dir',
      ]),
    ).toEqual({
      check: true,
      allowUnverified: true,
      strictTints: true,
      watch: true,
      cwd: resolve('some/dir'),
    });
  });

  it.each([
    ['a misspelt flag', ['build-tokens', '--chek']],
    ['a missing command', []],
    ['another command', ['build-icons']],
    ['--cwd without a directory', ['build-tokens', '--cwd']],
  ])('returns an error for %s', (_label, argv) => {
    expect(parseArgs(argv)).toEqual({ error: expect.any(String) });
  });

  it('returns an error for --strict-tints without --check', () => {
    expect(parseArgs(['build-tokens', '--strict-tints'])).toEqual({
      error: '--strict-tints needs --check.',
    });
  });
});

describe('report', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'shipit-cli-'));
  });

  afterEach(() => {
    execSync(`rm -rf "${dir}"`);
  });

  const built = (fields: Partial<RunResult>): RunResult => ({
    code: 0,
    wrote: null,
    warnings: [],
    configPath: 'ship-it.config.ts',
    ...fields,
  });

  const pair = (fields: Partial<PairResult> = {}): PairResult => ({
    theme: 'light',
    pair: 'text on bg',
    kind: 'text',
    min: 4.5,
    ratio: 12,
    status: 'pass',
    ...fields,
  });

  it('says no config was found when there is none', async () => {
    const result = await runBuildTokens({ cwd: dir });
    expect(result.configPath).toBe(null);
    expect(report(result)).toEqual({
      out: ['· no ship-it.config found — nothing to do'],
      err: [],
    });
  });

  it('names the config when it sets nothing that needs CSS', async () => {
    writeFileSync(
      join(dir, 'ship-it.config.ts'),
      `import { defineConfig } from '${resolve(__dirname, 'config.ts')}';
       export default defineConfig({ output: '.ship-it/tokens.css' });`,
    );
    const result = await runBuildTokens({ cwd: dir });
    expect(result.configPath).toBe('ship-it.config.ts');
    expect(report(result)).toEqual({
      out: ['· ship-it.config.ts sets nothing that needs CSS — nothing written'],
      err: [],
    });
  });

  it('names the file it wrote', () => {
    expect(report(built({ wrote: '/project/.ship-it/tokens.css' }))).toEqual({
      out: ['✓ wrote /project/.ship-it/tokens.css'],
      err: [],
    });
  });

  it('prints an error to stderr and nothing to stdout', () => {
    const result = built({ code: 1, error: 'Invalid CSS color', configPath: null });
    expect(report(result)).toEqual({ out: [], err: ['✗ Invalid CSS color'] });
  });

  it('prints a warning to stderr alongside a written file', () => {
    const result = built({
      wrote: '/project/.ship-it/tokens.css',
      warnings: ['"brand" is not a config key'],
    });
    expect(report(result)).toEqual({
      out: ['✓ wrote /project/.ship-it/tokens.css'],
      err: ['! "brand" is not a config key'],
    });
  });

  it('prints a failing contrast pair with its ratio, then the summary', () => {
    const result = built({
      code: 1,
      wrote: '/project/.ship-it/tokens.css',
      check: [pair(), pair({ pair: 'onPrimary on primary', ratio: 1.234, status: 'fail' })],
    });
    expect(report(result)).toEqual({
      out: [
        '✓ wrote /project/.ship-it/tokens.css',
        '✗ light: onPrimary on primary 1.23:1 (needs 4.5:1)',
        'contrast: 2 pairs, 1 failing, 0 unverified',
      ],
      err: [],
    });
  });

  it('prints an unverified contrast pair with the value it cannot read', () => {
    const result = built({
      code: 1,
      check: [pair({ theme: 'dark', ratio: null, status: 'unverified', value: 'lab(90% 0 0)' })],
    });
    expect(report(result).out).toEqual([
      '· ship-it.config.ts sets nothing that needs CSS — nothing written',
      '? dark: text on bg cannot read "lab(90% 0 0)"',
      'contrast: 1 pairs, 0 failing, 1 unverified',
    ]);
  });

  it('prints the tints and their summary before the contrast pairs', () => {
    const result = built({
      code: 1,
      tints: [
        pair({ pair: 'infoText on 15% info over bg' }),
        pair({ pair: 'okText on 15% ok over bg', ratio: 4.279, status: 'fail' }),
        pair({
          pair: 'errText on 18% err over bg',
          ratio: null,
          status: 'unverified',
          value: 'lab(50% 0 0)',
        }),
      ],
      check: [pair({ pair: 'onPrimary on primary', ratio: 1.234, status: 'fail' })],
    });
    expect(report(result).out).toEqual([
      '· ship-it.config.ts sets nothing that needs CSS — nothing written',
      '~ light: okText on 15% ok over bg 4.28:1 (below 4.5:1)',
      '? light: errText on 18% err over bg cannot read "lab(50% 0 0)"',
      'tints: 3 pairs, 1 below 4.5:1, 1 unverified',
      '✗ light: onPrimary on primary 1.23:1 (needs 4.5:1)',
      'contrast: 1 pairs, 1 failing, 0 unverified',
    ]);
  });
});
