/** The app ships the package's font files with `globals.css`, and none with `globals.no-fonts.css`. */
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const name = 'fonts';

const DEFAULT_STYLESHEET = '@ship-it-ui/ui/styles/globals.css';

/** For each stylesheet of the package, the number of `woff2` files the built app has. */
const FONT_FILES = {
  [DEFAULT_STYLESHEET]: 20,
  '@ship-it-ui/ui/styles/globals.no-fonts.css': 0,
};

/** Builds the app with `stylesheet` in place of `globals.css`, and returns its font files and CSS. */
async function buildWith(vite, appDir, stylesheet) {
  const appCss = path.join(appDir, 'src', 'app.css');
  const source = readFileSync(appCss, 'utf8');
  if (!source.includes(`'${DEFAULT_STYLESHEET}'`)) {
    throw new Error(`src/app.css does not import '${DEFAULT_STYLESHEET}'`);
  }

  // The copy sits beside the original, so that its relative paths still hold. The output goes
  // outside the app, or Tailwind would read the classes in it during the builds that follow.
  const copy = path.join(appDir, 'src', 'app.fonts-check.css');
  const outDir = mkdtempSync(path.join(realpathSync(tmpdir()), 'packed-app-fonts-'));
  try {
    writeFileSync(copy, source.replace(`'${DEFAULT_STYLESHEET}'`, `'${stylesheet}'`));
    await vite.build({
      root: appDir,
      logLevel: 'error',
      plugins: [
        {
          name: 'use-the-copy-of-app-css',
          enforce: 'pre',
          resolveId: (id) => (id === './app.css' ? copy : undefined),
        },
      ],
      build: { outDir, emptyOutDir: true },
    });

    const files = readdirSync(outDir, { recursive: true });
    return {
      fonts: files.filter((file) => file.endsWith('.woff2')).length,
      css: files
        .filter((file) => file.endsWith('.css'))
        .map((file) => readFileSync(path.join(outDir, file), 'utf8'))
        .join('\n'),
    };
  } finally {
    rmSync(copy, { force: true });
    rmSync(outDir, { recursive: true, force: true });
  }
}

export async function run({ appDir }) {
  // The app's own vite, not the one this repository uses.
  const fromApp = createRequire(path.join(appDir, 'package.json'));
  const vite = await import(pathToFileURL(fromApp.resolve('vite')));

  const problems = [];
  for (const [stylesheet, expected] of Object.entries(FONT_FILES)) {
    const { fonts, css } = await buildWith(vite, appDir, stylesheet);
    console.log(`${stylesheet}: ${fonts} woff2 files`);
    if (fonts !== expected) {
      problems.push(`${stylesheet} gives ${fonts} woff2 files, not ${expected}`);
    }
    // A build that lost its stylesheet has no fonts either.
    if (!/\.bg-primary\s*[,{]/.test(css)) {
      problems.push(`${stylesheet} gives no rule for .bg-primary`);
    }
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));
}
