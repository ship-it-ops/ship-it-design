import { mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { themeScript, type ThemeControllerOptions } from '@ship-it-ui/ui/theme';
import { build, type Plugin } from 'vite';
import { afterEach, expect, it } from 'vitest';

// The plugin the docs show for a Vite app. Keep its names and values: the docs copy it.
const theme = {
  storageKey: 'my-app-theme',
  defaultMode: 'system',
} as const satisfies ThemeControllerOptions;
const themeScriptPlugin: Plugin = {
  name: 'ship-it-theme-script',
  transformIndexHtml: () => [
    { tag: 'script', children: themeScript(theme), injectTo: 'head-prepend' },
  ],
};

let root: string | undefined;

afterEach(async () => {
  if (root) await rm(root, { recursive: true, force: true });
  root = undefined;
});

it('puts the theme script first in <head> of the built page', async () => {
  // The real path: on macOS the temporary folder sits behind a symlink, and Vite's HTML step
  // refuses a page whose resolved path is not under `root` as given.
  root = await realpath(await mkdtemp(join(tmpdir(), 'theme-vite-')));
  const outDir = join(root, 'dist');
  await writeFile(
    join(root, 'index.html'),
    '<!doctype html><html><head><title>t</title></head><body><div id="root"></div><script type="module" src="./main.js"></script></body></html>',
  );
  await writeFile(join(root, 'main.js'), "document.getElementById('root').textContent = 'ok';\n");

  await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [themeScriptPlugin],
    build: { outDir, emptyOutDir: true },
  });

  const html = await readFile(join(outDir, 'index.html'), 'utf8');
  const first = /<head>\s*<script>([\s\S]*?)<\/script>/.exec(html);
  expect(first, html).not.toBeNull();
  expect(first?.[1]).toBe(themeScript(theme));
});
