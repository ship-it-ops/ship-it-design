/**
 * Picker check: confirms, in Chrome, what jsdom cannot see of the Combobox, the Select and the
 * text fields: that a chosen value shows, that a list opens inside the window with nothing
 * clipping or covering it, that a long label is cut rather than wrapped, and that a press
 * anywhere in a text field's box focuses its input. Each check is a module in `picker-checks/`.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/picker-check.mjs [--only <check>[,<check>]]
 *
 * It prints one line per check, in a fixed order: `ok <check>`; `FAIL <check> <what it
 * measured>`; or `FAIL <check> (could not run: <reason>)` when the check broke before it could
 * measure. It serves the export on 127.0.0.1 only and the browser loads nothing from any other
 * origin. Exit status: 0 when every check it ran passes, 1 when one fails or the docs are not
 * built, 2 on a usage error.
 *
 * A check module exports its `name` and an async `run(page, helpers)`, which returns when the
 * check passes and calls `helpers.fail(<what it measured>)` when it does not. Anything else it
 * throws, such as a Playwright timeout, is reported as "could not run".
 */
/* global document, innerWidth, innerHeight -- used by the functions that run in the page */
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveExportPath } from './focus-sweep.mjs';
import * as comboboxArrow from './picker-checks/combobox-arrow.mjs';
import * as comboboxClickReplaces from './picker-checks/combobox-click-replaces.mjs';
import * as comboboxInDrawer from './picker-checks/combobox-in-drawer.mjs';
import * as comboboxInMoreFilters from './picker-checks/combobox-in-more-filters.mjs';
import * as comboboxShowsValue from './picker-checks/combobox-shows-value.mjs';
import * as comboboxSubmitsWhatItShows from './picker-checks/combobox-submits-what-it-shows.mjs';
import * as fieldPress from './picker-checks/field-press.mjs';
import * as selectArrow from './picker-checks/select-arrow.mjs';
import * as selectLongList from './picker-checks/select-long-list.mjs';
import * as selectNarrow from './picker-checks/select-narrow.mjs';

/** Every check, in the order its line is printed. */
const CHECKS = [
  comboboxShowsValue,
  comboboxClickReplaces,
  comboboxArrow,
  comboboxInMoreFilters,
  comboboxInDrawer,
  comboboxSubmitsWhatItShows,
  selectLongList,
  selectArrow,
  selectNarrow,
  fieldPress,
];

const OUT = fileURLToPath(new URL('../out', import.meta.url));
const VIEWPORT = { width: 1280, height: 900 };
const NO_MOTION_CSS =
  '*,*::before,*::after{transition:none!important;animation:none!important;scroll-behavior:auto!important}';
/** How many checks run at the same time, each in its own browser context. */
const CONCURRENCY = 3;
/** The limit on each page load. */
const LOAD_LIMIT = 20_000;
/** The limit on each Playwright action, such as finding and clicking a button. */
const ACTION_LIMIT = 4_000;
/** How long a measurement may take to reach the value a check expects. */
const SETTLE_LIMIT = 1_500;
/** Rectangles are compared with this much slack, for sub-pixel layout. */
const SLACK = 1;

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

class UsageError extends Error {}
/** A check measured something other than what it requires. */
class MeasuredError extends Error {}

// ---------------------------------------------------------------------------------------------
// What a check module can use

function fail(measured) {
  throw new MeasuredError(measured);
}

/**
 * Calls `read` until `accept` holds for its result or `SETTLE_LIMIT` passes, and returns the last
 * result either way: the check then compares it and reports it.
 */
async function settle(read, accept) {
  const deadline = Date.now() + SETTLE_LIMIT;
  for (;;) {
    const result = await read();
    if (accept(result) || Date.now() > deadline) return result;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

/** Fails with `what` and the value unless `read` settles on `expected`. */
async function expectValue(read, expected, what) {
  const actual = await settle(read, (value) => value === expected);
  if (actual !== expected) {
    fail(`${what} is ${JSON.stringify(actual)}, not ${JSON.stringify(expected)}`);
  }
}

/** Puts the element in the middle of the window, so that there is room around it. */
async function centre(locator) {
  await locator.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
}

async function rectOf(locator) {
  return locator.evaluate((element) => {
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  });
}

async function windowRect(page) {
  return page.evaluate(() => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }));
}

function isInside(inner, outer) {
  return (
    inner.left >= outer.left - SLACK &&
    inner.top >= outer.top - SLACK &&
    inner.right <= outer.right + SLACK &&
    inner.bottom <= outer.bottom + SLACK
  );
}

/** A rectangle for a message: its left and right, then its top and bottom. */
function show(rect) {
  const [left, right, top, bottom] = [rect.left, rect.right, rect.top, rect.bottom].map(Math.round);
  return `x ${left} to ${right}, y ${top} to ${bottom}`;
}

/** Fails unless the rectangle `inner` reads settles inside the one `outer` reads. */
async function expectRects(inner, outer, what) {
  const read = async () => ({ inner: await inner(), outer: await outer() });
  const rects = await settle(read, (r) => isInside(r.inner, r.outer));
  if (!isInside(rects.inner, rects.outer)) {
    fail(`${what}: ${show(rects.inner)} is not inside ${show(rects.outer)}`);
  }
}

/** Fails unless the element `inner` settles inside the element `outer`. */
async function expectInside(inner, outer, what) {
  await expectRects(
    () => rectOf(inner),
    () => rectOf(outer),
    what,
  );
}

/** Fails unless the element settles inside the window. */
async function expectInWindow(locator, what) {
  await expectRects(
    () => rectOf(locator),
    () => windowRect(locator.page()),
    what,
  );
}

/** The open listbox a combobox input names with `aria-controls`; fails when none is visible. */
async function openListbox(input) {
  const read = async () => {
    const id = await input.getAttribute('aria-controls');
    if (!id) return null;
    const listbox = input.page().locator(`[role=listbox][id="${id}"]`);
    return (await listbox.isVisible()) ? listbox : null;
  };
  return (
    (await settle(read, (listbox) => listbox !== null)) ??
    fail('no visible listbox after a click on the combobox')
  );
}

/** Fails unless the topmost element at the centre of `locator` is `locator` or inside it. */
async function expectUncovered(locator, what) {
  const read = () =>
    locator.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const x = Math.round(rect.left + rect.width / 2);
      const y = Math.round(rect.top + rect.height / 2);
      const hit = document.elementFromPoint(x, y);
      if (hit && element.contains(hit)) return null;
      const role = hit?.getAttribute('role');
      const found = hit
        ? `<${hit.localName}${role ? ` role=${role}` : ''}>`
        : 'nothing, as it is outside the window';
      return `at ${x},${y} is ${found}`;
    });
  const problem = await settle(read, (value) => value === null);
  if (problem !== null) fail(`the centre of ${what} is clipped or covered: ${problem}`);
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
// The run

function parseArgs(argv) {
  if (argv.length === 0) return CHECKS;
  let list;
  if (argv.length === 2 && argv[0] === '--only') list = argv[1];
  else if (argv.length === 1 && argv[0].startsWith('--only=')) list = argv[0].slice(7);
  else throw new UsageError('usage: picker-check.mjs [--only <check>[,<check>]]');
  const names = list.split(',').map((name) => name.trim());
  const known = CHECKS.map((check) => check.name);
  const unknown = names.filter((name) => !known.includes(name));
  if (unknown.length > 0) {
    throw new UsageError(`no check named "${unknown.join('", "')}"; there are ${known.join(', ')}`);
  }
  return CHECKS.filter((check) => names.includes(check.name));
}

/** A browser context that loads nothing from outside `base`, with a fresh page in it. */
async function newPage(browser, base) {
  const { origin } = new URL(base);
  const context = await browser.newContext({
    viewport: VIEWPORT,
    reducedMotion: 'reduce',
    colorScheme: 'dark',
    forcedColors: 'none',
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(ACTION_LIMIT);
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
  return context.newPage();
}

/** Runs one check in its own context and returns whether it passed and the line to print. */
async function runCheck(check, browser, base) {
  let page;
  try {
    page = await newPage(browser, base);
    const helpers = {
      /** Loads a docs page in a window of the given size, ready to be used. */
      async open(pagePath, viewport = VIEWPORT) {
        await page.setViewportSize(viewport);
        await page.goto(`${base}${pagePath}/`, { waitUntil: 'networkidle', timeout: LOAD_LIMIT });
        await page.evaluate(() => document.fonts.ready.then(() => undefined));
        await page.addStyleTag({ content: NO_MOTION_CSS });
        // Let the page hydrate before anything is pressed.
        await page.waitForTimeout(500);
      },
      centre,
      expectInWindow,
      expectInside,
      expectUncovered,
      expectValue,
      fail,
      isInside,
      openListbox,
      rectOf,
      settle,
      show,
    };
    await check.run(page, helpers);
    return { ok: true, line: `ok ${check.name}` };
  } catch (error) {
    const message = String(error?.message ?? error);
    const why =
      error instanceof MeasuredError ? message : `(could not run: ${message.split('\n')[0]})`;
    return { ok: false, line: `FAIL ${check.name} ${why}` };
  } finally {
    await page
      ?.context()
      .close()
      .catch(() => {});
  }
}

async function main() {
  const checks = parseArgs(process.argv.slice(2));
  try {
    if (!(await stat(path.join(OUT, 'index.html'))).isFile()) throw new Error();
  } catch {
    console.error(
      `picker-check: ${OUT} holds no index.html: build the docs first (pnpm exec turbo run build --filter=docs-site)`,
    );
    return 1;
  }
  const { chromium } = await import('playwright-core');
  const { server, base } = await startServer(await realpath(OUT));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
    const results = [];
    let next = 0;
    const worker = async () => {
      while (next < checks.length) {
        const index = next++;
        results[index] = await runCheck(checks[index], browser, base);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    for (const { line } of results) console.log(line);
    return results.every(({ ok }) => ok) ? 0 : 1;
  } finally {
    await browser?.close().catch(() => {});
    server.close();
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    const usage = error instanceof UsageError;
    console.error(`picker-check: ${usage ? error.message : (error?.stack ?? error)}`);
    process.exitCode = usage ? 2 : 1;
  },
);
