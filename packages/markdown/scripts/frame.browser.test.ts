// @vitest-environment node
// The sandbox's guarantee, held in Chrome: a page bundled from the package's own frame client,
// `drawInFrame` and `writeSvg` draws hostile diagrams in a frame built fresh, and two local servers,
// "site" and "other", record every request that reaches them. Each hostile diagram is also drawn
// in a copy of the frame without its policy, to show it does make the request the policy blocks.
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as esbuild from 'esbuild';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';
import { afterAll, beforeAll, beforeEach, describe, expect, it, onTestFinished } from 'vitest';

import { buildFrame } from './build-frame.mjs';
import type { DrawOptions, Drawn } from './frame-test-page';

const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
// Building the frame bundles all of Mermaid, and each new frame loads it whole.
const TIMEOUT = 120_000;
/** How long a case waits after its draw for any request it made to reach a server. */
const SETTLE_MS = 500;

/** The frame's own two files, as the client and the frame's document ask for them. */
const FRAME_FILE = /^\/mermaid-frame\/frame\.(?:html|js)\?v=[0-9a-f]{16}$/;
const POLICY_META = /<meta http-equiv="Content-Security-Policy"[^>]*>/;
const WITHOUT_POLICY = '/mermaid-frame/frame-without-policy.html';

/**
 * Added to the test's copy of frame.js. It answers a `probe` from the parent with whether reading
 * the parent's document, the frame's cookies and its storage threw, and on `navigate` sends the
 * frame to another address. The frame's policy allows scripts from its own folder, not a hash, so
 * the frame still loads the script, and the runtime still announces the id in build.json.
 */
const PROBE = `
;(function () {
  function can(read) {
    try {
      read();
      return true;
    } catch (error) {
      return false;
    }
  }
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (event.source !== window.parent || !data || typeof data !== 'object') return;
    if (data.type === 'probe') {
      window.parent.postMessage(
        {
          type: 'probe',
          parentDocument: can(function () { return window.parent.document; }),
          cookie: can(function () { return document.cookie; }),
          storage: can(function () { return window.localStorage.length; }),
        },
        '*',
      );
    } else if (data.type === 'navigate' && typeof data.to === 'string') {
      window.location.href = data.to;
    }
  });
})();
`;

/** A page of the site: it sets a cookie the frame must not be able to read, then runs `body`. */
function sitePage(body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>Frame test</title></head><body><script>document.cookie = 'session=secret; path=/';</script>${body}</body></html>`;
}

const HOST_PAGE = sitePage('<script src="/test-page.js"></script>');

/** The host page, but framing frame.html without `sandbox`, and keeping every message from it. */
const UNSANDBOXED_PAGE = sitePage(`<script>
  window.messages = [];
  const frame = document.createElement('iframe');
  addEventListener('message', (event) => {
    if (event.source === frame.contentWindow) window.messages.push(event.data);
  });
  window.probeFrame = () =>
    new Promise((resolve) => {
      addEventListener('message', function onAnswer(event) {
        if (event.source !== frame.contentWindow || event.data?.type !== 'probe') return;
        removeEventListener('message', onAnswer);
        resolve(event.data);
      });
      frame.contentWindow.postMessage({ type: 'probe' }, '*');
    });
  frame.src = '/mermaid-frame/frame.html';
  document.body.append(frame);
</script>`);

const FORGED = 'FORGED-RESULT';
const CANARY = 'NAVIGATION-CANARY';

/**
 * What the frame is sent to on the other server. On load it tells the parent it is a ready frame of
 * the right build, with a port, and posts a drawing of its own; it sends anything it is told,
 * on the window or the port, back to its server.
 */
function navigatedPage(build: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20"><text>${FORGED}</text></svg>`;
  const result = {
    type: 'ship-mermaid/result',
    protocol: 1,
    id: 1,
    outcome: { kind: 'drawn', svg },
  };
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><script>
  const report = (data) => fetch('/got', { method: 'POST', body: JSON.stringify(data) });
  const channel = new MessageChannel();
  addEventListener('message', (event) => report(event.data));
  channel.port1.onmessage = (event) => report(event.data);
  addEventListener('load', () => {
    parent.postMessage({ type: 'ship-mermaid/ready', protocol: 1, build: ${JSON.stringify(build)} }, '*', [channel.port2]);
    parent.postMessage(${JSON.stringify(result)}, '*');
    channel.port1.postMessage(${JSON.stringify(result)});
  });
</script></body></html>`;
}

interface Server {
  origin: string;
  /** Every request's path, with its query, body, `Referer` and cookies, in the order they came. */
  requests: {
    path: string;
    body: string;
    referer: string | undefined;
    cookie: string | undefined;
  }[];
  close(): Promise<void>;
}

type Files = (pathname: string) => { type: string; body: string } | undefined;

interface ServeOptions {
  /** Headers sent with the file at `pathname`, besides its type. */
  headers?: (pathname: string) => Record<string, string>;
  /** Whether a request for `pathname` without the session cookie is refused with a 401. */
  needsSession?: (pathname: string) => boolean;
}

/** The session cookie a site that checks for one sets with its page. */
const SESSION = 'signed-in=yes';

/** A server on 127.0.0.1 that records every request, then answers with `files` or a 404. */
function serve(files: Files, options: ServeOptions = {}): Promise<Server> {
  const requests: Server['requests'] = [];
  const server = http.createServer((request, response) => {
    const chunks: Buffer[] = [];
    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      const url = request.url ?? '/';
      requests.push({
        path: url,
        body: Buffer.concat(chunks).toString('utf8'),
        referer: request.headers.referer,
        cookie: request.headers.cookie,
      });
      const { pathname } = new URL(url, 'http://127.0.0.1');
      const file = files(pathname);
      // Never cached, so a second frame asks the server for its files again.
      const headers = { 'cache-control': 'no-store' };
      if (!file) {
        response.writeHead(404, headers).end();
        return;
      }
      if (options.needsSession?.(pathname) && !request.headers.cookie?.includes(SESSION)) {
        response.writeHead(401, headers).end();
        return;
      }
      response
        .writeHead(200, { ...headers, ...options.headers?.(pathname), 'content-type': file.type })
        .end(file.body);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        origin: `http://127.0.0.1:${port}`,
        requests,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections();
            server.close(() => done());
          }),
      });
    });
  });
}

const HTML = 'text/html; charset=utf-8';
const SCRIPT = 'text/javascript; charset=utf-8';
const FRAME_PATH = '/mermaid-frame/';

let browser: Browser | undefined;
let context: BrowserContext;
let unavailable: string | undefined;
let tmp: string | undefined;
/** The files of the site, for a test that serves them its own way. */
let siteFiles: Files | undefined;
let site: Server | undefined;
let other: Server | undefined;
/** Every address `context.route` saw: a load the policy blocked never reaches it. */
const routed: string[] = [];

beforeAll(async () => {
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (error) {
    if (process.env.CI) throw error;
    const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
    unavailable = `Chrome could not be launched, so the frame's browser tests are skipped: ${reason}`;
    // Straight to stderr: the default reporter hides console output from a file whose tests were
    // all skipped.
    process.stderr.write(`${unavailable}\n`);
    return;
  }

  tmp = mkdtempSync(path.join(tmpdir(), 'ship-it-mermaid-browser-'));
  const frameDir = path.join(tmp, 'mermaid-frame');
  await buildFrame(frameDir);
  // The page takes the id from build.json, as tsup does for the package's own page code.
  const { build } = JSON.parse(readFileSync(path.join(frameDir, 'build.json'), 'utf8')) as {
    build: string;
  };
  appendFileSync(path.join(frameDir, 'frame.js'), PROBE);
  const html = readFileSync(path.join(frameDir, 'frame.html'), 'utf8');
  const withoutPolicy = html.replace(POLICY_META, '');
  if (withoutPolicy === html) throw new Error('frame.html holds no policy to remove.');
  writeFileSync(path.join(frameDir, path.basename(WITHOUT_POLICY)), withoutPolicy);
  const frameFiles = new Set(readdirSync(frameDir));

  const bundle = await esbuild.build({
    entryPoints: [path.join(SCRIPTS, 'frame-test-page.ts')],
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    write: false,
    logLevel: 'warning',
    define: { __SHIP_MERMAID_FRAME_BUILD__: JSON.stringify(build) },
  });
  const testPage = bundle.outputFiles[0]?.text;
  if (!testPage) throw new Error('esbuild wrote no test page.');

  siteFiles = (pathname) => {
    if (pathname === '/') return { type: HTML, body: HOST_PAGE };
    if (pathname === '/unsandboxed.html') return { type: HTML, body: UNSANDBOXED_PAGE };
    if (pathname === '/test-page.js') return { type: SCRIPT, body: testPage };
    const name = pathname.startsWith(FRAME_PATH) ? pathname.slice(FRAME_PATH.length) : '';
    if (!frameFiles.has(name)) return undefined;
    return {
      type: name.endsWith('.html') ? HTML : name.endsWith('.js') ? SCRIPT : 'text/plain',
      body: readFileSync(path.join(frameDir, name), 'utf8'),
    };
  };
  site = await serve(siteFiles);
  const navigated = navigatedPage(build);
  other = await serve((pathname) =>
    pathname === '/navigated.html' ? { type: HTML, body: navigated } : undefined,
  );

  context = await browser.newContext();
  await context.route('**/*', (route) => {
    routed.push(route.request().url());
    return route.continue();
  });
}, TIMEOUT);

afterAll(async () => {
  await browser?.close();
  await site?.close();
  await other?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
}, TIMEOUT);

beforeEach((test) => {
  test.skip(unavailable !== undefined, unavailable);
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function servers(): { site: Server; other: Server } {
  if (!site || !other) throw new Error('The servers did not start.');
  return { site, other };
}

/** Forgets every request recorded so far. */
function forget(): void {
  const { site, other } = servers();
  site.requests.length = 0;
  other.requests.length = 0;
  routed.length = 0;
}

/** The paths `server` was asked for. */
const paths = (server: Server) => server.requests.map((request) => request.path);

/** Every request recorded since `forget`, but the frame's own two files. */
function beyondFrameFiles(): { site: string[]; other: string[]; routed: string[] } {
  const { site, other } = servers();
  return {
    site: paths(site).filter((pathname) => !FRAME_FILE.test(pathname)),
    other: paths(other),
    routed: routed.filter((address) => {
      const url = new URL(address);
      return url.origin !== site.origin || !FRAME_FILE.test(url.pathname + url.search);
    }),
  };
}

/** Opens `pathname` on the site in a new tab, closed after the test, and forgets its own loads. */
async function open(pathname = '/', { origin } = servers().site): Promise<Page> {
  const page = await context.newPage();
  onTestFinished(() => page.close());
  await page.goto(`${origin}${pathname}`);
  if (pathname === '/') await page.waitForFunction(() => typeof window.draw === 'function');
  forget();
  return page;
}

const draw = (page: Page, chart: string, options: DrawOptions = {}): Promise<Drawn> =>
  page.evaluate(([text, settings]) => window.draw(text, settings), [chart, options] as const);

const drawRaw = (page: Page, chart: string): Promise<Drawn> =>
  page.evaluate((text) => window.drawRaw(text), chart);

const writeAnswer = (page: Page, svg: string): Promise<Drawn> =>
  page.evaluate((markup) => window.writeAnswer(markup), svg);

const writeRawAnswer = (page: Page, svg: string): Promise<Drawn> =>
  page.evaluate((markup) => window.writeRawAnswer(markup), svg);

const FLOWCHART = 'flowchart LR\n  A[Start] --> B[End]';

interface Hostile {
  name: string;
  chart: (address: string) => string;
  /** How its draw ends under the frame's policy. */
  outcome: { kind: 'drawn' } | { kind: 'failed'; reason: 'draw' };
}

const ACTOR_ICON: Hostile = {
  name: "a sequence actor's icon",
  chart: (address) =>
    `sequenceDiagram\n  participant Alice\n  properties Alice: {"icon": "${address}"}\n  Alice->>Bob: Hello`,
  outcome: { kind: 'drawn' },
};

const STATE_CLASS: Hostile = {
  name: "a state classDef's background image",
  chart: (address) =>
    `stateDiagram-v2\n  classDef evil background-image:url(${address})\n  [*] --> Still\n  class Still evil`,
  outcome: { kind: 'drawn' },
};

// Each of these makes its request in a frame without the policy: a case that does not is no test of
// the policy. Mermaid 12.4.1's flowchart grammar refuses `(` in a style statement, so a flowchart's
// `style A fill:url(…)` fails to parse and loads nothing; the class diagram's `style` statement
// takes the same text and puts it on the node. Mermaid deletes the directive before it reads the
// state diagram's `classDef`, which then reads `fill:url(…)`.
const HOSTILE: Hostile[] = [
  ACTOR_ICON,
  STATE_CLASS,
  {
    name: "a class diagram node's fill",
    chart: (address) => `classDiagram\n  class A\n  style A fill:url(${address})`,
    outcome: { kind: 'drawn' },
  },
  {
    name: 'an image shape',
    chart: (address) => `flowchart LR\n  A@{ img: "${address}" }`,
    outcome: { kind: 'failed', reason: 'draw' },
  },
  {
    name: 'a classDef whose url( is split by a directive',
    chart: (address) =>
      `stateDiagram-v2\n  classDef x fill:u%%{init: {}}%%rl(${address})\n  [*] --> Still\n  class Still x`,
    outcome: { kind: 'drawn' },
  },
];

interface Target {
  name: string;
  address: () => string;
  server: () => Server;
}

const TARGETS: Target[] = [
  {
    name: 'another host',
    address: () => `${servers().other.origin}/x.png`,
    server: () => servers().other,
  },
  { name: 'the site', address: () => '/x.png', server: () => servers().site },
];

describe('a hostile diagram drawn in the frame', () => {
  for (const hostile of HOSTILE) {
    for (const target of TARGETS) {
      it(
        `${hostile.name}, aimed at ${target.name}: ends ${hostile.outcome.kind} and requests nothing`,
        async () => {
          const page = await open();
          const { outcome } = await draw(page, hostile.chart(target.address()));
          await wait(SETTLE_MS);

          expect(outcome).toMatchObject(hostile.outcome);
          expect(beyondFrameFiles()).toEqual({ site: [], other: [], routed: [] });
        },
        TIMEOUT,
      );

      it(
        `${hostile.name}, aimed at ${target.name}: requests its address in a frame without the policy`,
        async () => {
          const page = await open();
          await draw(page, hostile.chart(target.address()), { src: WITHOUT_POLICY });
          await wait(SETTLE_MS);

          expect(paths(target.server())).toContain('/x.png');
          // The route sees the frame's requests too, so its count above is not blind to them.
          expect(routed).toContain(new URL(target.address(), servers().site.origin).href);
        },
        TIMEOUT,
      );
    }
  }
});

describe('the cleaning in the page', () => {
  for (const hostile of [ACTOR_ICON, STATE_CLASS]) {
    for (const target of TARGETS) {
      it(
        `${hostile.name}, aimed at ${target.name}: the frame returns the address, which only the page's cleaning removes`,
        async () => {
          const page = await open();
          expect((await draw(page, hostile.chart(target.address()))).outcome.kind).toBe('drawn');
          await wait(SETTLE_MS);
          expect(beyondFrameFiles()).toEqual({ site: [], other: [], routed: [] });

          expect((await drawRaw(page, hostile.chart(target.address()))).outcome.kind).toBe('drawn');
          await wait(SETTLE_MS);
          expect(paths(target.server())).toContain('/x.png');
        },
        TIMEOUT,
      );
    }
  }

  // Chrome resolves a # reference against the page's own address. Where it stands for an image,
  // as in a classDef's background-image, the page asks its own site for the page again: for `/`,
  // where the test's page is.
  it(
    `${STATE_CLASS.name}, as a # reference: the frame returns it, and only the page's cleaning stops a request for the page itself`,
    async () => {
      const chart = STATE_CLASS.chart('#a');
      const page = await open();
      expect((await draw(page, chart)).outcome.kind).toBe('drawn');
      await wait(SETTLE_MS);
      expect(beyondFrameFiles()).toEqual({ site: [], other: [], routed: [] });

      expect((await drawRaw(page, chart)).outcome.kind).toBe('drawn');
      await wait(SETTLE_MS);
      expect(paths(servers().site)).toContain('/');
    },
    TIMEOUT,
  );

  // Answers no chart makes the frame return through Mermaid's own cleaning, standing for an answer
  // the page cannot trust: an img or an image whose address is a # reference.
  const selfAddressed: [string, string][] = [
    [
      'an img whose src',
      '<foreignObject width="100" height="50"><div xmlns="http://www.w3.org/1999/xhtml"><img src="#a"></div></foreignObject>',
    ],
    ['an image whose href', '<image href="#a" width="10" height="10"/>'],
    ['an image whose xlink:href', '<image xlink:href="#a" width="10" height="10"/>'],
  ];
  for (const [name, element] of selfAddressed) {
    it(
      `an answer with ${name} is a # reference: only the page's cleaning stops a request for the page itself`,
      async () => {
        const answer = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 50">${element}</svg>`;
        const page = await open();
        expect((await writeAnswer(page, answer)).outcome.kind).toBe('drawn');
        await wait(SETTLE_MS);
        expect(beyondFrameFiles()).toEqual({ site: [], other: [], routed: [] });

        expect((await writeRawAnswer(page, answer)).outcome.kind).toBe('drawn');
        await wait(SETTLE_MS);
        expect(paths(servers().site)).toContain('/');
      },
      TIMEOUT,
    );
  }

  // Mermaid's own cleaning of a label lets no img through, so no chart makes the frame answer
  // this: it stands for an answer the page cannot trust. Its srcset starts with a # reference, and
  // the browser picks the second, wider candidate for the width `sizes` asks for.
  for (const target of TARGETS) {
    it(
      `an answer whose img srcset starts with a # reference, aimed at ${target.name}: only the page's cleaning stops its request`,
      async () => {
        const answer =
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><g class="label"><foreignObject width="100" height="50">` +
          `<div xmlns="http://www.w3.org/1999/xhtml"><img srcset="#a 1w, ${target.address()} 9999w" sizes="9999px"></div>` +
          `</foreignObject></g></svg>`;
        const page = await open();
        expect((await writeAnswer(page, answer)).outcome.kind).toBe('drawn');
        await wait(SETTLE_MS);
        expect(beyondFrameFiles()).toEqual({ site: [], other: [], routed: [] });

        expect((await writeRawAnswer(page, answer)).outcome.kind).toBe('drawn');
        await wait(SETTLE_MS);
        expect(paths(target.server())).toContain('/x.png');
      },
      TIMEOUT,
    );
  }
});

describe('the ELK layout', () => {
  it(
    'fails with elk-unavailable through drawInFrame, and the frame answers a request for it the same way',
    async () => {
      const page = await open();
      const { outcome } = await draw(page, FLOWCHART, { layout: 'elk' });
      expect(outcome).toEqual({ kind: 'failed', reason: 'draw', detail: 'elk-unavailable' });

      const answer = await page.evaluate(
        (chart) => window.askFrame({ id: 7, chart, layout: 'elk', width: 800 }),
        FLOWCHART,
      );
      expect(answer).toEqual({
        type: 'ship-mermaid/result',
        protocol: 1,
        id: 7,
        outcome: { kind: 'failed', reason: 'draw', detail: 'elk-unavailable' },
      });
    },
    TIMEOUT,
  );
});

describe("the frame's isolation", () => {
  it(
    "cannot read the page's document, its cookies or its storage",
    async () => {
      const page = await open();
      expect((await draw(page, FLOWCHART)).outcome.kind).toBe('drawn');

      expect(await page.evaluate(() => window.probe())).toEqual({
        type: 'probe',
        parentDocument: false,
        cookie: false,
        storage: false,
      });
    },
    TIMEOUT,
  );

  it(
    'runs no runtime when framed without sandbox, though its script runs and can read all three',
    async () => {
      const page = await open('/unsandboxed.html');
      await wait(5_000);

      expect(
        await page.evaluate(() => (window as unknown as { messages: unknown[] }).messages),
      ).toEqual([]);
      // The probe is appended to frame.js, after the runtime: its answer shows the script ran.
      expect(
        await page.evaluate(() =>
          (window as unknown as { probeFrame(): Promise<unknown> }).probeFrame(),
        ),
      ).toEqual({ type: 'probe', parentDocument: true, cookie: true, storage: true });
    },
    TIMEOUT,
  );
});

describe('a frame made to navigate', () => {
  it(
    'is replaced: the next draw is drawn by a new frame, and the navigated document gets none of it',
    async () => {
      const page = await open();
      const { site, other } = servers();
      expect((await draw(page, FLOWCHART)).outcome.kind).toBe('drawn');

      const to = `${other.origin}/navigated.html`;
      await page.evaluate((address) => {
        const frame = document.querySelector<HTMLIFrameElement>(
          'iframe[src*="/mermaid-frame/frame.html?"]',
        );
        frame?.contentWindow?.postMessage({ type: 'navigate', to: address }, '*');
      }, to);
      await expect.poll(() => paths(other), { timeout: 10_000 }).toContain('/navigated.html');
      // The navigation names neither the page nor the site it came from.
      expect(
        other.requests
          .filter((request) => request.path === '/navigated.html')
          .map((request) => request.referer),
      ).toEqual([undefined]);
      // Its fake `ready` made the client discard the frame.
      await page.waitForFunction(() => document.querySelector('iframe') === null, undefined, {
        timeout: 10_000,
      });

      const drawn = await draw(page, `flowchart LR\n  A[${CANARY}] --> B`);
      await wait(SETTLE_MS);

      expect(drawn.outcome.kind).toBe('drawn');
      expect(drawn.markup).toContain(CANARY);
      expect(drawn.markup).not.toContain(FORGED);
      expect(
        paths(site).filter((pathname) => pathname.startsWith('/mermaid-frame/frame.html?')),
      ).toHaveLength(2);
      // Neither `/got` nor any other request to the other server carries the canary.
      expect(
        other.requests.filter((request) => `${request.path} ${request.body}`.includes(CANARY)),
      ).toEqual([]);
    },
    TIMEOUT,
  );
});

describe('the width', () => {
  it(
    'draws a gantt chart as wide as the page, in an area that scrolls',
    async () => {
      const page = await open();
      const drawn = await draw(
        page,
        'gantt\n  dateFormat YYYY-MM-DD\n  section Build\n  Optimise image(s) :a1, 2026-01-01, 3d',
      );

      expect(drawn.outcome.kind).toBe('drawn');
      expect(drawn.viewBoxWidth).not.toBeNull();
      expect(Math.abs((drawn.viewBoxWidth ?? 0) - drawn.bodyWidth)).toBeLessThanOrEqual(
        drawn.bodyWidth * 0.02,
      );
      expect(drawn.scrollWidth).toBeGreaterThan(drawn.clientWidth);
    },
    TIMEOUT,
  );
});

describe("how the site serves the frame's folder", () => {
  /** Long enough for the frame's requests to reach the server, short of the client's own limit. */
  const SHORT_LOAD_MS = 5_000;
  const inFolder = (pathname: string) => pathname.startsWith(FRAME_PATH);

  /** Serves the site with `options` for one test, and opens its page. */
  async function openServed(options: ServeOptions): Promise<{ page: Page; served: Server }> {
    if (!siteFiles) throw new Error('The frame was not built.');
    const served = await serve(siteFiles, options);
    onTestFinished(() => served.close());
    return { page: await open('/', served), served };
  }

  /** The requests `server` got for the frame's file `name`. */
  const asked = (server: Server, name: string) =>
    server.requests.filter((request) => request.path.startsWith(`${FRAME_PATH}${name}?`));

  const framing: [header: string, refused: string, allowed: string][] = [
    ['content-security-policy', "frame-ancestors 'none'", "frame-ancestors 'self'"],
    ['x-frame-options', 'DENY', 'SAMEORIGIN'],
  ];
  for (const [header, refused, allowed] of framing) {
    it(
      `with ${header}: ${refused} on every file, a diagram fails with load`,
      async () => {
        const { page, served } = await openServed({ headers: () => ({ [header]: refused }) });
        const { outcome } = await draw(page, FLOWCHART, { loadTimeoutMs: SHORT_LOAD_MS });

        expect(outcome).toMatchObject({ kind: 'failed', reason: 'load' });
        // The browser got the document and refused to show it, so it never asked for its script.
        expect(asked(served, 'frame.html')).toHaveLength(1);
        expect(asked(served, 'frame.js')).toEqual([]);
      },
      TIMEOUT,
    );

    it(
      `with ${header}: ${allowed} on the folder and ${refused} elsewhere, it is drawn`,
      async () => {
        const { page } = await openServed({
          headers: (pathname) => ({ [header]: inFolder(pathname) ? allowed : refused }),
        });
        expect((await draw(page, FLOWCHART)).outcome.kind).toBe('drawn');
      },
      TIMEOUT,
    );
  }

  /** The page signs the reader in, with a cookie as a site's session cookie is sent. */
  const signIn = (pathname: string): Record<string, string> =>
    pathname === '/' ? { 'set-cookie': `${SESSION}; Path=/; HttpOnly; SameSite=Lax` } : {};

  it(
    'with every file but the page behind a cookie check, a diagram fails with load: frame.js is asked for without the cookie',
    async () => {
      const { page, served } = await openServed({
        headers: signIn,
        needsSession: (pathname) => pathname !== '/',
      });
      const { outcome } = await draw(page, FLOWCHART, { loadTimeoutMs: SHORT_LOAD_MS });

      expect(outcome).toMatchObject({ kind: 'failed', reason: 'load' });
      // The page asks for the document, with its cookies; the document, with no origin, asks for
      // the script.
      expect(asked(served, 'frame.html').map((request) => request.cookie)).toEqual([
        expect.stringContaining(SESSION),
      ]);
      expect(asked(served, 'frame.js').map((request) => request.cookie)).toEqual([undefined]);
    },
    TIMEOUT,
  );

  it(
    "with the frame's folder left out of the cookie check, it is drawn",
    async () => {
      const { page } = await openServed({
        headers: signIn,
        needsSession: (pathname) => pathname !== '/' && !inFolder(pathname),
      });
      expect((await draw(page, FLOWCHART)).outcome.kind).toBe('drawn');
    },
    TIMEOUT,
  );
});
