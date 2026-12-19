/**
 * Mermaid frame check: confirms, in Chrome, that the docs site draws its Mermaid diagrams in the
 * sandboxed frame when the site is served with a Content-Security-Policy a real host could send.
 * It serves the export with that policy on every response, opens the Mermaid page, and reads the
 * page's body `display` and first heading's colour while the frame's document is held back, so
 * before any diagram is drawn. Every request to another host is aborted and counted. Once no
 * diagram is loading, it checks that:
 *
 * - no request went to another host, and no diagram says the sandbox is not set up;
 * - every diagram of the examples `default`, `in-markdown` and `theme-scopes`, and the one headed
 *   "An ordinary class diagram, drawn", is drawn: an `svg` in its host's shadow root, whose first
 *   node is filled with the colour Mermaid was given for it, read from the diagram area's
 *   `--color-*` (the hostile diagrams of `untrusted` may be drawn or not);
 * - the diagram of the `failed` example failed with the parser's message;
 * - the page fired no `securitypolicyviolation`, its own document holds no element Mermaid made
 *   (an id starting with `ship-mermaid-` or `dship-mermaid-`), and its body's `display` and first
 *   heading's colour are what they were before the diagrams drew.
 *
 * Then, in forced colours, once under a light and once under a dark system scheme, every label in
 * a `foreignObject` of the `theme-scopes` diagrams must take its area's text colour: the browser
 * turns forced colours back on inside a `foreignObject`, and only a browser can show it.
 *
 * The examples are found by the order of the `LivePreview`s in the page's MDX source, so the check
 * does not depend on the page's wording.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`, with the frame in `out/mermaid-frame`) and Google Chrome installed locally.
 * It is run by hand, not in CI, from the repository root:
 *
 *   node apps/docs-site/scripts/mermaid-frame-check.mjs
 *
 * It prints the counts, then one `FAIL` line for each check that does not hold. It serves the
 * export on 127.0.0.1 only. Exit status: 0 when every check holds, 1 otherwise.
 */
/* global window, document, getComputedStyle, Node, OffscreenCanvas, CSS -- used by the functions that run in the page */
import { readFile, realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveExportPath } from './focus-sweep.mjs';

const OUT = fileURLToPath(new URL('../out', import.meta.url));
const PAGE = '/patterns/mermaid-diagram/';
const PAGE_SOURCE = fileURLToPath(
  new URL('../app/(docs)/patterns/mermaid-diagram/page.mdx', import.meta.url),
);
const EXAMPLE_PREFIX = 'mermaid-diagram/';
/** The examples whose every diagram must be drawn. */
const DRAWN_EXAMPLES = ['default', 'in-markdown', 'theme-scopes'];
/** The example whose diagram must fail to parse. */
const FAILED_EXAMPLE = 'failed';
/** The example whose labels are checked in forced colours. */
const FORCED_EXAMPLE = 'theme-scopes';
/** The heading above the one diagram of the hostile example that must be drawn. */
const ORDINARY_HEADING = 'An ordinary class diagram, drawn';

/** A host page's policy: scripts and styles from the site, inline ones too, and frames from it. */
const POLICY =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self'";

/**
 * The package's own words for a sandbox that is not set up and for text that did not parse
 * (`packages/markdown/src/mermaid/labels.ts`); the docs examples do not replace them.
 */
const SETUP_MESSAGE =
  'This diagram was not drawn because the diagram sandbox is not set up on this page.';
const PARSE_MESSAGE = /^This diagram did not parse: \S/;

/**
 * A node's own shape, in document order: a flowchart, state or class node's box, an entity's
 * outline, a sequence diagram's actor. A shape inside a label (its background) is skipped.
 */
const NODE_SHAPE = 'g.node rect, g.node path, g.node polygon, rect.actor';

const VIEWPORT = { width: 1280, height: 900 };
/** The limit on the wait for the page's stylesheets. */
const STYLES_LIMIT = 15_000;
/** The limit on the wait for every diagram to stop loading: the frame loads Mermaid whole. */
const SETTLE_LIMIT = 180_000;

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

// ---------------------------------------------------------------------------------------------
// In the page. Each function is serialised into the page, so it uses nothing from this module.

/** Runs before any script of every page and frame: keeps the top page's policy violations. */
function recordViolations() {
  // The sandboxed frame blocks what hostile text asks for, and reports it in its own document;
  // only the page's own document counts here.
  if (window.top !== window) return;
  const seen = [];
  Object.defineProperty(window, '__mermaidFrameCheckViolations', { value: seen });
  document.addEventListener(
    'securitypolicyviolation',
    (event) => seen.push(`${event.violatedDirective} ${event.blockedURI || '(inline)'}`),
    true,
  );
}

/** Whether every stylesheet the page links has loaded. */
function stylesLoaded() {
  return [...document.querySelectorAll('link[rel="stylesheet"]')].every(
    (link) => link.sheet !== null,
  );
}

/** What the diagrams must not change: the body's `display` and the first `h1`'s colour. */
function readLook() {
  const heading = document.querySelector('h1');
  return {
    display: getComputedStyle(document.body).display,
    heading: heading ? getComputedStyle(heading).color : null,
    drawn: document.querySelectorAll('figure[data-state="ready"]').length,
  };
}

/**
 * Whether the diagrams have settled: the page shows `panes` previews, each pane in `needed` holds
 * a diagram, the heading `heading` (when given) has a diagram after it, and no diagram is loading.
 */
function diagramsSettled({ panes, needed, heading }) {
  const all = document.querySelectorAll('.docs-preview');
  if (all.length !== panes) return false;
  if (needed.some((index) => !all[index]?.querySelector('figure[data-state]'))) return false;
  if (heading) {
    const title = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')].find(
      (element) => element.textContent.trim() === heading,
    );
    if (!title) return false;
  }
  return document.querySelector('figure[data-state="loading"]') === null;
}

/**
 * Every diagram of every preview, in order, and the one after the heading `heading`: its state, its
 * name, the message it shows, whether it shows the sandbox's set-up message, whether its host's
 * shadow root holds an `svg`, and the computed fill of its first node beside the colour Mermaid was
 * given for it. Also the elements Mermaid made in the page's document and the policy violations.
 */
function readFigures({ heading, setupMessage, nodeShape }) {
  const canvas = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  /**
   * A CSS colour as sRGB bytes, painted over `backdrop` as the package converts a token for
   * Mermaid (`packages/markdown/src/mermaid/tokens.ts`); `null` when it is not a colour.
   */
  const paint = (color, backdrop = '#ffffff') => {
    const value = color.trim();
    if (!value || !CSS.supports('color', value)) return null;
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = backdrop;
    canvas.fillRect(0, 0, 1, 1);
    canvas.fillStyle = value;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const rgb = (bytes) => (bytes ? `rgb(${bytes.join(', ')})` : null);

  const describe = (figure) => {
    const area = figure.querySelector('[role="img"]');
    const host = area
      ? [...area.querySelectorAll('*')].find((element) => element.shadowRoot)
      : null;
    const svg = host?.shadowRoot?.querySelector('svg') ?? null;
    const result = {
      state: figure.getAttribute('data-state'),
      name: area?.getAttribute('aria-label') ?? '',
      message: figure.querySelector(':scope > p')?.textContent.trim() ?? '',
      setup: figure.textContent.includes(setupMessage),
      svg: svg !== null,
      fill: null,
      expected: null,
      fillMatches: false,
    };
    if (!svg || !area) return result;
    // Mermaid is given the theme's `panel` colour for a node's background (`mainBkg`, `nodeBkg`,
    // `actorBkg`, `rowOdd`), converted over the theme's `bg`.
    const style = getComputedStyle(area);
    const bg = paint(style.getPropertyValue('--color-bg'));
    const panel = bg ? paint(style.getPropertyValue('--color-panel'), rgb(bg)) : null;
    result.expected = rgb(panel);
    const node = [...svg.querySelectorAll(nodeShape)].find(
      (element) => !element.closest('.label') && getComputedStyle(element).fill !== 'none',
    );
    if (!node) return result;
    result.fill = getComputedStyle(node).fill;
    const fill = paint(result.fill, rgb(bg ?? [255, 255, 255]));
    result.fillMatches =
      panel !== null && fill !== null && fill.every((value, i) => Math.abs(value - panel[i]) <= 1);
    return result;
  };

  const title = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')].find(
    (element) => element.textContent.trim() === heading,
  );
  const ordinary = title
    ? [...document.querySelectorAll('figure[data-state]')].find(
        (figure) => title.compareDocumentPosition(figure) & Node.DOCUMENT_POSITION_FOLLOWING,
      )
    : null;

  return {
    panes: [...document.querySelectorAll('.docs-preview')].map((pane) =>
      [...pane.querySelectorAll('figure[data-state]')].map(describe),
    ),
    ordinary: ordinary ? describe(ordinary) : null,
    mermaidElements: [
      ...document.querySelectorAll('[id^="ship-mermaid-"], [id^="dship-mermaid-"]'),
    ].map((element) => element.id),
    violations: window.__mermaidFrameCheckViolations ?? null,
  };
}

/**
 * The diagrams of the preview at `index`: their state, and the computed colour of every label in a
 * `foreignObject` of their drawing that is not their area's computed text colour.
 */
function readLabels(index) {
  const canvas = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  const paint = (color) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = '#ffffff';
    canvas.fillRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    return [...canvas.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  };
  const same = (a, b) => paint(a).every((value, i) => Math.abs(value - paint(b)[i]) <= 1);

  const pane = document.querySelectorAll('.docs-preview')[index];
  const figures = pane ? [...pane.querySelectorAll('figure[data-state]')] : [];
  return figures.map((figure) => {
    const area = figure.querySelector('[role="img"]');
    const host = area
      ? [...area.querySelectorAll('*')].find((element) => element.shadowRoot)
      : null;
    const svg = host?.shadowRoot?.querySelector('svg') ?? null;
    const expected = area ? getComputedStyle(area).color : '';
    const labels = svg
      ? [...svg.querySelectorAll('foreignObject *')].filter(
          (element) => element.childElementCount === 0 && element.textContent.trim() !== '',
        )
      : [];
    return {
      state: figure.getAttribute('data-state'),
      name: area?.getAttribute('aria-label') ?? '',
      expected,
      labels: labels.length,
      off: labels
        .map((label) => ({ text: label.textContent.trim(), color: getComputedStyle(label).color }))
        .filter((label) => !same(label.color, expected))
        .map((label) => `"${label.text}" ${label.color}`),
    };
  });
}

// ---------------------------------------------------------------------------------------------
// The export, served on 127.0.0.1 with the host policy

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
    // The policy goes on every response, as a host's server would send it, the frame's included.
    if (body === null) {
      res.writeHead(404, {
        'content-type': 'text/plain; charset=utf-8',
        'content-security-policy': POLICY,
      });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-store',
      'content-security-policy': POLICY,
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

/** The example of each `LivePreview` of the page, in the order the page shows them. */
async function examplesInOrder() {
  const source = await readFile(PAGE_SOURCE, 'utf8');
  // A fence can show a `LivePreview` as code; only the ones the page renders count.
  const rendered = source.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');
  return [...rendered.matchAll(/<LivePreview\b[^>]*?\bexample=["']([^"']+)["']/g)].map(
    (match) => match[1],
  );
}

/**
 * A context whose requests to any host but the local server are aborted and listed in `foreign`,
 * with the page's policy violations recorded. While `hold` is pending, the frame's document is
 * held back, so nothing can be drawn in the frame.
 */
async function newContext(browser, origin, foreign, options, hold) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    ...options,
  });
  await context.route('**/*', async (route) => {
    const url = route.request().url();
    let parsed = null;
    try {
      parsed = new URL(url);
    } catch {
      // Not an address: counted below.
    }
    if (parsed?.origin === origin) {
      if (hold && parsed.pathname.endsWith('/mermaid-frame/frame.html')) await hold;
      return route.continue().catch(() => {});
    }
    // A `data:` or `blob:` address is read in the browser, from no host.
    if (parsed?.protocol === 'data:' || parsed?.protocol === 'blob:') {
      return route.continue().catch(() => {});
    }
    foreign.push(url);
    return route.abort().catch(() => {});
  });
  await context.routeWebSocket(
    () => true,
    (ws) => {
      // The local server has no WebSocket, so any is to another host.
      foreign.push(ws.url());
      ws.close().catch(() => {});
    },
  );
  await context.addInitScript(recordViolations);
  return context;
}

/** Waits for the diagrams to settle; a description of what is still loading when they do not. */
async function settle(page, wait) {
  try {
    await page.waitForFunction(diagramsSettled, wait, { timeout: SETTLE_LIMIT, polling: 250 });
    return null;
  } catch {
    const loading = await page
      .evaluate(() => document.querySelectorAll('figure[data-state="loading"]').length)
      .catch(() => '?');
    return `the diagrams did not settle within ${SETTLE_LIMIT / 1000} s (${loading} still loading)`;
  }
}

async function main() {
  try {
    if (!(await stat(path.join(OUT, 'index.html'))).isFile()) throw new Error();
  } catch {
    console.error(
      `mermaid-frame-check: ${OUT} holds no index.html: build the docs first (pnpm exec turbo run build --filter=docs-site)`,
    );
    return 1;
  }
  const failures = [];
  const fail = (line) => failures.push(line);

  try {
    if (!(await stat(path.join(OUT, 'mermaid-frame', 'frame.html'))).isFile()) throw new Error();
  } catch {
    fail(`${path.join(OUT, 'mermaid-frame', 'frame.html')} is missing: the frame was not copied`);
  }

  const examples = await examplesInOrder();
  const paneOf = (name) => examples.indexOf(`${EXAMPLE_PREFIX}${name}`);
  for (const name of [...DRAWN_EXAMPLES, FAILED_EXAMPLE]) {
    if (paneOf(name) < 0) fail(`the page shows no example ${EXAMPLE_PREFIX}${name}`);
  }
  const needed = [...DRAWN_EXAMPLES, FAILED_EXAMPLE].map(paneOf).filter((index) => index >= 0);
  const wait = { panes: examples.length, needed, heading: ORDINARY_HEADING };

  const rootReal = await realpath(OUT);
  const { chromium } = await import('playwright-core');
  const { server, base } = await startServer(rootReal);
  const origin = new URL(base).origin;
  const foreign = [];
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });

    // The page, in normal colours.
    let release = () => {};
    const hold = new Promise((resolve) => {
      release = resolve;
    });
    const context = await newContext(
      browser,
      origin,
      foreign,
      { colorScheme: 'light', forcedColors: 'none' },
      hold,
    );
    const page = await context.newPage();
    let before = null;
    try {
      await page.goto(`${base}${PAGE}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
      await page.waitForFunction(stylesLoaded, null, { timeout: STYLES_LIMIT });
      before = await page.evaluate(readLook);
    } finally {
      release();
    }
    if (before.drawn > 0) fail(`the page's look was read after ${before.drawn} diagrams drew`);
    if (before.heading === null) fail('the page has no h1');

    const unsettled = await settle(page, wait);
    if (unsettled) fail(unsettled);
    const found = await page.evaluate(readFigures, {
      heading: ORDINARY_HEADING,
      setupMessage: SETUP_MESSAGE,
      nodeShape: NODE_SHAPE,
    });
    const after = await page.evaluate(readLook);

    if (found.panes.length !== examples.length) {
      fail(
        `the page shows ${found.panes.length} previews and its source ${examples.length}: the examples cannot be told apart`,
      );
    }
    const figures = found.panes.flat();
    const count = (state) => figures.filter((figure) => figure.state === state).length;
    const showingSetup = figures.filter((figure) => figure.setup);
    for (const figure of figures.filter((f) => f.state === 'loading')) {
      fail(`"${figure.name}" is still loading`);
    }
    for (const figure of showingSetup) fail(`"${figure.name}" says the sandbox is not set up`);

    /** Checks that `figure` is drawn and its node filled with the palette's colour. */
    const checkDrawn = (where, figure) => {
      if (figure.state !== 'ready') {
        fail(
          `${where} "${figure.name}" is ${figure.state}${figure.message ? `: ${figure.message}` : ''}`,
        );
        return false;
      }
      if (!figure.svg) {
        fail(`${where} "${figure.name}" has no svg in its host's shadow root`);
        return false;
      }
      if (!figure.fillMatches) {
        fail(
          `${where} "${figure.name}" fills its node with ${figure.fill ?? '(no node)'}, not the palette's ${figure.expected ?? '(unreadable)'}`,
        );
        return false;
      }
      return true;
    };
    const drawnCounts = [];
    for (const name of DRAWN_EXAMPLES) {
      const pane = found.panes[paneOf(name)] ?? [];
      if (paneOf(name) >= 0 && pane.length === 0) fail(`${name} shows no diagram`);
      const good = pane.filter((figure) => checkDrawn(name, figure)).length;
      drawnCounts.push(`${name} ${good}/${pane.length}`);
    }
    if (found.ordinary === null) {
      fail(`no diagram follows the heading "${ORDINARY_HEADING}"`);
      drawnCounts.push('ordinary 0/0');
    } else {
      drawnCounts.push(`ordinary ${checkDrawn('ordinary', found.ordinary) ? 1 : 0}/1`);
    }

    const failedPane = found.panes[paneOf(FAILED_EXAMPLE)] ?? [];
    if (paneOf(FAILED_EXAMPLE) >= 0 && failedPane.length === 0) {
      fail(`${FAILED_EXAMPLE} shows no diagram`);
    }
    let parseFailures = 0;
    for (const figure of failedPane) {
      if (figure.state === 'failed' && PARSE_MESSAGE.test(figure.message)) parseFailures++;
      else
        fail(
          `${FAILED_EXAMPLE} "${figure.name}" is ${figure.state}, not failed with the parser's message${figure.message ? `: ${figure.message}` : ''}`,
        );
    }

    if (found.violations === null) fail('the policy violations of the page were not recorded');
    for (const violation of found.violations ?? [])
      fail(`policy violation in the page: ${violation}`);
    for (const id of found.mermaidElements) fail(`the page's document holds #${id}`);
    if (after.display !== before.display) {
      fail(`the body's display went from ${before.display} to ${after.display}`);
    }
    if (after.heading !== before.heading) {
      fail(`the first h1's colour went from ${before.heading} to ${after.heading}`);
    }

    console.log(`served ${PAGE} with: ${POLICY}`);
    console.log(
      `figures: ${figures.length} (ready ${count('ready')}, failed ${count('failed')}, loading ${count('loading')}, showing setup ${showingSetup.length})`,
    );
    console.log(`drawn with the palette's node fill: ${drawnCounts.join(', ')}`);
    console.log(`failed with the parser's message: ${parseFailures}/${failedPane.length}`);
    console.log(`policy violations in the page: ${found.violations?.length ?? '?'}`);
    console.log(`Mermaid's elements in the page's document: ${found.mermaidElements.length}`);
    console.log(
      `body display: ${before.display} -> ${after.display}; first h1 colour: ${before.heading} -> ${after.heading}`,
    );
    await context.close().catch(() => {});

    // The labels of the theme scopes example, in forced colours, under both system schemes.
    const forcedPane = paneOf(FORCED_EXAMPLE);
    for (const scheme of ['light', 'dark']) {
      const forced = await newContext(browser, origin, foreign, {
        colorScheme: scheme,
        forcedColors: 'active',
      });
      const forcedPage = await forced.newPage();
      try {
        await forcedPage.goto(`${base}${PAGE}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        const notSettled = await settle(forcedPage, wait);
        if (notSettled) fail(`forced colours, ${scheme} scheme: ${notSettled}`);
        const diagrams = forcedPane >= 0 ? await forcedPage.evaluate(readLabels, forcedPane) : [];
        if (diagrams.length === 0)
          fail(`forced colours, ${scheme} scheme: ${FORCED_EXAMPLE} shows no diagram`);
        let labels = 0;
        let off = 0;
        for (const diagram of diagrams) {
          labels += diagram.labels;
          off += diagram.off.length;
          const where = `forced colours, ${scheme} scheme: "${diagram.name}"`;
          if (diagram.state !== 'ready') fail(`${where} is ${diagram.state}`);
          else if (diagram.labels === 0) fail(`${where} has no label in a foreignObject`);
          for (const label of diagram.off) {
            fail(`${where} label ${label}, not the area's ${diagram.expected}`);
          }
        }
        const violations = await forcedPage.evaluate(
          () => window.__mermaidFrameCheckViolations ?? [],
        );
        for (const violation of violations) {
          fail(`forced colours, ${scheme} scheme: policy violation in the page: ${violation}`);
        }
        console.log(
          `forced colours, ${scheme} scheme: ${diagrams.length} diagrams, ${labels} labels, ${off} off the area's text colour`,
        );
      } finally {
        await forced.close().catch(() => {});
      }
    }
  } finally {
    await browser?.close().catch(() => {});
    server.closeAllConnections();
    server.close();
  }

  for (const url of foreign) fail(`request to another host: ${url}`);
  console.log(`requests to other hosts: ${foreign.length}`);
  for (const line of failures) console.log(`FAIL ${line}`);
  console.log(failures.length === 0 ? 'ok' : `${failures.length} failed`);
  return failures.length > 0 ? 1 : 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error) => {
    console.error(`mermaid-frame-check: ${error?.stack ?? error}`);
    process.exitCode = 1;
  },
);
