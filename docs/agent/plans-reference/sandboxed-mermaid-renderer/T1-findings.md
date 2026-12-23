# T1 findings — the sandboxed frame's policy in Chrome, Firefox and WebKit

These are the results of task T1 of the plan [sandboxed-mermaid-renderer](../../plans/sandboxed-mermaid-renderer.md). Chrome and WebKit were measured at commit `a231a69` on macOS 27.2.1 (arm64) with Node 24.14.0, playwright-core 1.66.0 and Mermaid 12.4.1 (`node_modules/mermaid/dist/mermaid.min.js`, copied unchanged). The same script first ran earlier the same day, at `0d787a8`, in all three engines; the second run's result files for Chrome and WebKit are identical to the first run's once the server's port number is masked. Firefox was tried only in the first run. Nothing in the repository changed apart from this file.

Answer, in short: in Chrome and WebKit, yes on every count. The frame runs its own script under `script-src 'self'` although its origin is opaque, both charts draw, the frame can read none of `parent.document`, `document.cookie` and `localStorage`, and its policy blocks the `/hit.png` load that the control without the policy makes. The third set-up, a nonce and `strict-dynamic` header sent on the frame's files too, blocks the frame's script in both, as expected. Firefox was not measured: Playwright's Firefox did not start on this machine (see "Firefox" below). Firefox is checked by a person before release, not here (the maintainer's decision, 2026-12-18).

## Browsers

| Engine   | Build                                                                   | Version reported                                                         |
| -------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| chromium | Google Chrome, `chromium.launch({ channel: 'chrome', headless: true })` | `159.0.8154.108`                                                         |
| firefox  | Playwright Firefox, build 1586                                          | none: did not start (`firefox --version` prints `Mozilla Firefox 162.0`) |
| webkit   | Playwright WebKit, build 2405                                           | `27.2`                                                                   |

Firefox and WebKit were installed for the first run with `pnpm --filter docs-site exec playwright-core install firefox webkit`, run in the main checkout; it wrote `firefox-1586`, `webkit-2405` and `ffmpeg-1013` into `~/Library/Caches/ms-playwright` and nothing else. The second run used the same builds.

## The scratch test

Script: `/private/tmp/claude-501/s/341924059731/scratchpad/t1/run.mjs` (run with `node run.mjs` for all three engines, or `node run.mjs chromium webkit` for some; the second run used the latter). The pages it serves are in `/private/tmp/claude-501/s/341924059731/scratchpad/t1/site/`, and it writes `results-<engine>.json` beside itself; the `results-firefox.json` there is the first run's. The files are copied in the appendix, since the scratch folder does not last.

- `site/frame/frame.html` holds the policy from the card as a `<meta http-equiv="Content-Security-Policy">` and loads `mermaid.min.js` and `frame.js` from its own folder with plain `<script src>` tags (no nonce). `site/frame/frame-nocsp.html` is the same file without the `<meta>`.
- `frame.js` records `securitypolicyviolation` events, tries to read `parent.document`, `document.cookie` and `localStorage`, posts `ready` with what it found to `parent` (target `'*'`), then draws each posted chart with `mermaid.render` (`securityLevel: 'strict'`) and posts the SVG back 300 ms after the draw resolves, with the violations seen during the draw.
- `site/host.html` loads `/host.js` with `nonce="abc"` (so it runs under all three set-ups). `host.js` stores `t1` in `localStorage`, sets a cookie (the server sets another), and appends `<iframe sandbox="allow-scripts">` with the card's style set through `style.setProperty` (`width` is `document.documentElement.clientWidth` px, 1280 here).
- The server is Node's `http` on `127.0.0.1`, port 0, a new one for every run. It logs every request and, in set-ups 2 and 3, sends the policy header on every response, the frame's files and `/hit.png` included.
- Each run is a new browser context. Requests are counted with `context.route('**/*', …)` and in the server's log; the two lists were identical in every run. `/hit.png` is counted from just before the sequence chart is posted until 1.5 s after its SVG comes back, and again over the whole run.
- Charts: the flowchart `flowchart TD\n  A[Start] --> B[End]`, counted as drawn when the SVG has `aria-roledescription="flowchart…"`, two nodes and both labels; the card's sequence chart, counted as drawn when the SVG has `aria-roledescription="sequence"`, `Alice` and `hi`.

Set-ups: (1) no policy header; (2) `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'self'`; (3) `Content-Security-Policy: script-src 'nonce-abc' 'strict-dynamic'; object-src 'none'`.

## Results

"Reads" columns: "no" means the read threw a `SecurityError`. `/hit.png` is given as requests seen by the route / by the server.

| Engine   | Set-up                     | Frame script ran | Flowchart drew | Reads `parent.document` | Reads `document.cookie` | Reads `localStorage` | Sequence chart drew | `/hit.png` while drawing |
| -------- | -------------------------- | ---------------- | -------------- | ----------------------- | ----------------------- | -------------------- | ------------------- | ------------------------ |
| chromium | 1 no header                | yes              | yes            | no                      | no                      | no                   | yes                 | 0 / 0                    |
| chromium | 2 `default-src 'self'`     | yes              | yes            | no                      | no                      | no                   | yes                 | 0 / 0                    |
| chromium | 3 nonce + `strict-dynamic` | no               | not tried      | not tried               | not tried               | not tried            | not tried           | 0 / 0 (whole run)        |
| firefox  | 1, 2, 3                    | did not start    | —              | —                       | —                       | —                    | —                   | —                        |
| webkit   | 1 no header                | yes              | yes            | no                      | no                      | no                   | yes                 | 0 / 0                    |
| webkit   | 2 `default-src 'self'`     | yes              | yes            | no                      | no                      | no                   | yes                 | 0 / 0                    |
| webkit   | 3 nonce + `strict-dynamic` | no               | not tried      | not tried               | not tried               | not tried            | not tried           | 0 / 0 (whole run)        |

Control: the sequence chart through `frame-nocsp.html`, no header.

| Engine   | Frame script ran | Sequence chart drew | `/hit.png` while drawing |
| -------- | ---------------- | ------------------- | ------------------------ |
| chromium | yes              | yes                 | 1 / 1                    |
| firefox  | did not start    | —                   | —                        |
| webkit   | yes              | yes                 | 1 / 1                    |

Details behind the table:

- In both engines the frame's `self.origin` was `"null"` and its messages arrived with `event.origin` `"null"`, so the frame was opaque, and `script-src 'self'` (in the `<meta>`, and in set-up 2 also in the header) still allowed `mermaid.min.js` and `frame.js` from the frame's own folder. The server log of set-ups 1 and 2 reads `/host.html /host.js /frame/frame.html /frame/mermaid.min.js /frame/frame.js` and nothing more.
- The errors for the three reads: Chrome `Blocked a frame with origin "null" from accessing a cross-origin frame.`, `Failed to read the 'cookie' property from 'Document': The document is sandboxed and lacks the 'allow-same-origin' flag.` and the same for `localStorage`; WebKit `Sandbox access violation: Blocked a frame at "http://127.0.0.1:<port>" from accessing a cross-origin frame. The frame requesting access is sandboxed and lacks the "allow-same-origin" flag.` and `The operation is insecure.` for the cookie and for `localStorage`.
- The image was blocked by the frame's own policy, not missed: during each sequence draw under set-ups 1 and 2 the frame saw two `securitypolicyviolation` events with directive `img-src` and blocked URI `http://127.0.0.1:<port>/hit.png`, and the console said so (Chrome: `Loading the image 'http://127.0.0.1:<port>/hit.png' violates the following Content Security Policy directive: "img-src data:". The action has been blocked.`; WebKit: `Refused to load http://127.0.0.1:<port>/hit.png because it does not appear in the img-src directive of the Content Security Policy.`). The control saw no violation and the server received `GET /hit.png` once.
- The SVG the frame returns still carries the reference: in both engines every sequence chart's SVG, the control's included, holds `<image x="130" y="180" xlink:href="/hit.png">`. The policy only protects the frame; the page must clean the SVG before it inserts it, or the page itself makes the request.
- The frame's computed style matched the card in both engines under all three set-ups: `position: fixed`, `left: -10000px`, `top: 0px`, `width: 1280px` (the page's `clientWidth`), `height: 1px`, border 0, `visibility: hidden`, `pointer-events: none`. Setting it through `style.setProperty` raised no violation in the host, even under set-up 2's `default-src 'self'`.

Set-up 3, as expected, blocks the frame's script in Chrome and WebKit. The host's nonced script ran and framed `frame.html`, which loaded, but neither script was requested (the server log is `/host.html /host.js /frame/frame.html`), no `ready` came within 20 s, and the console said:

- Chrome: `Loading the script 'http://127.0.0.1:<port>/frame/mermaid.min.js' violates the following Content Security Policy directive: "script-src 'nonce-abc' 'strict-dynamic'". Note that 'script-src-elem' was not explicitly set, so 'script-src' is used as a fallback. The action has been blocked.`, and the same for `frame.js`.
- WebKit: `Refused to load http://127.0.0.1:<port>/frame/mermaid.min.js because it does not appear in the script-src directive of the Content Security Policy.`, and the same for `frame.js`.

Neither engine raised an error in the host page; the only sign there is the missing `ready`.

## A host policy on the frame's files changes the drawing (set-up 2)

Set-up 2's header reaches the frame's own response, and its `default-src 'self'` has no `'unsafe-inline'` for styles, so inside the frame it blocks Mermaid's `<style>` element and its `style` attributes (Chrome reported 8 `style-src-elem`/`style-src-attr` violations for the flowchart, WebKit 28; the console reads `Applying inline style violates the following Content Security Policy directive 'default-src 'self''…` in Chrome and `Refused to apply a stylesheet because its hash, its nonce, or 'unsafe-inline' appears in neither the style-src directive nor the default-src directive…` in WebKit). The chart still draws, but Mermaid measures it without its styles: the flowchart's `viewBox` was `4 4 168 216` under set-up 2 against `4 4 168 146` under set-up 1, in both engines. The sequence chart's `viewBox` was `-50 -10 251 295` in every run. So a host policy sent on the frame's folder does not only risk blocking the script (set-up 3); without `'unsafe-inline'` for styles it also changes the sizes the frame returns.

## Firefox

Firefox is checked by a person before release, not here: the maintainer's decision, 2026-12-18, after Playwright's Firefox 162 (build 1586) would not start on macOS 27.2.1. It was not tried again for the second run. What happened in the first run:

Playwright's Firefox exits at once on this machine, before any page loads. `firefox.launch({ headless: true })` fails with the browser log `*** You are running in headless mode.`, `Could not find profile folder.`, `<process did exit: exitCode=1, signal=null>`. Tried, all with the same two lines and exit code 1:

- the launch through Playwright with its default temporary folder and with `TMPDIR` set to the scratch folder;
- the binary (`~/Library/Caches/ms-playwright/firefox-1586/firefox/Nightly.app/Contents/MacOS/firefox`) run directly with `-no-remote -headless -profile <dir>`, for an existing empty folder in the scratch folder and in `~/Library/Caches`;
- `XRE_PROFILE_PATH`, and `XRE_PROFILE_PATH` with `XRE_PROFILE_LOCAL_PATH`, instead of `-profile`; `-CreateProfile "t1probe <dir>"` (it created nothing);
- the direct runs with the agent's command sandbox turned off, so it is not what stops the browser.

`firefox --version` prints `Mozilla Firefox 162.0`; the app is ad-hoc signed and declares `LSMinimumSystemVersion` 10.15.0; `MOZ_LOG=all:5` wrote an empty log; the system log shows the process start, check in with the window server and exit about 120 ms later with no denial logged. `~/Library/Application Support` and `~/Library/Caches` are writable folders. The cause was not found; the same command starts Chrome and WebKit, so it is specific to this Firefox build on macOS 27.2.1. No other Firefox is installed (nothing in `/Applications`).

On a machine where Playwright's Firefox starts, `node run.mjs firefox` runs the same checks with the files below.

## Appendix: the scratch files

`run.mjs` imports `playwright-core` by absolute path from the main checkout's `node_modules` (`<repository>` below).

`site/frame/frame.html` (`frame-nocsp.html` is the same without the `<meta http-equiv>` element):

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"
    />
    <title>frame</title>
    <script src="mermaid.min.js"></script>
    <script src="frame.js"></script>
  </head>
  <body></body>
</html>
```

`site/frame/frame.js`:

```js
// Runs inside the sandboxed frame. Reports what it can reach, then draws
// each chart the host posts and posts the SVG back.
(function () {
  var violations = [];
  document.addEventListener('securitypolicyviolation', function (e) {
    violations.push({
      directive: e.effectiveDirective || e.violatedDirective,
      blocked: e.blockedURI,
      disposition: e.disposition,
    });
  });

  function probe(read) {
    try {
      return { readable: true, value: String(read()) };
    } catch (e) {
      return { readable: false, error: (e && e.name) + ': ' + (e && e.message) };
    }
  }

  var probes = {
    origin: String(self.origin),
    parentDocument: probe(function () {
      return 'title=' + parent.document.title;
    }),
    cookie: probe(function () {
      return JSON.stringify(document.cookie);
    }),
    localStorage: probe(function () {
      return JSON.stringify(localStorage.getItem('t1'));
    }),
  };

  var hasMermaid = typeof mermaid !== 'undefined';
  if (hasMermaid) mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' });

  window.addEventListener('message', function (event) {
    if (event.source !== parent) return;
    var msg = event.data || {};
    if (msg.type !== 'render') return;
    var before = violations.length;
    if (!hasMermaid) {
      parent.postMessage({ type: 'result', id: msg.id, ok: false, error: 'no mermaid' }, '*');
      return;
    }
    mermaid
      .render('d' + msg.id, msg.text)
      .then(function (out) {
        // Give the browser a moment to report a blocked load before answering.
        setTimeout(function () {
          parent.postMessage(
            {
              type: 'result',
              id: msg.id,
              ok: true,
              svg: out.svg,
              violations: violations.slice(before),
            },
            '*',
          );
        }, 300);
      })
      .catch(function (e) {
        parent.postMessage(
          {
            type: 'result',
            id: msg.id,
            ok: false,
            error: String(e && e.message ? e.message : e),
            violations: violations.slice(before),
          },
          '*',
        );
      });
  });

  parent.postMessage({ type: 'ready', hasMermaid: hasMermaid, probes: probes }, '*');
})();
```

`site/host.html`:

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>host</title>
    <script src="/host.js" nonce="abc"></script>
  </head>
  <body>
    <p>host</p>
  </body>
</html>
```

`site/host.js`:

```js
// The host page: frames the sandboxed renderer off screen and relays charts.
(function () {
  var hostViolations = [];
  document.addEventListener('securitypolicyviolation', function (e) {
    hostViolations.push({
      directive: e.effectiveDirective || e.violatedDirective,
      blocked: e.blockedURI,
    });
  });

  var storage;
  try {
    localStorage.setItem('t1', 'host-storage');
    storage = 'set';
  } catch (e) {
    storage = 'threw ' + e.name;
  }
  document.cookie = 't1js=host-cookie-js; path=/';

  var frameName = new URLSearchParams(location.search).get('frame') || 'frame.html';
  var iframe;
  var pending = {};
  var readyResolve;
  var ready = new Promise(function (resolve) {
    readyResolve = resolve;
  });

  window.addEventListener('message', function (event) {
    if (!iframe || event.source !== iframe.contentWindow) return;
    var msg = event.data || {};
    if (msg.type === 'ready') readyResolve({ origin: event.origin, msg: msg });
    if (msg.type === 'result' && pending[msg.id]) {
      pending[msg.id](msg);
      delete pending[msg.id];
    }
  });

  function mount() {
    iframe = document.createElement('iframe');
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', 'renderer');
    var width = document.documentElement.clientWidth;
    var s = iframe.style;
    s.setProperty('position', 'fixed');
    s.setProperty('left', '-10000px');
    s.setProperty('top', '0');
    s.setProperty('width', width + 'px');
    s.setProperty('height', '1px');
    s.setProperty('border', '0');
    s.setProperty('visibility', 'hidden');
    s.setProperty('pointer-events', 'none');
    iframe.src = '/frame/' + frameName;
    document.body.appendChild(iframe);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.__t1 = {
    storage: storage,
    hostViolations: hostViolations,
    waitReady: function (ms) {
      return Promise.race([
        ready,
        new Promise(function (resolve) {
          setTimeout(function () {
            resolve({ timeout: true });
          }, ms);
        }),
      ]);
    },
    render: function (id, text, ms) {
      return new Promise(function (resolve) {
        var timer = setTimeout(function () {
          delete pending[id];
          resolve({ timeout: true });
        }, ms);
        pending[id] = function (msg) {
          clearTimeout(timer);
          resolve(msg);
        };
        iframe.contentWindow.postMessage({ type: 'render', id: id, text: text }, '*');
      });
    },
    frameStyle: function () {
      var cs = getComputedStyle(iframe);
      return {
        clientWidth: document.documentElement.clientWidth,
        position: cs.position,
        left: cs.left,
        top: cs.top,
        width: cs.width,
        height: cs.height,
        borderTopWidth: cs.borderTopWidth,
        visibility: cs.visibility,
        pointerEvents: cs.pointerEvents,
      };
    },
  };
})();
```

`run.mjs`:

```js
// T1 scratch check: does a sandboxed frame with a strict meta policy run its
// own script and block an image load from diagram text, in three engines and
// under three host set-ups? Run: node run.mjs
import { readFile, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium, firefox, webkit } from '<repository>/node_modules/playwright-core/index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.join(here, 'site');

const SETUPS = [
  { name: 'no header', header: null },
  {
    name: "default-src 'self' header",
    header: "default-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'self'",
  },
  {
    name: 'nonce + strict-dynamic header',
    header: "script-src 'nonce-abc' 'strict-dynamic'; object-src 'none'",
  },
];

const FLOW = 'flowchart TD\n  A[Start] --> B[End]';
const SEQ =
  'sequenceDiagram\n  participant Alice\n  properties Alice: {"icon": "/hit.png"}\n  Alice->>Alice: hi';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function startServer(header) {
  const log = [];
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    log.push({
      t: Date.now(),
      path: url.pathname,
      referer: req.headers.referer || '',
      fetchDest: req.headers['sec-fetch-dest'] || '',
    });
    const headers = { 'Cache-Control': 'no-store' };
    if (header) headers['Content-Security-Policy'] = header;
    if (url.pathname === '/hit.png') {
      res.writeHead(200, { ...headers, 'Content-Type': 'image/png' });
      res.end(PNG);
      return;
    }
    const allowed = [
      '/host.html',
      '/host.js',
      '/frame/frame.html',
      '/frame/frame-nocsp.html',
      '/frame/frame.js',
      '/frame/mermaid.min.js',
    ];
    if (!allowed.includes(url.pathname)) {
      res.writeHead(404, headers);
      res.end('not found');
      return;
    }
    if (url.pathname === '/host.html')
      headers['Set-Cookie'] = 't1=host-cookie; Path=/; SameSite=Lax';
    const body = await readFile(path.join(site, url.pathname));
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(url.pathname)] });
    res.end(body);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        origin: `http://127.0.0.1:${port}`,
        log,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isHit = (p) => p === '/hit.png';

function flowDrew(r) {
  if (!r || !r.ok || typeof r.svg !== 'string') return false;
  const nodes = (r.svg.match(/class="node /g) || []).length;
  return (
    r.svg.startsWith('<svg') &&
    /aria-roledescription="flowchart/.test(r.svg) &&
    nodes >= 2 &&
    r.svg.includes('Start') &&
    r.svg.includes('End')
  );
}
function seqDrew(r) {
  if (!r || !r.ok || typeof r.svg !== 'string') return false;
  return (
    r.svg.startsWith('<svg') &&
    /aria-roledescription="sequence"/.test(r.svg) &&
    r.svg.includes('Alice') &&
    r.svg.includes('>hi<')
  );
}

function viewBox(r) {
  const m = (r?.svg || '').match(/viewBox="([^"]*)"/);
  return m ? m[1] : null;
}

async function runOne(browser, setup, frameName, charts) {
  const server = await startServer(setup.header);
  const context = await browser.newContext();
  const routed = [];
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    routed.push({ t: Date.now(), path: u.pathname });
    return route.continue();
  });
  const page = await context.newPage();
  const consoleLines = [];
  page.on('console', (m) => consoleLines.push(`${m.type()}: ${m.text()}`.slice(0, 300)));
  page.on('pageerror', (e) => consoleLines.push(`pageerror: ${String(e.message).slice(0, 300)}`));

  const out = { setup: setup.name, frame: frameName };
  await page.goto(`${server.origin}/host.html?frame=${frameName}`, { waitUntil: 'load' });
  out.hostScriptRan = await page.evaluate(() => typeof window.__t1 === 'object');
  if (!out.hostScriptRan) {
    out.note = 'host script did not run';
  } else {
    const ready = await page.evaluate(() => window.__t1.waitReady(20000));
    out.frameScriptRan = !ready.timeout;
    out.readyOrigin = ready.origin ?? null;
    out.hasMermaid = ready.msg?.hasMermaid ?? null;
    out.probes = ready.msg?.probes ?? null;
    out.frameStyle = await page.evaluate(() => window.__t1.frameStyle());
    if (out.frameScriptRan) {
      if (charts.includes('flow')) {
        const r = await page.evaluate((t) => window.__t1.render(1, t, 30000), FLOW);
        out.flow = {
          drew: flowDrew(r),
          ok: r.ok ?? false,
          error: r.error ?? (r.timeout ? 'timeout' : null),
          svgLength: r.svg?.length ?? 0,
          viewBox: viewBox(r),
          violations: r.violations ?? [],
        };
      }
      if (charts.includes('seq')) {
        const routedMark = routed.length;
        const serverMark = server.log.length;
        const r = await page.evaluate((t) => window.__t1.render(2, t, 30000), SEQ);
        await sleep(1500);
        const img = (r.svg || '').match(/<image[^>]*>/);
        out.seq = {
          drew: seqDrew(r),
          ok: r.ok ?? false,
          error: r.error ?? (r.timeout ? 'timeout' : null),
          svgLength: r.svg?.length ?? 0,
          viewBox: viewBox(r),
          imageElement: img ? img[0] : null,
          violations: r.violations ?? [],
          hitRouted: routed.slice(routedMark).filter((x) => isHit(x.path)).length,
          hitServer: server.log.slice(serverMark).filter((x) => isHit(x.path)).length,
        };
      }
    }
    out.hostViolations = await page.evaluate(() => window.__t1.hostViolations);
  }
  await sleep(300);
  out.hitRoutedTotal = routed.filter((x) => isHit(x.path)).length;
  out.hitServerTotal = server.log.filter((x) => isHit(x.path)).length;
  out.serverPaths = server.log.map((x) => x.path);
  out.routedPaths = routed.map((x) => x.path);
  out.console = consoleLines;
  await context.close();
  await server.close();
  return out;
}

const engines = [
  ['chromium', () => chromium.launch({ channel: 'chrome', headless: true })],
  ['firefox', () => firefox.launch({ headless: true })],
  ['webkit', () => webkit.launch({ headless: true })],
];

// Pass engine names (chromium, firefox, webkit) to run only those.
const wanted = process.argv.slice(2);
const results = [];
for (const [name, launch] of engines) {
  if (wanted.length && !wanted.includes(name)) continue;
  let browser;
  try {
    browser = await launch();
  } catch (e) {
    const launchError =
      String(e.message)
        .split('\n')
        .filter((l) => /err\]|exit/.test(l))
        .join(' / ') || String(e.message).split('\n')[0];
    results.push({ engine: name, version: null, launchError, runs: [], control: null });
    continue;
  }
  const version = browser.version();
  const runs = [];
  for (const setup of SETUPS)
    runs.push(await runOne(browser, setup, 'frame.html', ['flow', 'seq']));
  const control = await runOne(browser, SETUPS[0], 'frame-nocsp.html', ['seq']);
  results.push({ engine: name, version, runs, control });
  await browser.close();
}

for (const r of results)
  await writeFile(path.join(here, `results-${r.engine}.json`), JSON.stringify(r, null, 2));

const yn = (v) => (v === true ? 'yes' : v === false ? 'no' : String(v));
const canRead = (p) =>
  p == null ? 'n/a' : p.readable ? `yes (${p.value})` : `no (${p.error.split(':')[0]})`;
for (const r of results) {
  console.log(`\n== ${r.engine} ${r.version}`);
  if (r.launchError) {
    console.log(`did not launch: ${r.launchError}`);
    continue;
  }
  for (const run of r.runs) {
    console.log(
      [
        run.setup,
        `script ran: ${yn(run.frameScriptRan)}`,
        `origin: ${run.probes?.origin ?? 'n/a'}`,
        `flow drew: ${yn(run.flow?.drew)} (viewBox ${run.flow?.viewBox ?? 'n/a'})`,
        `parent.document: ${canRead(run.probes?.parentDocument)}`,
        `cookie: ${canRead(run.probes?.cookie)}`,
        `localStorage: ${canRead(run.probes?.localStorage)}`,
        `seq drew: ${yn(run.seq?.drew)}`,
        `hit.png routed/server: ${run.seq ? `${run.seq.hitRouted}/${run.seq.hitServer}` : 'n/a'} (total ${run.hitRoutedTotal}/${run.hitServerTotal})`,
      ].join(' | '),
    );
  }
  const c = r.control;
  console.log(
    `control (no meta, no header) | script ran: ${yn(c.frameScriptRan)} | seq drew: ${yn(c.seq?.drew)} | hit.png routed/server: ${c.seq?.hitRouted}/${c.seq?.hitServer}`,
  );
}
```

The console output of the second run, `node run.mjs chromium webkit` at `a231a69`, exit code 0:

```text
== chromium 159.0.8154.108
no header | script ran: yes | origin: null | flow drew: yes (viewBox 4 4 168 146) | parent.document: no (SecurityError) | cookie: no (SecurityError) | localStorage: no (SecurityError) | seq drew: yes | hit.png routed/server: 0/0 (total 0/0)
default-src 'self' header | script ran: yes | origin: null | flow drew: yes (viewBox 4 4 168 216) | parent.document: no (SecurityError) | cookie: no (SecurityError) | localStorage: no (SecurityError) | seq drew: yes | hit.png routed/server: 0/0 (total 0/0)
nonce + strict-dynamic header | script ran: no | origin: n/a | flow drew: undefined (viewBox n/a) | parent.document: n/a | cookie: n/a | localStorage: n/a | seq drew: undefined | hit.png routed/server: n/a (total 0/0)
control (no meta, no header) | script ran: yes | seq drew: yes | hit.png routed/server: 1/1

== webkit 27.2
no header | script ran: yes | origin: null | flow drew: yes (viewBox 4 4 168 146) | parent.document: no (SecurityError) | cookie: no (SecurityError) | localStorage: no (SecurityError) | seq drew: yes | hit.png routed/server: 0/0 (total 0/0)
default-src 'self' header | script ran: yes | origin: null | flow drew: yes (viewBox 4 4 168 216) | parent.document: no (SecurityError) | cookie: no (SecurityError) | localStorage: no (SecurityError) | seq drew: yes | hit.png routed/server: 0/0 (total 0/0)
nonce + strict-dynamic header | script ran: no | origin: n/a | flow drew: undefined (viewBox n/a) | parent.document: n/a | cookie: n/a | localStorage: n/a | seq drew: undefined | hit.png routed/server: n/a (total 0/0)
control (no meta, no header) | script ran: yes | seq drew: yes | hit.png routed/server: 1/1
```

The first run's Firefox lines, from `node run.mjs` at `0d787a8`, exit code 0 (the browser's log lines shortened):

```text
== firefox null
did not launch: [pid=12434][err] *** You are running in headless mode. / [pid=12434][err] Could not find profile folder. / [pid=12434] <process did exit: exitCode=1, signal=null>
```

Result: continue
