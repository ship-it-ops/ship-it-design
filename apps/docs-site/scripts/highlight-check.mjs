/**
 * Highlight check: confirms, in Chrome, that the focused item of each keyboard list draws the
 * inset focus ring. For DropdownMenu, ContextMenu, Menubar, Select, Combobox and CommandPalette it
 * opens the first example on the list's docs page by keyboard, moves the highlight with ArrowDown,
 * and reads the highlighted item (`[data-highlighted]`) or active option (the one the input's
 * `aria-activedescendant` names). The item passes when its computed `box-shadow` holds an inset
 * layer of 2px in the computed `--color-focus-ring`. The list passes when, besides, another item
 * of the same list that is neither highlighted nor active holds no inset layer in that colour, so
 * a ring drawn on every item fails. It runs in normal colours, once in the dark docs theme and
 * once in the light one.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/highlight-check.mjs
 *
 * For each list and theme it prints one line: `ok <list> <theme>`; `FAIL <list> <theme>
 * <box-shadow>` (the focused item has no ring); `FAIL <list> <theme> (unfocused item has the
 * ring)`; `FAIL <list> <theme> (no unfocused item to compare)` (the list has no other item to
 * check, so a ring on every item could not be ruled out); or `FAIL <list> <theme> (could not
 * open: <reason>)`. It serves the export on 127.0.0.1 only and the browser loads nothing from any
 * other origin. Exit status: 0 when every list passes, 1 when one fails or cannot be opened.
 */
/* global window, document, getComputedStyle, requestAnimationFrame, OffscreenCanvas -- used by the functions that run in the page */
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveExportPath } from './focus-sweep.mjs';

const OUT = fileURLToPath(new URL('../out', import.meta.url));
const THEMES = ['dark', 'light'];
const VIEWPORT = { width: 1280, height: 900 };
const NO_MOTION_CSS = '*,*::before,*::after{transition:none!important;animation:none!important}';
/** The limit on each wait for a list to open or an item to be highlighted. */
const WAIT_LIMIT = 5_000;
/** A highlighted item inside an open menu or listbox (not a menubar trigger). */
const HIGHLIGHTED = '[role=menu] [data-highlighted], [role=listbox] [data-highlighted]';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

class OpenError extends Error {}

// ---------------------------------------------------------------------------------------------
// The lists: how to open each by keyboard and how to find its focused item

/** Presses ArrowDown in an open menu or listbox and waits for an item to be highlighted. */
async function moveInMenu(page) {
  await page.keyboard.press('ArrowDown');
  await waitFor(page, HIGHLIGHTED, 'no highlighted item after ArrowDown');
}

const LISTS = [
  {
    name: 'DropdownMenu',
    page: '/components/dropdown-menu',
    find: 'highlighted',
    async open(page, preview) {
      await focus(preview.getByRole('button').first(), 'the trigger');
      await page.keyboard.press('Enter');
      await waitFor(page, '[role=menu]', 'Enter opened no menu');
      await moveInMenu(page);
    },
  },
  {
    name: 'ContextMenu',
    page: '/components/context-menu',
    find: 'highlighted',
    async open(page, preview) {
      await focus(preview.getByRole('button').first(), 'the card button');
      await page.keyboard.press('Enter');
      await waitFor(page, '[role=menu]', 'Enter opened no menu');
      await moveInMenu(page);
    },
  },
  {
    name: 'Menubar',
    page: '/patterns/menubar',
    find: 'highlighted',
    async open(page, preview) {
      await focus(preview.getByRole('menuitem').first(), 'the first trigger');
      await page.keyboard.press('Enter');
      if (!(await appears(page, '[role=menu]'))) {
        await page.keyboard.press('ArrowDown');
        await waitFor(page, '[role=menu]', 'neither Enter nor ArrowDown opened a menu');
      }
      await moveInMenu(page);
    },
  },
  {
    name: 'Select',
    page: '/components/select',
    find: 'highlighted',
    async open(page, preview) {
      await focus(preview.getByRole('combobox').first(), 'the trigger');
      await page.keyboard.press('Enter');
      await waitFor(page, '[role=listbox]', 'Enter opened no listbox');
      await moveInMenu(page);
    },
  },
  {
    name: 'Combobox',
    page: '/patterns/combobox',
    find: 'active',
    async open(page, preview) {
      await focus(preview.getByRole('combobox').first(), 'the input');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
    },
  },
  {
    name: 'CommandPalette',
    page: '/patterns/command-palette',
    find: 'active',
    async open(page, preview) {
      // The example starts open; when it is closed, its button opens it.
      if (!(await appears(page, '[role=dialog]'))) {
        await focus(preview.getByRole('button').first(), 'the open button');
        await page.keyboard.press('Enter');
        await waitFor(page, '[role=dialog]', 'Enter opened no palette');
      }
      await focus(page.locator('[role=dialog] [aria-activedescendant]').first(), 'the input');
      await page.keyboard.press('ArrowDown');
    },
  },
];

async function focus(locator, what) {
  try {
    await locator.focus({ timeout: WAIT_LIMIT });
  } catch {
    throw new OpenError(`cannot focus ${what}`);
  }
}

async function appears(page, selector) {
  try {
    await page.waitForSelector(selector, { state: 'visible', timeout: 1_000 });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(page, selector, problem) {
  try {
    await page.waitForSelector(selector, { state: 'visible', timeout: WAIT_LIMIT });
  } catch {
    throw new OpenError(problem);
  }
}

// ---------------------------------------------------------------------------------------------
// In the page

/**
 * The focused item's computed `box-shadow`, whether one of its layers is an inset 2px ring in the
 * computed `--color-focus-ring`, and whether another item of the same list that is neither
 * highlighted nor active has an inset layer in that colour (`null` when the list has no such
 * item); or `null` when there is no focused item. It is serialised into the page, so it uses
 * nothing from this module.
 */
async function readItem(find) {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  let item;
  if (find === 'highlighted') {
    item = document.querySelector(
      '[role=menu] [data-highlighted], [role=listbox] [data-highlighted]',
    );
  } else {
    const id = document.activeElement?.getAttribute('aria-activedescendant');
    item = id ? document.getElementById(id) : null;
    if (item?.getAttribute('role') !== 'option') item = null;
  }
  if (!item) return null;

  /** A CSS colour as sRGB bytes `[r, g, b, a]`, or `null` when the canvas cannot parse it. */
  const toRgba = (color) => {
    const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
    const sentinel = '#010203';
    ctx.fillStyle = sentinel;
    ctx.fillStyle = color;
    if (ctx.fillStyle === sentinel && color.trim().toLowerCase() !== sentinel) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data];
  };
  const close = (a, b) => a !== null && b !== null && a.every((v, i) => Math.abs(v - b[i]) <= 1);

  const style = getComputedStyle(item);
  const shadow = style.boxShadow;
  const ringColor = style.getPropertyValue('--color-focus-ring').trim();
  const ring = ringColor ? toRgba(ringColor) : null;

  /** `[x, y, blur, spread]` of each inset layer of `element`'s box-shadow in the ring colour. */
  const ringLayers = (element) => {
    const value = getComputedStyle(element).boxShadow;
    const layers = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < value.length; i++) {
      const c = value[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ',' && depth === 0) {
        layers.push(value.slice(start, i));
        start = i + 1;
      }
    }
    layers.push(value.slice(start));
    return layers.flatMap((layer) => {
      if (!/\binset\b/.test(layer)) return [];
      const color = layer.match(/[a-z-]+\([^()]*\)/i)?.[0];
      if (!color) return [];
      const rgba = toRgba(color);
      if (!(rgba?.[3] > 0 && close(rgba, ring))) return [];
      const lengths = layer.replace(color, '').match(/-?\d*\.?\d+(?:e[+-]?\d+)?px/gi) ?? [];
      return [lengths.map(parseFloat)];
    });
  };

  // No offset, no blur and a spread of 2px.
  const passes = ringLayers(item).some((lengths) => lengths.join(' ') === '0 0 0 2');

  // An item of the same list that is neither highlighted nor active must draw no ring, so a ring
  // drawn on every item does not pass.
  const list = item.closest('[role=menu], [role=listbox]');
  const items = list
    ? list.querySelectorAll(
        '[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio], [role=option]',
      )
    : [];
  const other = Array.from(items).find(
    (candidate) =>
      candidate !== item &&
      !candidate.hasAttribute('data-highlighted') &&
      candidate.closest('[role=menu], [role=listbox]') === list,
  );
  const unfocusedRinged = other ? ringLayers(other).length > 0 : null;
  return { shadow, ringColor, passes, unfocusedRinged };
}

// ---------------------------------------------------------------------------------------------
// The export, served on 127.0.0.1

/** The file to send for a request path, or `null` for a 404; never a file outside the export. */
async function fileFor(rootReal, urlPath) {
  const target = resolveExportPath(rootReal, urlPath);
  if (target === null) return null;
  for (const candidate of [target, path.join(target, 'index.html'), `${target}.html`]) {
    try {
      const real = await realpath(candidate);
      if (!real.startsWith(rootReal + path.sep)) continue;
      if ((await stat(real)).isFile()) return real;
    } catch {
      // Not there: try the next candidate.
    }
  }
  return null;
}

async function startServer(rootReal) {
  const server = createServer(async (req, res) => {
    let body = null;
    let file = null;
    try {
      if (req.method === 'GET' || req.method === 'HEAD') {
        file = await fileFor(rootReal, new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
        if (file !== null) body = await readFile(file);
      }
    } catch {
      body = null;
    }
    if (body === null) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { address, port } = server.address();
  return { server, base: `http://${address}:${port}` };
}

// ---------------------------------------------------------------------------------------------
// The check

async function main() {
  try {
    if (!(await stat(path.join(OUT, 'index.html'))).isFile()) throw new Error();
  } catch {
    console.error(
      `highlight-check: ${OUT} holds no index.html: build the docs first (pnpm exec turbo run build --filter=docs-site)`,
    );
    return 1;
  }
  const rootReal = await realpath(OUT);
  const { chromium } = await import('playwright-core');
  const { server, base } = await startServer(rootReal);
  const origin = new URL(base).origin;
  let browser;
  let failed = 0;
  try {
    browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
    for (const theme of THEMES) {
      const context = await browser.newContext({
        viewport: VIEWPORT,
        reducedMotion: 'reduce',
        colorScheme: theme,
        forcedColors: 'none',
        serviceWorkers: 'block',
      });
      await context.route('**/*', (route) => {
        let local;
        try {
          local = new URL(route.request().url()).origin === origin;
        } catch {
          local = false;
        }
        return local ? route.continue() : route.abort();
      });
      await context.routeWebSocket(
        () => true,
        (ws) => ws.close().catch(() => {}),
      );
      // The docs site reads its theme from localStorage: set it before any of its scripts run.
      await context.addInitScript((value) => {
        try {
          window.localStorage.setItem('theme', value);
        } catch {
          // about:blank has no storage.
        }
      }, theme);

      for (const list of LISTS) {
        const page = await context.newPage();
        try {
          await page.goto(`${base}${list.page}/`, { waitUntil: 'networkidle', timeout: 30_000 });
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          await page.addStyleTag({ content: NO_MOTION_CSS });
          // Let the page hydrate before any key is pressed.
          await page.waitForTimeout(500);
          const preview = page.locator('.docs-preview').first();
          await list.open(page, preview);
          let item = null;
          for (let tries = 0; tries < 10 && item === null; tries++) {
            item = await page.evaluate(readItem, list.find);
            if (item === null) await page.waitForTimeout(100);
          }
          if (item === null) throw new OpenError('no highlighted or active item');
          if (!item.passes) {
            failed++;
            console.log(`FAIL ${list.name} ${theme} ${item.shadow}`);
          } else if (item.unfocusedRinged === null) {
            failed++;
            console.log(`FAIL ${list.name} ${theme} (no unfocused item to compare)`);
          } else if (item.unfocusedRinged) {
            failed++;
            console.log(`FAIL ${list.name} ${theme} (unfocused item has the ring)`);
          } else {
            console.log(`ok ${list.name} ${theme}`);
          }
        } catch (error) {
          failed++;
          const why = error instanceof OpenError ? error.message : error.message.split('\n')[0];
          console.log(`FAIL ${list.name} ${theme} (could not open: ${why})`);
        } finally {
          await page.close().catch(() => {});
        }
      }
      await context.close().catch(() => {});
    }
  } finally {
    await browser?.close().catch(() => {});
    server.close();
  }
  return failed > 0 ? 1 : 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`highlight-check: ${error?.stack ?? error}`);
    process.exitCode = 1;
  },
);
