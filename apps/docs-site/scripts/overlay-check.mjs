/**
 * Overlay check: confirms, in Chrome, what jsdom cannot see of the Dialog, the AlertDialog, the
 * WizardDialog, the Drawer and the Toast: that a tall one fits the window and scrolls, that a
 * dialog that fits keeps its height, that a footer's buttons stay in view, that each step of a
 * wizard opens at its top unless it focuses or scrolls to something, that a margin in a step is
 * kept, that focus on a hidden control scrolls to it, that long text can be scrolled by keyboard,
 * that form controls in a right-to-left page do not make an overlay scroll sideways, that focus
 * starts on the right control and goes back to the button that opened the overlay, and that a toast
 * can be used while a dialog is open. Each check is a module in `overlay-checks/`.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/overlay-check.mjs [--only <check>[,<check>]]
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
import * as alertLong from './overlay-checks/alert-long.mjs';
import * as dialogHeightUnchanged from './overlay-checks/dialog-height-unchanged.mjs';
import * as dialogTall from './overlay-checks/dialog-tall.mjs';
import * as drawerFooterWraps from './overlay-checks/drawer-footer-wraps.mjs';
import * as focusReturns from './overlay-checks/focus-returns.mjs';
import * as formDrawerFirstField from './overlay-checks/form-drawer-first-field.mjs';
import * as formDrawerRadioFirst from './overlay-checks/form-drawer-radio-first.mjs';
import * as hiddenControlScrolls from './overlay-checks/hidden-control-scrolls.mjs';
import * as rtlControlsFit from './overlay-checks/rtl-controls-fit.mjs';
import * as textScrollsByKeyboard from './overlay-checks/text-scrolls-by-keyboard.mjs';
import * as toastUnderDialog from './overlay-checks/toast-under-dialog.mjs';
import * as wizardStepMargin from './overlay-checks/wizard-step-margin.mjs';
import * as wizardStepPosition from './overlay-checks/wizard-step-position.mjs';
import * as wizardTall from './overlay-checks/wizard-tall.mjs';

/** Every check, in the order its line is printed. */
const CHECKS = [
  dialogHeightUnchanged,
  dialogTall,
  alertLong,
  wizardTall,
  wizardStepPosition,
  wizardStepMargin,
  hiddenControlScrolls,
  textScrollsByKeyboard,
  rtlControlsFit,
  drawerFooterWraps,
  focusReturns,
  formDrawerFirstField,
  formDrawerRadioFirst,
  toastUnderDialog,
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
/** The pause after an overlay appears, before a check uses it: see `opened`. */
const OPEN_PAUSE = 300;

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

/**
 * Waits for an overlay to appear, then for what follows it: Radix moves focus and turns off
 * pointer events outside the overlay a few milliseconds later, and a click or a key sent before
 * that finds a page no user would.
 */
async function opened(overlay) {
  await overlay.waitFor();
  await overlay.page().waitForTimeout(OPEN_PAUSE);
}

/** A rectangle for a message: its left and right, then its top and bottom. */
function show(rect) {
  const [left, right, top, bottom] = [rect.left, rect.right, rect.top, rect.bottom].map(Math.round);
  return `x ${left} to ${right}, y ${top} to ${bottom}`;
}

/**
 * Waits until every element of `parts`, a record of names and locators, has its rectangle inside
 * the window, and returns a sentence for each that does not get there.
 */
async function outsideWindow(page, parts) {
  const read = async () => {
    const window = await page.evaluate(() => ({ right: innerWidth, bottom: innerHeight }));
    const problems = [];
    for (const [what, locator] of Object.entries(parts)) {
      const rect = await locator.evaluate((element) => {
        const { left, top, right, bottom } = element.getBoundingClientRect();
        return { left, top, right, bottom };
      });
      const inside =
        rect.left >= 0 &&
        rect.top >= 0 &&
        rect.right <= window.right &&
        rect.bottom <= window.bottom;
      if (!inside) {
        problems.push(
          `${what} is at ${show(rect)}, outside the ${window.right} by ${window.bottom} window`,
        );
      }
    }
    return problems;
  };
  return settle(read, (problems) => problems.length === 0);
}

/** The element that has focus, for a message. */
async function focused(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element) return 'nothing';
    const role = element.getAttribute('role');
    const label = element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 40);
    const name = element === document.body ? '' : ` ${JSON.stringify(label)}`;
    return `<${element.localName}${role ? ` role=${role}` : ''}>${name}`;
  });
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
  else throw new UsageError('usage: overlay-check.mjs [--only <check>[,<check>]]');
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
      fail,
      focused,
      opened,
      outsideWindow,
      settle,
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
      `overlay-check: ${OUT} holds no index.html: build the docs first (pnpm exec turbo run build --filter=docs-site)`,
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
    console.error(`overlay-check: ${usage ? error.message : (error?.stack ?? error)}`);
    process.exitCode = usage ? 2 : 1;
  },
);
