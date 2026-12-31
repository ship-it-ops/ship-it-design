// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  BUILD_PLACEHOLDER,
  buildFrame,
  inlinedPackages,
  mergedPackages,
  readPackage,
  sourceImports,
} from './build-frame.mjs';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
const CHECK_FRAME = path.join(SCRIPTS, 'check-frame.mjs');
const BIN = path.join(SCRIPTS, '..', 'bin', 'ship-it-mermaid-frame.mjs');
const FRAME_FILES = ['THIRD-PARTY-NOTICES.txt', 'frame.html', 'frame.js'];

// Each build bundles all of Mermaid.
const BUILD_TIMEOUT = 60_000;

let tmp: string;
let frameDir: string;
let build: string;

const read = (file: string) => readFileSync(file, 'utf8');
const runNode = (script: string, args: string[]) =>
  spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

beforeAll(async () => {
  tmp = mkdtempSync(path.join(tmpdir(), 'ship-it-mermaid-frame-'));
  frameDir = path.join(tmp, 'mermaid-frame');
  ({ build } = await buildFrame(frameDir));
}, BUILD_TIMEOUT);

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

describe('the frame build', () => {
  it('writes the frame, its build record and its notices', () => {
    expect(readdirSync(frameDir).sort()).toEqual([
      'THIRD-PARTY-NOTICES.txt',
      'build.json',
      'frame.html',
      'frame.js',
    ]);
  });

  it('writes a document whose policy allows only scripts of its own site, that sends no referrer, and that loads its script with the build id', () => {
    expect(read(path.join(frameDir, 'frame.html'))).toBe(
      `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><meta name="referrer" content="no-referrer"><script src="frame.js?v=${build}"></script></head><body></body></html>`,
    );
  });

  it('leaves the ELK layout engine out of frame.js', () => {
    const script = read(path.join(frameDir, 'frame.js'));
    expect(script).not.toMatch(/elkjs/i);
    expect(script).not.toMatch(/org\.eclipse\.elk/i);
    expect(script).toContain('The ELK layout is not available in the diagram sandbox.');
  });

  it(
    'fails on the ELK check, and writes nothing, when the stub is turned off',
    async () => {
      const outDir = path.join(tmp, 'with-elk');
      await expect(buildFrame(outDir, { stubElk: false })).rejects.toThrow(/ELK/);
      expect(existsSync(outDir)).toBe(false);
    },
    BUILD_TIMEOUT,
  );
});

describe('the build id', () => {
  it('is the first 16 hex characters of the hash of frame.js with the placeholder in its place', () => {
    const record = JSON.parse(read(path.join(frameDir, 'build.json')));
    const script = read(path.join(frameDir, 'frame.js'));

    expect(record).toEqual({
      build,
      mermaid: expect.stringMatching(/^\d+\.\d+\.\d+/),
      packages: expect.objectContaining({ mermaid: [record.mermaid] }),
    });
    expect(build).toMatch(/^[0-9a-f]{16}$/);
    expect(BUILD_PLACEHOLDER).toHaveLength(16);
    expect(script.split(build)).toHaveLength(2);
    const hash = createHash('sha256')
      .update(script.replace(build, BUILD_PLACEHOLDER))
      .digest('hex');
    expect(hash.slice(0, 16)).toBe(build);
  });
});

describe('the record of the bundled packages', () => {
  const packages = (dir = frameDir): Record<string, string[]> =>
    JSON.parse(read(path.join(dir, 'build.json'))).packages;
  /** The record as `name@version` lines, in its own order. */
  const recorded = () =>
    Object.entries(packages()).flatMap(([name, versions]) =>
      versions.map((version) => `${name}@${version}`),
    );

  it('lists the packages the notices have a section for, with their versions', () => {
    const notices = read(path.join(frameDir, 'THIRD-PARTY-NOTICES.txt'));
    const headings = [...notices.matchAll(/^={80}\n(\S+@\S+)\nLicense: /gm)].map(
      ([, heading]) => heading,
    );
    expect(headings.length).toBeGreaterThan(0);
    expect(recorded().sort()).toEqual([...new Set(headings)].sort());
  });

  it('lists the packages Mermaid was published with merged into its files, with their notices', () => {
    const notices = read(path.join(frameDir, 'THIRD-PARTY-NOTICES.txt'));
    const script = read(path.join(frameDir, 'frame.js'));
    // Text of their own that minifying keeps, so they are known to be in the frame.
    expect(script).toContain('YAMLException');
    expect(script).toContain('LangiumParser');
    for (const name of ['js-yaml', 'fastdom', 'langium', 'vscode-uri']) {
      expect(packages()).toHaveProperty(name, [expect.stringMatching(/^\d+\.\d+\.\d+$/)]);
      expect(notices).toContain(`\n${name}@${packages()[name]?.[0]}\nLicense: MIT\n`);
    }
    expect(notices).toContain('Vitaly Puzrin');
    // Mermaid's own notices, for the code it ported.
    expect(notices).toContain('--- THIRD_PARTY_NOTICES ---');
  });

  it('lists the packages that other bundled packages were published with merged into their files', () => {
    const notices = read(path.join(frameDir, 'THIRD-PARTY-NOTICES.txt'));
    const script = read(path.join(frameDir, 'frame.js'));
    // Text of four of them that minifying keeps.
    for (const text of ['nlargest', 'Param not a number', 'Path must be a string', 'Bad segment']) {
      expect(script).toContain(text);
    }
    const merged = {
      delaunator: 'ISC',
      fmin: 'BSD-3-Clause',
      'hachure-fill': 'MIT',
      'gl-matrix': 'MIT',
      heap: 'MIT',
      internmap: 'ISC',
      lodash: 'MIT',
      'path-browserify': 'MIT',
      'path-data-parser': 'MIT',
      'points-on-curve': 'MIT',
      'points-on-path': 'MIT',
      'robust-predicates': 'Unlicense',
    };
    for (const [name, licence] of Object.entries(merged)) {
      expect(notices).toContain(`\n${name}@${packages()[name]?.at(-1)}\nLicense: ${licence}\n`);
    }
  });

  it('knows what a package has merged only for the version that was looked at', () => {
    const host = (name: string, version: string, dependencies = {}) => ({
      manifest: { name, version, dependencies },
      imported: new Set(['used']),
    });
    expect(mergedPackages([host('@upsetjs/venn.js', '2.0.0')])).toEqual([
      { name: 'fmin', version: '0.0.4' },
    ]);
    expect(() => mergedPackages([host('@upsetjs/venn.js', '2.0.1')])).toThrow(/venn\.js@2\.0\.1/);
    // A dependency that is declared and never imported was merged, or is not needed here.
    expect(mergedPackages([host('a', '1.0.0', { used: '1', '@types/x': '1' })])).toEqual([]);
    expect(() => mergedPackages([host('a', '1.0.0', { hidden: '1' })])).toThrow(
      /a@1\.0\.0.*hidden/,
    );
    // So was one that only its source imports, which it may declare for development alone.
    const withSource = (...source: string[]) => ({ ...host('a', '1.0.0'), source });
    expect(mergedPackages([withSource('a', 'used')])).toEqual([]);
    expect(() => mergedPackages([withSource('used', 'dev-only')])).toThrow(/a@1\.0\.0.*dev-only/);
  });

  it('reads what the published source of a package imports', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'source-imports-'));
    try {
      expect([...sourceImports(dir)]).toEqual([]);
      mkdirSync(path.join(dir, 'src/deep'), { recursive: true });
      const sources = {
        'index.ts': "import { a, // don't\n b } from '@scope/one/deep'; export * from 'two'; a(b);",
        'deep/own.mjs': "import 'three';\n/*\nimport x from 'comment';\n*/ import '~/alias';",
        'common.js':
          "'use strict'; const four = require('four'); import('five'); require('./own');",
        'types.ts': "import type { T } from 'types-only'; import { type U } from 'types-too';",
        'index.test.ts': "import 'test-only';",
        'index.d.ts': "import 'declared-only';",
      };
      for (const [file, text] of Object.entries(sources)) {
        writeFileSync(path.join(dir, 'src', file), text);
      }
      const expected = ['@scope/one', 'five', 'four', 'three', 'two'];
      expect([...sourceImports(dir)].sort()).toEqual(expected);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reads the name and version of a merged package from the comment before it', () => {
    const text = [
      '// ../../node_modules/.pnpm/js-yaml@4.3.2/node_modules/js-yaml/dist/js-yaml.mjs',
      '  // ../../node_modules/.pnpm/@chevrotain+gast@13.2.0/node_modules/@chevrotain/gast/lib/api.js',
      '// ../../node_modules/.pnpm/allstar@0.5.0_chevrotain@13.2.0/node_modules/allstar/lib/a.js',
      '// ../../node_modules/.pnpm/fastdom@1.0.12_patch_hash=10bad5/node_modules/fastdom/fastdom.js',
      '// src/diagrams/flow.ts',
      'const path = "x"; // node_modules/none/of/these',
    ].join('\n');
    expect(inlinedPackages(text).map(({ name, version }) => `${name}@${version}`)).toEqual([
      'js-yaml@4.3.2',
      '@chevrotain/gast@13.2.0',
      'allstar@0.5.0',
      'fastdom@1.0.12',
    ]);
    expect(() => inlinedPackages('// ../node_modules/js-yaml/dist/js-yaml.mjs')).toThrow(/version/);
  });

  // When this fails, the frame bundles other packages or versions than it did. Update the list with
  //   pnpm --filter @ship-it-ui/markdown exec vitest run scripts/build-frame.test.ts -u
  // and name the packages whose version changed in a changeset.
  it('is the committed list, frame-packages.txt', async () => {
    await expect(`${recorded().join('\n')}\n`).toMatchFileSnapshot('./frame-packages.txt');
  });

  it(
    'sorts the names, and lists each version of a package once, sorted',
    async () => {
      const outDir = path.join(tmp, 'several-versions');
      const versions: Record<string, string> = {
        khroma: '2.0.0',
        dompurify: '1.0.0',
        stylis: '2.0.0',
      };
      const withFake = (dir: string) => {
        const real = readPackage(dir);
        const version = versions[path.basename(dir)];
        return version
          ? { ...real, manifest: { ...real.manifest, name: 'a-fake', version } }
          : real;
      };
      await buildFrame(outDir, { readPackage: withFake });
      const names = Object.keys(packages(outDir));
      expect(names).toEqual([...names].sort());
      expect(packages(outDir)['a-fake']).toEqual(['1.0.0', '2.0.0']);
    },
    BUILD_TIMEOUT,
  );
});

describe('check-frame.mjs', () => {
  /** A package folder holding a copy of the built frame and the given `dist` files. */
  function packageWith(name: string, dist: Record<string, string>, record = { build }): string {
    const dir = path.join(tmp, name);
    mkdirSync(path.join(dir, 'mermaid-frame'), { recursive: true });
    mkdirSync(path.join(dir, 'dist'), { recursive: true });
    copyFileSync(path.join(frameDir, 'frame.js'), path.join(dir, 'mermaid-frame', 'frame.js'));
    writeFileSync(path.join(dir, 'mermaid-frame', 'build.json'), JSON.stringify(record));
    for (const [file, text] of Object.entries(dist))
      writeFileSync(path.join(dir, 'dist', file), text);
    return dir;
  }

  it('passes when dist/mermaid.js carries the id', () => {
    const dir = packageWith('id-in-entry', {
      'mermaid.js': `var FRAME_BUILD = "${build}";\nexport { FRAME_BUILD };\n`,
    });
    const result = runNode(CHECK_FRAME, [dir]);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('passes when only a chunk dist/mermaid.js imports carries the id', () => {
    const dir = packageWith('id-in-chunk', {
      'mermaid.js':
        'import { a as FRAME_BUILD } from "./chunk-AB12CD34.js";\nexport { FRAME_BUILD };\n',
      'chunk-AB12CD34.js': `var FRAME_BUILD = "${build}";\nexport { FRAME_BUILD as a };\n`,
    });
    const result = runNode(CHECK_FRAME, [dir]);
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('fails when neither dist/mermaid.js nor a chunk it imports carries the id', () => {
    const dir = packageWith('id-elsewhere', {
      'mermaid.js': 'import { a as label } from "./chunk-AB12CD34.js";\nexport { label };\n',
      'chunk-AB12CD34.js': 'var label = "diagram";\nexport { label as a };\n',
      // A chunk only the other entry imports.
      'chunk-EF56GH78.js': `var FRAME_BUILD = "${build}";\nexport { FRAME_BUILD as b };\n`,
    });
    const result = runNode(CHECK_FRAME, [dir]);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/neither .*mermaid\.js nor a chunk it imports carries build/);
  });

  it('fails when build.json names an id that is not the hash of frame.js', () => {
    const other = '0123456789abcdef';
    const dir = packageWith(
      'id-not-the-hash',
      { 'mermaid.js': `var FRAME_BUILD = "${other}";\nexport { FRAME_BUILD };\n` },
      { build: other },
    );
    const result = runNode(CHECK_FRAME, [dir]);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/is not the id of .*frame\.js/);
  });
});

describe('the third-party notices', () => {
  const notices = () => read(path.join(frameDir, 'THIRD-PARTY-NOTICES.txt'));
  /** The notice of one package: from its name line to the next rule. */
  const section = (name: string) => {
    const text = notices();
    const start = text.search(new RegExp(`^${name}@`, 'm'));
    expect(start).toBeGreaterThan(-1);
    const end = text.indexOf('\n=====', start);
    return text.slice(start, end === -1 ? undefined : end);
  };

  it('names the licences of the bundled packages', () => {
    for (const licence of ['MIT', 'ISC', 'Apache-2.0', 'BSD-3-Clause', 'MPL-2.0']) {
      expect(notices()).toMatch(new RegExp(`^License: .*\\b${licence}\\b`, 'm'));
    }
  });

  it("holds khroma's lower-case licence file, though its manifest declares no licence", () => {
    const khroma = section('khroma');
    expect(khroma).toContain('--- license ---');
    expect(khroma).toContain('Copyright (c) 2019-present Fabio Spampinato, Andrew Maney');
    expect(khroma).toContain('Permission is hereby granted, free of charge');
  });

  it("holds dompurify's licence text", () => {
    const dompurify = section('dompurify');
    expect(dompurify).toMatch(/^License: \(MPL-2\.0 OR Apache-2\.0\)$/m);
    expect(dompurify).toContain('Licensed under the Apache License, Version 2.0');
  });

  it('says the ELK layout engine is not included, and names neither elkjs nor its licence', () => {
    expect(notices()).toContain('The ELK layout engine is not included');
    expect(notices()).not.toMatch(/elkjs/i);
    expect(notices()).not.toContain('EPL-2.0');
  });

  it(
    'stops the build, naming the package, when a bundled package has neither a licence nor a licence file',
    async () => {
      const outDir = path.join(tmp, 'unlicensed');
      const withFake = (dir: string) =>
        path.basename(dir) === 'khroma'
          ? { manifest: { name: 'fake-unlicensed-package', version: '1.0.0' }, files: [] }
          : readPackage(dir);
      await expect(buildFrame(outDir, { readPackage: withFake })).rejects.toThrow(
        /fake-unlicensed-package/,
      );
      expect(existsSync(outDir)).toBe(false);
    },
    BUILD_TIMEOUT,
  );
});

describe('ship-it-mermaid-frame', () => {
  /** A copy of the command in `<root>/bin`, so it reads `<root>/mermaid-frame`. */
  function commandIn(root: string): string {
    mkdirSync(path.join(root, 'bin'), { recursive: true });
    const copy = path.join(root, 'bin', 'ship-it-mermaid-frame.mjs');
    copyFileSync(BIN, copy);
    return copy;
  }

  it('copies the three files into a new folder and prints each path', () => {
    const command = commandIn(tmp);
    const target = path.join(tmp, 'public', 'mermaid');
    const result = runNode(command, [target]);

    expect(result.status).toBe(0);
    expect(readdirSync(target).sort()).toEqual(FRAME_FILES);
    for (const file of FRAME_FILES) {
      expect(result.stdout).toContain(path.join(target, file));
      expect(read(path.join(target, file))).toBe(read(path.join(frameDir, file)));
    }
  });

  it('prints its usage and exits 1 with no folder', () => {
    const result = runNode(commandIn(tmp), []);
    expect(result.status).toBe(1);
    expect(result.stderr.trim()).toBe('usage: ship-it-mermaid-frame <folder>');
  });

  it('says the package was not built, and exits 1, when the frame folder is missing', () => {
    const root = path.join(tmp, 'unbuilt');
    const target = path.join(tmp, 'unbuilt-target');
    const result = runNode(commandIn(root), [target]);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/not built/);
    expect(existsSync(target)).toBe(false);
  });
});
