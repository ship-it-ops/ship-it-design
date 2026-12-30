/**
 * Builds the files of the sandboxed frame Mermaid diagrams are drawn in, into the package's
 * `mermaid-frame` folder (outside `dist`, which tsup empties on every build):
 *
 *   node scripts/build-frame.mjs
 *
 * - `frame.js`: one classic script, the installed Mermaid's module build and the frame's runtime
 *   bundled by esbuild. Mermaid reaches the ELK layout only through one chunk, which is replaced by
 *   a stub that throws, so ELK's code is left out; the build fails if any of it is left.
 * - `frame.html`: the frame's document, whose policy lets scripts load only from the app's own
 *   site, which is how it loads `frame.js`, and which sends no referrer.
 * - `build.json`: the build id, the bundled Mermaid version, and every bundled package with its
 *   versions, which `audit-frame.mjs` checks. The id is the first 16 hex characters of the SHA-256
 *   of `frame.js` as written with a fixed placeholder in its place; the id then replaces the
 *   placeholder. tsup compiles the same id into the page code.
 * - `THIRD-PARTY-NOTICES.txt`: the licence of every package the bundle took code from, read from
 *   esbuild's metafile, with the text of its licence and notice files.
 *
 * Exit status: 0 when the frame is written, 1 when a check fails.
 */
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as esbuild from 'esbuild';

const PACKAGE_DIR = fileURLToPath(new URL('..', import.meta.url));
const ENTRY = fileURLToPath(new URL('./frame-entry.ts', import.meta.url));

/** Stands for the build id while the bundle is hashed; as long as the id, so nothing moves. */
export const BUILD_PLACEHOLDER = '%%FRAMEBUILDID%%';

/**
 * Mermaid 12.4.1's module build reaches ELK only through its chunk `elk-<hash>.mjs`, which exports
 * `render`; `elkjs` is matched as well in case a release imports it from elsewhere.
 */
const ELK_IMPORT = /(^|\/)elk-[A-Z0-9]+\.mjs$|^elkjs(\/|$)/;
const ELK_STUB =
  "export const render = () => { throw new Error('The ELK layout is not available in the diagram sandbox.'); };";
/** Text that only ELK's code carries: its package name and its Java package name. */
const ELK_TEXT = /elkjs|org\.eclipse\.elk/i;

const LICENCE_FILE = /^(licen[sc]e|copying)(\.[a-z]+)?$/i;
const NOTICE_FILE = /^notice(\.[a-z]+)?$/i;

const POLICY =
  "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";

/** The build id `frame.js` gets: its hash with the placeholder in place of the id. */
export function frameBuildId(scriptWithPlaceholder) {
  return createHash('sha256').update(scriptWithPlaceholder).digest('hex').slice(0, 16);
}

/**
 * The frame's document: scripts load only from the app's own site, which is how it loads its own,
 * and nothing else may load but data images. The policy comes first, before anything it governs;
 * the referrer policy keeps any request or navigation from the frame from naming the app's page.
 */
export function frameHtml(build) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><meta name="referrer" content="no-referrer"><script src="frame.js?v=${build}"></script></head><body></body></html>`;
}

/** The manifest of the package in `dir`, and the text of each licence or notice file in it. */
export function readPackage(dir) {
  const manifest = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const files = readdirSync(dir)
    .filter((name) => LICENCE_FILE.test(name) || NOTICE_FILE.test(name))
    .filter((name) => statSync(path.join(dir, name)).isFile())
    .sort()
    .map((name) => ({ name, text: readFileSync(path.join(dir, name), 'utf8') }));
  return { manifest, files };
}

/** Replaces the ELK chunk and `elkjs` with a module whose `render` throws. */
const stubElk = {
  name: 'stub-elk',
  setup(build) {
    build.onResolve({ filter: ELK_IMPORT }, (args) => ({ path: args.path, namespace: 'no-elk' }));
    build.onLoad({ filter: /.*/, namespace: 'no-elk' }, () => ({
      contents: ELK_STUB,
      loader: 'js',
    }));
  },
};

/**
 * The folder of each package under `node_modules` the bundle took code from. An input in a nested
 * `node_modules` belongs to the innermost package.
 */
function packageDirs(metafile) {
  const dirs = new Set();
  for (const input of Object.keys(metafile.inputs)) {
    // Inputs a plugin made up, such as the ELK stub, live in a namespace and on no disk.
    if (/^[\w-]+:/.test(input)) continue;
    const match = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(input);
    if (match) dirs.add(path.resolve(PACKAGE_DIR, match[1]));
  }
  return [...dirs];
}

/** The licence a manifest declares: its `license` string, or the types in an older `licenses`. */
function declaredLicence(manifest) {
  if (typeof manifest.license === 'string') return manifest.license;
  if (manifest.license && typeof manifest.license.type === 'string') return manifest.license.type;
  if (Array.isArray(manifest.licenses)) {
    const types = manifest.licenses.map((entry) => entry?.type).filter(Boolean);
    if (types.length > 0) return types.join(' OR ');
  }
  return undefined;
}

/** What the notices need from each bundled package, sorted by name. Throws for one with no licence. */
function bundledPackages(metafile, readPackageAt) {
  const packages = packageDirs(metafile).map((dir) => {
    const { manifest, files } = readPackageAt(dir);
    const licence = declaredLicence(manifest);
    const licenceFiles = files.filter((file) => LICENCE_FILE.test(file.name));
    const noticeFiles = files.filter((file) => NOTICE_FILE.test(file.name));
    if (!licence && licenceFiles.length === 0) {
      throw new Error(
        `build-frame: ${manifest.name ?? dir} declares no licence and has no licence file; frame.js cannot carry its notice.`,
      );
    }
    return { name: manifest.name, version: manifest.version, licence, licenceFiles, noticeFiles };
  });
  return packages.sort(
    (a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version),
  );
}

/** Each package's name with the list of its versions, both sorted; a version appears once. */
function packageVersions(packages) {
  const names = [...new Set(packages.map((pkg) => pkg.name))].sort();
  return Object.fromEntries(
    names.map((name) => {
      const versions = packages.filter((pkg) => pkg.name === name).map((pkg) => pkg.version);
      return [name, [...new Set(versions)].sort()];
    }),
  );
}

function noticesText(packages) {
  const rule = '='.repeat(80);
  const sections = packages.map((pkg) => {
    const lines = [
      rule,
      `${pkg.name}@${pkg.version}`,
      `License: ${pkg.licence ?? 'not declared; see the licence file below'}`,
    ];
    for (const file of [...pkg.licenceFiles, ...pkg.noticeFiles]) {
      lines.push('', `--- ${file.name} ---`, '', file.text.trimEnd());
    }
    return lines.join('\n');
  });
  const header = [
    'THIRD-PARTY NOTICES',
    '',
    'This file lists the packages bundled into frame.js, the script of the frame that',
    '@ship-it-ui/markdown draws Mermaid diagrams in, with the licence each declares and the text of',
    'its licence and notice files.',
    '',
    'The ELK layout engine is not included: frame.js carries a stub in its place.',
  ].join('\n');
  return `${header}\n\n${sections.join('\n\n')}\n`;
}

/**
 * Builds the frame into `outDir` and returns its build id, the bundled Mermaid version, the number
 * of bundled packages and the size of `frame.js`. Nothing is written when a check fails.
 * `readPackage` reads a bundled package's manifest and licence files (a test gives a fake one);
 * `stubElk: false` leaves ELK in, which the ELK check then refuses.
 */
export async function buildFrame(
  outDir,
  { readPackage: readPackageAt = readPackage, stubElk: withStub = true } = {},
) {
  const result = await esbuild.build({
    entryPoints: [ENTRY],
    absWorkingDir: PACKAGE_DIR,
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    metafile: true,
    write: false,
    logLevel: 'warning',
    define: { __SHIP_MERMAID_FRAME_BUILD__: JSON.stringify(BUILD_PLACEHOLDER) },
    plugins: withStub ? [stubElk] : [],
  });
  const script = result.outputFiles[0].text;

  if (ELK_TEXT.test(script)) {
    throw new Error(
      `build-frame: frame.js contains ELK's code ("${ELK_TEXT.exec(script)[0]}"); the stub did not replace every import of it.`,
    );
  }
  const placeholders = script.split(BUILD_PLACEHOLDER).length - 1;
  if (placeholders !== 1) {
    throw new Error(
      `build-frame: frame.js holds the build placeholder ${placeholders} times; it must hold it once.`,
    );
  }

  const packages = bundledPackages(result.metafile, readPackageAt);
  const mermaid = packages.find((pkg) => pkg.name === 'mermaid');
  if (!mermaid) throw new Error('build-frame: Mermaid is not among the bundled packages.');

  const build = frameBuildId(script);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, 'frame.js'), script.replace(BUILD_PLACEHOLDER, build));
  writeFileSync(path.join(outDir, 'frame.html'), frameHtml(build));
  writeFileSync(
    path.join(outDir, 'build.json'),
    `${JSON.stringify({ build, mermaid: mermaid.version, packages: packageVersions(packages) }, null, 2)}\n`,
  );
  writeFileSync(path.join(outDir, 'THIRD-PARTY-NOTICES.txt'), noticesText(packages));
  return {
    build,
    mermaid: mermaid.version,
    packages: packages.length,
    bytes: Buffer.byteLength(script),
  };
}

/** Whether node was started with this file, rather than a test or script importing it. */
function runAsScript() {
  if (process.argv[1] === undefined) return false;
  try {
    return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}

if (runAsScript()) {
  const outDir = path.join(PACKAGE_DIR, 'mermaid-frame');
  try {
    const { build, mermaid, packages, bytes } = await buildFrame(outDir);
    console.log(
      `build-frame: ${path.relative(PACKAGE_DIR, outDir)} built, id ${build}, Mermaid ${mermaid}, ${packages} packages, frame.js ${bytes} bytes`,
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
