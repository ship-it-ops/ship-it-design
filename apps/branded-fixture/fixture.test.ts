import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import tailwindcss from '@tailwindcss/postcss';
import postcss from 'postcss';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * Runs the design system the way a branded consumer does: the token CLI on
 * this app's config, then the consumer stylesheet compiled against the built
 * `@ship-it-ui/ui` output. Turbo builds `@ship-it-ui/tokens` and
 * `@ship-it-ui/ui` before this suite runs.
 */
const appDir = dirname(fileURLToPath(import.meta.url));
const badConfigDir = join(appDir, 'bad-config');
const overridePath = join(appDir, '.ship-it', 'tokens.css');

const require = createRequire(import.meta.url);
// The built CLI file itself, not the `shipit` bin link (its target is build output).
const cli = join(dirname(require.resolve('@ship-it-ui/tokens')), 'cli.js');

const buildTokens = (dir: string): string =>
  execFileSync(process.execPath, [cli, 'build-tokens', '--check', '--cwd', dir], {
    encoding: 'utf8',
  });

/** The body of the first rule whose selector list starts with `selectorStart`, or `''`. */
function ruleBody(css: string, selectorStart: string): string {
  const start = css.indexOf(selectorStart);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return open === -1 || close === -1 ? '' : css.slice(open + 1, close);
}

/** Bodies of every rule whose selector list includes `selector`. */
function rulesWithSelector(css: string, selector: string): string[] {
  const bodies: string[] = [];
  for (const match of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const selectors = (match[1] ?? '').split(',').map((part) => part.trim());
    if (selectors.includes(selector)) bodies.push(match[2] ?? '');
  }
  return bodies;
}

const DARK_SCOPE = ":root:not([data-theme='light'])";
const LIGHT_SCOPE = "[data-theme='light'] {";

// The generated directories are git-ignored and stay on disk between runs.
// Delete them first so every check on a written file is about this run's output.
beforeAll(() => {
  rmSync(join(appDir, '.ship-it'), { recursive: true, force: true });
  rmSync(join(badConfigDir, '.ship-it'), { recursive: true, force: true });
});

describe('build-tokens --check on the brand', () => {
  let stdout = '';

  beforeAll(() => {
    stdout = buildTokens(appDir);
  });

  it('passes every pair with none unverified and writes the override file', () => {
    expect(stdout).toContain('0 failing, 0 unverified');
    expect(existsSync(overridePath)).toBe(true);
  });

  it('writes the brand into the theme blocks and :root', () => {
    const css = readFileSync(overridePath, 'utf8');
    const light = ruleBody(css, LIGHT_SCOPE);
    const dark = ruleBody(css, DARK_SCOPE);
    const root = ruleBody(css, ':root {');

    expect(light).toContain('--color-primary: #1B1530');
    expect(dark).toContain('--color-primary: #ECE8F5');
    expect(root).toContain('--radius-md: 6px');
    expect(root).toContain('--font-family-heading');
    for (const block of [light, dark]) {
      expect(block).toContain('--shadow-sm: 0 0 #0000');
      expect(block).toMatch(/--color-accent-dim: color-mix\(/);
    }
  });

  it('writes the density and type-scale overrides as source variables on :root', () => {
    const css = readFileSync(overridePath, 'utf8');
    const root = ruleBody(css, ':root {');

    expect(root).toContain('--density-comfortable-control-h-md: 36px;');
    expect(root).toContain('--density-comfortable-field-h-md: 40px;');
    expect(root).toContain('--density-touch-control-h-md: 48px;');
    expect(root).toContain('--font-size-title-sm: 15px;');
    // The default stylesheet's data-density rules read the source variables;
    // the override writes no density scope of its own.
    expect(css).not.toContain('data-density');
  });
});

describe('build-tokens --check on a bad config', () => {
  it('exits 1 and names the failing pair', () => {
    let error: (Error & { status?: number; stdout?: string }) | undefined;
    try {
      buildTokens(badConfigDir);
    } catch (caught) {
      error = caught as Error & { status?: number; stdout?: string };
    }
    expect(error).toBeDefined();
    expect(error?.status).toBe(1);
    expect(error?.stdout).toContain('onPrimary on primary');
  });
});

describe('the consumer stylesheet', () => {
  const uiDist = dirname(require.resolve('@ship-it-ui/ui'));
  let css = '';
  let sources: { base: string; pattern: string; negated: boolean }[] = [];

  beforeAll(async () => {
    // The override file app.css imports must exist before it is compiled.
    buildTokens(appDir);

    const candidates = new Set<string>();
    const scripts = readdirSync(uiDist, { recursive: true, encoding: 'utf8' }).filter((name) =>
      name.endsWith('.js'),
    );
    for (const file of scripts) {
      for (const token of readFileSync(join(uiDist, file), 'utf8').split(/[\s'"`]+/)) {
        if (token) candidates.add(token);
      }
    }

    // A size read from a density token and a type-scale step, as app code writes them.
    candidates.add('h-[var(--control-h-md)]');
    candidates.add('text-title-sm');

    const entry = readFileSync(join(appDir, 'app.css'), 'utf8');
    const compiler = await compile(entry, { base: appDir, onDependency: () => {} });
    css = compiler.build([...candidates]);
    sources = compiler.sources;
  });

  it("picks up the package stylesheet's @source on the built @ship-it-ui/ui output", () => {
    const scansUiDist = sources.some(
      (source) =>
        !source.negated &&
        resolve(source.base, source.pattern).startsWith(uiDist + sep) &&
        source.pattern.endsWith('.js'),
    );
    expect(scansUiDist).toBe(true);
  });

  it.each([
    '.bg-primary',
    '.text-on-primary',
    '.text-info-text',
    '.font-heading',
    '.rounded-sm',
    '.shadow-lg',
  ])('has a rule for %s', (className) => {
    expect(css).toMatch(new RegExp(`${className.replace('.', '\\.')}\\s*\\{`));
  });

  it('puts the brand primary after the default', () => {
    const defaultAt = css.indexOf('--color-primary: var(--color-accent)');
    const brandAt = css.lastIndexOf('--color-primary: #1B1530');
    expect(defaultAt).toBeGreaterThan(-1);
    expect(brandAt).toBeGreaterThan(defaultAt);
  });

  it('puts the brand title-sm size after the default', () => {
    const defaultAt = css.lastIndexOf('--font-size-title-sm: 14px');
    const brandAt = css.lastIndexOf('--font-size-title-sm: 15px');
    expect(defaultAt).toBeGreaterThan(-1);
    expect(brandAt).toBeGreaterThan(defaultAt);
  });

  it("gives [data-theme='dark'] the brand's dark primary", () => {
    const bodies = rulesWithSelector(css, "[data-theme='dark']");
    expect(bodies.some((body) => body.includes('--color-primary: #ECE8F5'))).toBe(true);
  });

  it('has a rule for h-[var(--control-h-md)] that reads the density token', () => {
    const bodies = rulesWithSelector(css, '.h-\\[var\\(--control-h-md\\)\\]');
    expect(bodies.some((body) => body.includes('height: var(--control-h-md)'))).toBe(true);
  });

  it('has a rule for text-title-sm that reads the type-scale step', () => {
    const bodies = rulesWithSelector(css, '.text-title-sm');
    expect(bodies.some((body) => body.includes('font-size: var(--font-size-title-sm)'))).toBe(true);
  });

  it("gives [data-density='touch'] the touch control height through its source variable", () => {
    const bodies = rulesWithSelector(css, "[data-density='touch']");
    const readsTouchSource = bodies.some((body) =>
      body
        .split('\n')
        .some((line) =>
          line.trim().startsWith('--control-h-md: var(--density-touch-control-h-md,'),
        ),
    );
    expect(readsTouchSource).toBe(true);
  });
});

describe("the optional packages' tailwind.css, through @tailwindcss/postcss", () => {
  const appCss = join(appDir, 'app.css');
  const packageImports = [
    "@import '@ship-it-ui/boards/tailwind.css';\n",
    "@import '@ship-it-ui/markdown/tailwind.css';\n",
  ];
  let entry = '';
  let withoutPackages = '';
  let compiled = '';
  let compiledWithout = '';

  beforeAll(async () => {
    // The override file app.css imports must exist; the first beforeAll deletes it.
    buildTokens(appDir);
    entry = readFileSync(appCss, 'utf8');
    withoutPackages = packageImports.reduce((css, line) => css.replace(line, ''), entry);
    // Automatic source detection scans `base`, by default the working directory:
    // this app, whose test file names the classes looked for. An empty directory
    // leaves the @source lines in the CSS as the only sources.
    const scanDir = await mkdtemp(join(tmpdir(), 'branded-fixture-scan-'));
    try {
      const run = async (css: string) =>
        (await postcss([tailwindcss({ base: scanDir })]).process(css, { from: appCss })).css;
      compiled = await run(entry);
      compiledWithout = await run(withoutPackages);
    } finally {
      rmSync(scanDir, { recursive: true, force: true });
    }
  });

  it('imports both packages in app.css, and the copy without them has neither line', () => {
    for (const line of packageImports) {
      expect(entry).toContain(line);
      expect(withoutPackages).not.toContain(line);
    }
  });

  it("compiles a class of each package from its tailwind.css's @source", () => {
    expect(compiled).toContain('list-decimal');
    expect(compiled).toContain('data-dragging');
  });

  it('compiles neither class once the two imports are removed, and still compiles ui', () => {
    expect(compiledWithout).not.toContain('list-decimal');
    expect(compiledWithout).not.toContain('data-dragging');
    expect(compiledWithout).toContain('.bg-primary');
  });

  it('depends on both packages and on no copy of mermaid', () => {
    const manifest = JSON.parse(readFileSync(join(appDir, 'package.json'), 'utf8')) as Record<
      string,
      Record<string, string> | undefined
    >;
    expect(Object.keys(manifest.devDependencies ?? {})).toEqual(
      expect.arrayContaining(['@ship-it-ui/boards', '@ship-it-ui/markdown']),
    );
    for (const field of [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ]) {
      expect(Object.keys(manifest[field] ?? {})).not.toContain('mermaid');
    }
  });

  it('renders from the markdown entry and not from its mermaid entry', () => {
    const page = readFileSync(join(appDir, 'app.tsx'), 'utf8');
    expect(page).toContain("'@ship-it-ui/markdown'");
    expect(page).not.toContain('@ship-it-ui/markdown/mermaid');
  });
});

describe.each(['@ship-it-ui/boards', '@ship-it-ui/markdown'])(
  "%s's tailwind.css, as the package is published",
  (name) => {
    // The package as this app installs it. A published package holds only what its `files`
    // list, so a `@source` on `./src/**` would scan nothing there, even though the workspace
    // copy has a `src` and the compile tests above would still pass.
    const packageDir = join(appDir, 'node_modules', ...name.split('/'));

    /** The `@source` lines of the package's tailwind.css. */
    const sourceLines = (): string[] =>
      readFileSync(join(packageDir, 'tailwind.css'), 'utf8')
        .split('\n')
        .filter((line) => /^\s*@source\b/.test(line));

    /** The path a `@source` line names, between its quotes. */
    const sourcePath = (line: string): string | undefined =>
      /^\s*@source\s+(['"])(.+)\1\s*;\s*$/.exec(line)?.[2];

    it('holds exactly one @source line', () => {
      expect(sourceLines()).toHaveLength(1);
    });

    it('points its @source at the built ./dist/**/*.js', () => {
      expect(sourceLines().map(sourcePath)).toEqual(['./dist/**/*.js']);
    });

    it('names a folder that exists after a build and holds JavaScript', () => {
      const pattern = sourcePath(sourceLines()[0] ?? '') ?? '';
      // The part of the path before its first glob character: `./dist/` for `./dist/**/*.js`.
      const globAt = pattern.search(/[*?[{]/);
      const folder = join(packageDir, globAt === -1 ? pattern : pattern.slice(0, globAt));
      expect(pattern).not.toBe('');
      expect(existsSync(folder)).toBe(true);
      const files = readdirSync(folder, { recursive: true }).map(String);
      expect(files.some((file) => file.endsWith('.js'))).toBe(true);
    });

    it('lists tailwind.css in its package.json `files` and `exports`', () => {
      const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) as {
        files?: string[];
        exports?: Record<string, unknown>;
      };
      expect(manifest.files).toContain('tailwind.css');
      expect(manifest.exports?.['./tailwind.css']).toBe('./tailwind.css');
    });
  },
);
