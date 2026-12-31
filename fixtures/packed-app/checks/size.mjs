/** A page that uses one component of the package root ships that component, not the library. */
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

export const name = 'size';

/** React and React DOM included. 1 kB is 1000 bytes. */
const LIMIT_KB = 100;

/** Builds one page with none of the app's configuration and returns its gzipped JavaScript in kB. */
async function builtSize(vite, appDir, page) {
  const outDir = path.join(appDir, 'dist-sizes', path.parse(page).name);
  await vite.build({
    root: appDir,
    configFile: false,
    logLevel: 'error',
    build: { outDir, rollupOptions: { input: path.join(appDir, 'sizes', page) } },
  });

  const scripts = readdirSync(outDir, { recursive: true }).filter((file) => file.endsWith('.js'));
  if (scripts.length === 0) throw new Error(`vite wrote no .js file for sizes/${page}`);
  const bytes = scripts
    .map((file) => gzipSync(readFileSync(path.join(outDir, file))).length)
    .reduce((total, size) => total + size, 0);
  return bytes / 1000;
}

export async function run({ appDir }) {
  // The app's own vite, not the one this repository uses.
  const fromApp = createRequire(path.join(appDir, 'package.json'));
  const vite = await import(pathToFileURL(fromApp.resolve('vite')));

  const pages = readdirSync(path.join(appDir, 'sizes')).sort();
  if (pages.length === 0) throw new Error('There is no page in sizes/');

  const tooLarge = [];
  for (const page of pages) {
    const size = await builtSize(vite, appDir, page);
    const line = `sizes/${page}: ${size.toFixed(1)} kB gzipped`;
    console.log(line);
    if (size > LIMIT_KB) tooLarge.push(line);
  }
  if (tooLarge.length > 0) throw new Error(`Over ${LIMIT_KB} kB:\n${tooLarge.join('\n')}`);
}
