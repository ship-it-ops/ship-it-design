/**
 * Checks that a package's built page code and its built frame belong to the same build:
 *
 *   node scripts/check-frame.mjs [package folder]
 *
 * The folder defaults to the package this script is in. It reads the build id from
 * `mermaid-frame/build.json`, then checks that the id follows the rule `build-frame.mjs` makes it
 * by (the first 16 hex characters of the SHA-256 of `frame.js` with the placeholder in its place)
 * and that `dist/mermaid.js`, or a chunk it imports (tsup moves code the entries share into
 * `chunk-*.js` files), carries it. A page compiled against another frame build would refuse the
 * frame it is served with.
 *
 * Exit status: 0 when both hold, 1 when either fails or a file is missing.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { BUILD_PLACEHOLDER, frameBuildId } from './build-frame.mjs';

/** The chunks a module imports statically: `import … from "./chunk-X.js"` or `import "./chunk-X.js"`. */
const CHUNK_IMPORT = /\b(?:from|import)\s*["'](\.\/chunk-[\w-]+\.js)["']/g;

function fail(message) {
  console.error(`check-frame: ${message}`);
  process.exit(1);
}

function readOrFail(file, hint) {
  if (!existsSync(file)) fail(`${file} does not exist; ${hint}.`);
  return readFileSync(file, 'utf8');
}

/** `dist/mermaid.js` and every chunk it reaches through static imports. */
function mermaidEntryFiles(distDir) {
  const seen = new Set();
  const pending = ['mermaid.js'];
  const files = [];
  while (pending.length > 0) {
    const name = pending.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    const file = path.join(distDir, name);
    const text = readOrFail(file, 'run the package build first');
    files.push({ file, text });
    for (const [, chunk] of text.matchAll(CHUNK_IMPORT)) pending.push(path.basename(chunk));
  }
  return files;
}

const packageDir = path.resolve(process.argv[2] ?? fileURLToPath(new URL('..', import.meta.url)));
const frameDir = path.join(packageDir, 'mermaid-frame');
const hint = 'run node scripts/build-frame.mjs first';

const { build } = JSON.parse(readOrFail(path.join(frameDir, 'build.json'), hint));
if (typeof build !== 'string' || !/^[0-9a-f]{16}$/.test(build)) {
  fail(`${path.join(frameDir, 'build.json')} holds no 16-character build id.`);
}

const script = readOrFail(path.join(frameDir, 'frame.js'), hint);
const occurrences = script.split(build).length - 1;
if (occurrences !== 1 || frameBuildId(script.replace(build, BUILD_PLACEHOLDER)) !== build) {
  fail(
    `build ${build} in build.json is not the id of ${path.join(frameDir, 'frame.js')}; rebuild the frame.`,
  );
}

const distDir = path.join(packageDir, 'dist');
const carrier = mermaidEntryFiles(distDir).find(({ text }) => text.includes(build));
if (!carrier) {
  fail(
    `neither ${path.join(distDir, 'mermaid.js')} nor a chunk it imports carries build ${build}; the page code was compiled against another frame build.`,
  );
}

console.log(
  `check-frame: build ${build} matches frame.js and ${path.relative(packageDir, carrier.file)}`,
);
