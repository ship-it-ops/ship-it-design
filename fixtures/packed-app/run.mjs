/**
 * Packs every published package as npm would receive it, installs the tarballs in a copy of the
 * app in `app/`, and runs each check in `checks/` on the result:
 *
 *   node fixtures/packed-app/run.mjs [--no-build] [--only <name>[,<name>]] [--keep]
 *
 * It publishes nothing. Exit status: 0 when every check passes, 1 when one fails or the app cannot
 * be packed or installed.
 */
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const APP_SOURCE = fileURLToPath(new URL('./app', import.meta.url));
const CHECKS_DIR = new URL('./checks/', import.meta.url);

/** What an install or a build run by hand in `app/` leaves there. */
const NOT_COPIED = new Set(['node_modules', 'dist', 'tarballs', '.ship-it']);

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function readManifest(dir) {
  return JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
}

function publishedPackageDirs() {
  const root = path.join(REPO_ROOT, 'packages');
  return readdirSync(root)
    .map((name) => path.join(root, name))
    .filter((dir) => existsSync(path.join(dir, 'package.json')) && !readManifest(dir).private);
}

/** Packs one package to `<tarballsDir>/<short name>.tgz` and unpacks that under `unpackedDir`. */
function packPackage(packageDir, tarballsDir, unpackedDir) {
  const shortName = readManifest(packageDir).name.split('/').pop();
  const dir = path.join(unpackedDir, shortName);
  mkdirSync(dir, { recursive: true });

  // The name pnpm gives the tarball holds the version, so it is packed alone and then renamed.
  const packedDir = mkdtempSync(path.join(unpackedDir, 'pack-'));
  execFileSync('pnpm', ['pack', '--pack-destination', packedDir], {
    cwd: packageDir,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  const [packed] = readdirSync(packedDir);
  const tarball = path.join(tarballsDir, `${shortName}.tgz`);
  renameSync(path.join(packedDir, packed), tarball);
  rmSync(packedDir, { recursive: true });

  run('tar', ['-xzf', tarball, '-C', dir, '--strip-components=1']);
  const manifest = readManifest(dir);
  return { name: manifest.name, manifest, dir };
}

/** The names of the checks to run, in order. */
function selectChecks(only) {
  const all = readdirSync(CHECKS_DIR)
    .filter((file) => file.endsWith('.mjs'))
    .map((file) => path.basename(file, '.mjs'))
    .sort();
  if (only === undefined) return all;

  const wanted = only.split(',');
  const unknown = wanted.filter((name) => !all.includes(name));
  if (unknown.length > 0) {
    throw new Error(`No check named "${unknown.join('", "')}". There are: ${all.join(', ')}.`);
  }
  return all.filter((name) => wanted.includes(name));
}

/** Runs one check, prints its result and returns whether it passed. */
async function runCheck(fileName, context) {
  const check = await import(new URL(`${fileName}.mjs`, CHECKS_DIR));
  try {
    await check.run(context);
    console.log(`ok ${check.name}`);
    return true;
  } catch (error) {
    // A command that fails puts what it wrote to stdout beside the message; tsc reports there.
    const reason = [error.message, error.stdout?.toString()].filter(Boolean).join('\n');
    console.log(`FAIL ${check.name}: ${reason}`);
    return false;
  }
}

const { values: options } = parseArgs({
  options: {
    'no-build': { type: 'boolean', default: false },
    only: { type: 'string' },
    keep: { type: 'boolean', default: false },
  },
});
const checks = selectChecks(options.only);

if (!options['no-build']) {
  run(
    'pnpm',
    ['exec', 'turbo', 'run', 'build', '--filter=./packages/*', '--concurrency=3'],
    REPO_ROOT,
  );
}

// Outside the repository, or pnpm would find the workspace.
const workDir = mkdtempSync(path.join(realpathSync(tmpdir()), 'packed-app-'));
try {
  const appDir = path.join(workDir, 'app');
  const tarballsDir = path.join(appDir, 'tarballs');
  cpSync(APP_SOURCE, appDir, {
    recursive: true,
    filter: (source) => !NOT_COPIED.has(path.relative(APP_SOURCE, source)),
  });
  mkdirSync(tarballsDir);

  const packages = publishedPackageDirs().map((dir) =>
    packPackage(dir, tarballsDir, path.join(workDir, 'unpacked')),
  );
  run(
    'pnpm',
    ['install', '--ignore-workspace', '--no-frozen-lockfile', '--ignore-scripts'],
    appDir,
  );
  // The app's stylesheet imports what this writes.
  run('pnpm', ['exec', 'shipit', 'build-tokens'], appDir);

  for (const fileName of checks) {
    const passed = await runCheck(fileName, { appDir, packages, repoRoot: REPO_ROOT });
    if (!passed) process.exitCode = 1;
  }
} finally {
  if (options.keep) console.log(`Kept ${workDir}`);
  else rmSync(workDir, { recursive: true, force: true });
}
