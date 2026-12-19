// The frame client with a stand-in frame: a `ready` dispatched on the page's window as if from the
// frame's window, carrying one end of a real `MessageChannel`, and draws answered on the other end.
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { DRAW_TIMEOUT_MS } from '../render';
import { MAX_TEXT_SIZE } from '../scan';

import {
  FRAME_LOAD_TIMEOUT_MS,
  createFrameClient,
  type FrameClient,
  type FrameDrawOutcome,
  type FrameDrawRequest,
} from './client';
import {
  MAX_DETAIL_LENGTH,
  MAX_SVG_LENGTH,
  PROTOCOL,
  type DrawMessage,
  type ResultMessage,
} from './protocol';

const SRC = '/mermaid-frame/frame.html';
const BUILD = 'test-build';
const SVG = '<svg viewBox="0 0 416 442"><g><rect/></g></svg>';
const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';

const PALETTE = {
  colors: {
    bg: '#0a0a0b',
    panel: '#111113',
    'panel-2': '#16161a',
    border: '#1f1f24',
    'border-strong': '#2a2a31',
    text: '#ededef',
    'text-muted': '#8a8a94',
    accent: '#4cdbe3',
  },
  fontFamily: 'Inter, sans-serif',
};

const DRAWN: FrameDrawOutcome = { kind: 'drawn', svg: SVG };
const LOAD_FAILED: FrameDrawOutcome = { kind: 'failed', reason: 'load' };
const DRAW_FAILED: FrameDrawOutcome = { kind: 'failed', reason: 'draw' };
const MISMATCH: FrameDrawOutcome = { kind: 'failed', reason: 'setup', detail: 'build-mismatch' };
const SKIPPED: FrameDrawOutcome = { kind: 'skipped' };

let errors: MockInstance<typeof console.error>;
const clients: FrameClient[] = [];
const opened: MessagePort[] = [];

beforeEach(() => {
  errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  for (const sandbox of clients.splice(0)) sandbox.dispose();
  // Closing one end closes both, so the client's end stops listening too.
  for (const port of opened.splice(0)) port.close();
  document.body.replaceChildren();
  document.head.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** A client for `SRC`, disposed after the test. */
function client(options: Partial<Parameters<typeof createFrameClient>[0]> = {}): FrameClient {
  const made = createFrameClient({ src: SRC, build: BUILD, ...options });
  clients.push(made);
  return made;
}

function request(changes: Partial<FrameDrawRequest> = {}): FrameDrawRequest {
  return {
    chart: CHART,
    layout: 'dagre',
    width: 640,
    palette: PALETTE,
    isCurrent: () => true,
    ...changes,
  };
}

/** A fake clock for the limits; ports, and `flush`, keep the real event loop. */
function fakeTimers() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
}

/** Runs everything already queued. */
function flush() {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

/** Whether `promise` has settled once everything queued has run. */
async function settled(promise: Promise<unknown>): Promise<boolean> {
  let done = false;
  void promise.then(() => {
    done = true;
  });
  await flush();
  return done;
}

/** The frames the client put in the page. */
function frames(): HTMLIFrameElement[] {
  return [...document.querySelectorAll<HTMLIFrameElement>('iframe[sandbox]')];
}

/** The one frame in the page, once the draw asked for has made it. */
async function theFrame(): Promise<HTMLIFrameElement> {
  await flush();
  const all = frames();
  expect(all).toHaveLength(1);
  return all[0]!;
}

const READY = { type: 'ship-mermaid/ready', protocol: PROTOCOL, build: BUILD };

/** Dispatches a message on the page's window, from `iframe`'s window unless `init` says otherwise. */
function sayOnWindow(iframe: HTMLIFrameElement, init: MessageEventInit) {
  window.dispatchEvent(new MessageEvent('message', { source: iframe.contentWindow, ...init }));
}

/**
 * Plays the frame's document in `iframe`: says it is ready on the page's window with one end of a
 * real `MessageChannel`, and keeps every request that comes on the other end.
 */
function playFrame(
  iframe: HTMLIFrameElement,
  { build = BUILD, source = iframe.contentWindow as MessageEventSource | null } = {},
) {
  const { port1, port2 } = new MessageChannel();
  opened.push(port1);
  const requests: DrawMessage[] = [];
  const waiting: (() => void)[] = [];
  port1.addEventListener('message', (event) => {
    requests.push(event.data as DrawMessage);
    for (const wake of waiting.splice(0)) wake();
  });
  port1.start();
  sayOnWindow(iframe, { data: { ...READY, build }, source, ports: [port2] });
  return {
    requests,
    /** The `count`th request, once it has come. */
    async request(count: number): Promise<DrawMessage> {
      while (requests.length < count) await new Promise<void>((wake) => waiting.push(wake));
      return requests[count - 1]!;
    },
    answer(id: number, outcome: ResultMessage['outcome']) {
      port1.postMessage({ type: 'ship-mermaid/result', protocol: PROTOCOL, id, outcome });
    },
    send(data: unknown) {
      port1.postMessage(data);
    },
  };
}

describe('The frame client, making its frame', () => {
  it('makes nothing until the first draw, then one hidden, sandboxed frame in body', async () => {
    const sandbox = client();
    await flush();
    expect(frames()).toHaveLength(0);

    void sandbox.draw(request());
    const iframe = await theFrame();
    expect(iframe.parentElement).toBe(document.body);
    expect(iframe).toHaveAttribute('sandbox', 'allow-scripts');
    expect(iframe).toHaveAttribute('title', '');
    expect(iframe).toHaveAttribute('aria-hidden', 'true');
    expect(iframe).toHaveAttribute('tabindex', '-1');
    expect(iframe.style.position).toBe('fixed');
    expect(iframe.style.left).toBe('-10000px');
    expect(iframe.style.top).toBe('0px');
    expect(iframe.style.height).toBe('1px');
    expect(iframe.style.borderWidth).toBe('0px');
    expect(iframe.style.visibility).toBe('hidden');
    expect(iframe.style.pointerEvents).toBe('none');
  });

  it('is as wide as the page, so a chart laid out to its width is not drawn 0 wide', async () => {
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      value: 1280,
    });
    try {
      void client().draw(request());
      const iframe = await theFrame();
      expect(iframe.style.width).toBe('1280px');
    } finally {
      delete (document.documentElement as { clientWidth?: number }).clientWidth;
    }
  });

  it('asks for src with v=<build id> added to the query it has', async () => {
    void client({ src: `${SRC}?cache=2` }).draw(request());
    const iframe = await theFrame();
    const url = new URL(iframe.src);
    expect(`${url.origin}${url.pathname}`).toBe(new URL(SRC, document.baseURI).href);
    expect([...url.searchParams]).toEqual([
      ['cache', '2'],
      ['v', BUILD],
    ]);
  });

  it("resolves src against the document's base URI", async () => {
    const base = document.createElement('base');
    base.href = 'https://static.example/app/';
    document.head.append(base);
    void client({ src: 'mermaid-frame/frame.html' }).draw(request());
    const iframe = await theFrame();
    expect(iframe.src).toBe('https://static.example/app/mermaid-frame/frame.html?v=test-build');
  });

  it('fails with setup, makes no frame, and logs src and the error once, when src is not an address', async () => {
    const sandbox = client({ src: 'http://[' });
    expect(await sandbox.draw(request())).toEqual({ kind: 'failed', reason: 'setup' });
    expect(frames()).toHaveLength(0);
    expect(errors).toHaveBeenCalledTimes(1);
    const [message] = errors.mock.calls[0] ?? [];
    expect(message).toMatch(/^\[MermaidSandbox\] /);
    expect(message).toContain('http://[');
    expect(message).toContain('Invalid URL');

    expect(await sandbox.draw(request({ chart: OTHER }))).toEqual({
      kind: 'failed',
      reason: 'setup',
    });
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it('fails with setup and logs the error once, for a document with no window', async () => {
    const sandbox = client({ document: document.implementation.createHTMLDocument('') });
    expect(await sandbox.draw(request())).toEqual({ kind: 'failed', reason: 'setup' });
    expect(await sandbox.draw(request())).toEqual({ kind: 'failed', reason: 'setup' });
    expect(errors).toHaveBeenCalledTimes(1);
    const [message] = errors.mock.calls[0] ?? [];
    expect(message).toContain(SRC);
    expect(message).toContain('The document has no window to listen on.');
  });
});

describe('The frame client, waiting for its frame', () => {
  it("ignores a ready from any window but its frame's", async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const iframe = await theFrame();
    const other = document.createElement('iframe');
    document.body.append(other);

    const strays = [window, other.contentWindow, null].map((source) =>
      playFrame(iframe, { source }),
    );
    expect(await settled(drawing)).toBe(false);

    const frame = playFrame(iframe);
    const sent = await frame.request(1);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);
    expect(strays.map((stray) => stray.requests)).toEqual([[], [], []]);
  });

  it('ignores anything its frame says before ready that is not a ready with one port', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const iframe = await theFrame();
    const two = new MessageChannel();
    const one = new MessageChannel();
    opened.push(two.port1, one.port1);

    sayOnWindow(iframe, { data: READY });
    sayOnWindow(iframe, { data: READY, ports: [two.port2, one.port2] });
    sayOnWindow(iframe, { data: { ...READY, protocol: 2 }, ports: [one.port2] });
    sayOnWindow(iframe, { data: 'ready', ports: [one.port2] });
    expect(await settled(drawing)).toBe(false);
    expect(frames()).toEqual([iframe]);

    const frame = playFrame(iframe);
    const sent = await frame.request(1);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);
  });

  it('fails every waiting draw with setup on a ready from another build, removes the frame and logs once', async () => {
    const sandbox = client();
    const draws = [CHART, OTHER, CHART].map((chart) => sandbox.draw(request({ chart })));
    const iframe = await theFrame();

    const frame = playFrame(iframe, { build: 'other-build' });
    expect(await Promise.all(draws)).toEqual([MISMATCH, MISMATCH, MISMATCH]);
    expect(frames()).toHaveLength(0);
    expect(errors).toHaveBeenCalledTimes(1);
    const [message] = errors.mock.calls[0] ?? [];
    expect(message).toContain(SRC);
    expect(message).toContain('other-build');
    expect(message).toContain(BUILD);
    expect(frame.requests).toEqual([]);
  });

  it('after a build mismatch, fails every later draw at once, with no new frame and no new log', async () => {
    const sandbox = client();
    const first = sandbox.draw(request());
    playFrame(await theFrame(), { build: 'other-build' });
    expect(await first).toEqual(MISMATCH);

    expect(await sandbox.draw(request())).toEqual(MISMATCH);
    sandbox.dispose();
    expect(await sandbox.draw(request({ chart: OTHER }))).toEqual(MISMATCH);
    await flush();
    expect(frames()).toHaveLength(0);
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it('fails three draws with load at the same moment, 60 seconds after the frame was made, and logs src once', async () => {
    fakeTimers();
    const sandbox = client();
    const outcomes: FrameDrawOutcome[] = [];
    for (const chart of [CHART, OTHER, CHART]) {
      void sandbox.draw(request({ chart })).then((outcome) => outcomes.push(outcome));
    }
    await flush();
    expect(frames()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(FRAME_LOAD_TIMEOUT_MS - 1);
    await flush();
    expect(outcomes).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(outcomes).toEqual([LOAD_FAILED, LOAD_FAILED, LOAD_FAILED]);
    expect(errors).toHaveBeenCalledTimes(1);
    expect(errors.mock.calls[0]?.[0]).toContain(SRC);
    expect(FRAME_LOAD_TIMEOUT_MS).toBe(60_000);
  });

  it('after the load limit, fails a draw at once and keeps the frame; a later ready serves the next draw and tells subscribers', async () => {
    fakeTimers();
    const sandbox = client();
    const listener = vi.fn();
    sandbox.onReady(listener);
    const first = sandbox.draw(request());
    const iframe = await theFrame();
    await vi.advanceTimersByTimeAsync(FRAME_LOAD_TIMEOUT_MS);
    expect(await first).toEqual(LOAD_FAILED);

    expect(await sandbox.draw(request())).toEqual(LOAD_FAILED);
    expect(frames()).toEqual([iframe]);
    expect(errors).toHaveBeenCalledTimes(1);
    expect(listener).not.toHaveBeenCalled();

    const frame = playFrame(iframe);
    expect(listener).toHaveBeenCalledTimes(1);
    const next = sandbox.draw(request({ chart: OTHER }));
    const sent = await frame.request(1);
    expect(sent.chart).toBe(OTHER);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await next).toEqual(DRAWN);
    expect(frames()).toEqual([iframe]);
  });

  it('tells no subscriber of a ready that comes in time, nor one that stopped listening', async () => {
    fakeTimers();
    const sandbox = client();
    const onTime = vi.fn();
    sandbox.onReady(onTime);
    const drawing = sandbox.draw(request());
    const frame = playFrame(await theFrame());
    const sent = await frame.request(1);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);
    expect(onTime).not.toHaveBeenCalled();

    // A new frame, late this time, and a subscriber that left before it said it was ready.
    sandbox.dispose();
    const left = vi.fn();
    const stop = sandbox.onReady(left);
    const late = sandbox.draw(request());
    const iframe = await theFrame();
    await vi.advanceTimersByTimeAsync(FRAME_LOAD_TIMEOUT_MS);
    expect(await late).toEqual(LOAD_FAILED);
    stop();
    playFrame(iframe);
    expect(onTime).toHaveBeenCalledTimes(1);
    expect(left).not.toHaveBeenCalled();
  });

  it('skips a draw that is no longer current when its frame is ready, and sends the next', async () => {
    let current = true;
    const sandbox = client();
    const unmounted = sandbox.draw(request({ isCurrent: () => current }));
    const next = sandbox.draw(request({ chart: OTHER }));
    const iframe = await theFrame();
    current = false;

    const frame = playFrame(iframe);
    expect(await unmounted).toEqual(SKIPPED);
    const sent = await frame.request(1);
    expect(sent.chart).toBe(OTHER);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await next).toEqual(DRAWN);
    expect(frame.requests).toHaveLength(1);
  });

  it('skips a draw that is not current, and makes no frame for it', async () => {
    expect(await client().draw(request({ isCurrent: () => false }))).toEqual(SKIPPED);
    await flush();
    expect(frames()).toHaveLength(0);
  });
});

describe('The frame client, drawing', () => {
  it('sends each draw on the port only, and returns the SVG the frame answered with', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request({ layout: 'elk', width: 512 }));
    const iframe = await theFrame();
    const toWindow = vi.spyOn(iframe.contentWindow!, 'postMessage');
    const frame = playFrame(iframe);

    const sent = await frame.request(1);
    expect(sent).toEqual({
      type: 'ship-mermaid/draw',
      protocol: 1,
      id: sent.id,
      chart: CHART,
      layout: 'elk',
      width: 512,
      palette: PALETTE,
    });
    expect(Number.isSafeInteger(sent.id) && sent.id >= 0).toBe(true);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);
    expect(toWindow).not.toHaveBeenCalled();
  });

  it("passes on the frame's failure and its detail", async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const frame = playFrame(await theFrame());
    const sent = await frame.request(1);
    frame.answer(sent.id, { kind: 'failed', reason: 'parse', detail: 'Parse error on line 2' });
    expect(await drawing).toEqual({
      kind: 'failed',
      reason: 'parse',
      detail: 'Parse error on line 2',
    });
  });

  it('draws many diagrams in one frame, one at a time, each with a new id, in the order asked', async () => {
    const sandbox = client();
    const charts = Array.from({ length: 12 }, (_, n) => `flowchart TD; A${n}-->B${n}`);
    const draws = charts.map((chart) => sandbox.draw(request({ chart })));
    const frame = playFrame(await theFrame());

    for (let n = 1; n <= charts.length; n += 1) {
      const sent = await frame.request(n);
      await flush();
      // The next draw is sent only once this one is answered.
      expect(frame.requests).toHaveLength(n);
      frame.answer(sent.id, { kind: 'drawn', svg: `<svg id="d${n}"/>` });
    }
    expect(await Promise.all(draws)).toEqual(
      charts.map((_, n) => ({ kind: 'drawn', svg: `<svg id="d${n + 1}"/>` })),
    );
    expect(frame.requests.map((sent) => sent.chart)).toEqual(charts);
    expect(new Set(frame.requests.map((sent) => sent.id)).size).toBe(charts.length);
    expect(frames()).toHaveLength(1);
  });

  it('takes an SVG as long as the cap', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const frame = playFrame(await theFrame());
    const sent = await frame.request(1);
    const svg = 'x'.repeat(MAX_SVG_LENGTH);
    frame.answer(sent.id, { kind: 'drawn', svg });
    expect(await drawing).toEqual({ kind: 'drawn', svg });
    expect(MAX_SVG_LENGTH).toBe(5_000_000);
  });

  it('takes a detail as long as the cap', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const frame = playFrame(await theFrame());
    const sent = await frame.request(1);
    const detail = 'x'.repeat(MAX_DETAIL_LENGTH);
    frame.answer(sent.id, { kind: 'failed', reason: 'parse', detail });
    expect(await drawing).toEqual({ kind: 'failed', reason: 'parse', detail });
    expect(MAX_DETAIL_LENGTH).toBe(200);
  });

  it.each<[string, (id: number) => unknown]>([
    [
      'an SVG over the cap',
      (id) => ({
        type: 'ship-mermaid/result',
        protocol: PROTOCOL,
        id,
        outcome: { kind: 'drawn', svg: 'x'.repeat(MAX_SVG_LENGTH + 1) },
      }),
    ],
    [
      'a detail over the cap',
      (id) => ({
        type: 'ship-mermaid/result',
        protocol: PROTOCOL,
        id,
        outcome: { kind: 'failed', reason: 'parse', detail: 'x'.repeat(MAX_DETAIL_LENGTH + 1) },
      }),
    ],
    [
      'a reason it may not give',
      (id) => ({
        type: 'ship-mermaid/result',
        protocol: PROTOCOL,
        id,
        outcome: { kind: 'failed', reason: 'setup' },
      }),
    ],
    [
      'another protocol',
      (id) => ({
        type: 'ship-mermaid/result',
        protocol: 2,
        id,
        outcome: { kind: 'drawn', svg: SVG },
      }),
    ],
    ['text', () => SVG],
  ])(
    'fails the draw with draw on an answer with %s, and keeps the frame',
    async (_name, answer) => {
      const sandbox = client();
      const drawing = sandbox.draw(request());
      const iframe = await theFrame();
      const frame = playFrame(iframe);
      const sent = await frame.request(1);
      frame.send(answer(sent.id));
      expect(await drawing).toEqual(DRAW_FAILED);
      expect(frames()).toEqual([iframe]);

      const next = sandbox.draw(request());
      const again = await frame.request(2);
      frame.answer(again.id, { kind: 'drawn', svg: SVG });
      expect(await next).toEqual(DRAWN);
    },
  );

  it('waits on through an answer with another id', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const frame = playFrame(await theFrame());
    const sent = await frame.request(1);
    frame.answer(sent.id + 1, { kind: 'drawn', svg: '<svg id="not-this-one"/>' });
    expect(await settled(drawing)).toBe(false);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);
  });

  it.each<[string, Partial<FrameDrawRequest>]>([
    ['an area with no width', { width: 0 }],
    ['text over the limit', { chart: 'x'.repeat(MAX_TEXT_SIZE + 1) }],
  ])('fails a draw of %s at once, without making a frame', async (_name, changes) => {
    expect(await client().draw(request(changes))).toEqual(DRAW_FAILED);
    await flush();
    expect(frames()).toHaveLength(0);
  });
});

describe('The frame client, discarding its frame', () => {
  it('fails a draw past its limit with draw, discards the frame, and makes a new one for the next draw', async () => {
    fakeTimers();
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const first = await theFrame();
    const stuck = playFrame(first);
    await stuck.request(1);

    await vi.advanceTimersByTimeAsync(DRAW_TIMEOUT_MS - 1);
    expect(await settled(drawing)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await drawing).toEqual(DRAW_FAILED);
    expect(frames()).toHaveLength(0);

    const next = sandbox.draw(request({ chart: OTHER }));
    const second = await theFrame();
    expect(second).not.toBe(first);
    const frame = playFrame(second);
    const sent = await frame.request(1);
    // The stuck frame's answer, late, reaches nothing: its port is closed.
    stuck.answer(sent.id, { kind: 'drawn', svg: '<svg id="late"/>' });
    await flush();
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await next).toEqual(DRAWN);
  });

  it('starts the limit when the draw is sent: waiting for the frame, or behind another draw, does not count', async () => {
    fakeTimers();
    const sandbox = client();
    const first = sandbox.draw(request());
    const second = sandbox.draw(request({ chart: OTHER }));
    const iframe = await theFrame();
    await vi.advanceTimersByTimeAsync(FRAME_LOAD_TIMEOUT_MS - 1_000);

    const frame = playFrame(iframe);
    const sentFirst = await frame.request(1);
    await vi.advanceTimersByTimeAsync(DRAW_TIMEOUT_MS - 1);
    frame.answer(sentFirst.id, { kind: 'drawn', svg: SVG });
    expect(await first).toEqual(DRAWN);

    const sentSecond = await frame.request(2);
    await vi.advanceTimersByTimeAsync(DRAW_TIMEOUT_MS - 1);
    frame.answer(sentSecond.id, { kind: 'drawn', svg: SVG });
    expect(await second).toEqual(DRAWN);
    expect(frames()).toEqual([iframe]);
  });

  it('discards the frame on a window message from it after ready, and makes a new one for the next draw', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const first = await theFrame();
    const frame = playFrame(first);
    const sent = await frame.request(1);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });
    expect(await drawing).toEqual(DRAWN);

    sayOnWindow(first, { data: { ...READY } });
    expect(frames()).toHaveLength(0);

    const next = sandbox.draw(request());
    const second = await theFrame();
    expect(second).not.toBe(first);
    const replacement = playFrame(second);
    const again = await replacement.request(1);
    replacement.answer(again.id, { kind: 'drawn', svg: SVG });
    expect(await next).toEqual(DRAWN);
  });

  it('fails the draw on the port with draw on a window message from the frame', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const iframe = await theFrame();
    const frame = playFrame(iframe);
    await frame.request(1);

    sayOnWindow(iframe, { data: 'navigated' });
    expect(await drawing).toEqual(DRAW_FAILED);
    expect(frames()).toHaveLength(0);
  });

  it('on dispose, removes the frame and closes its port, fails the draw on it with draw, and makes a new frame for the next draw', async () => {
    const sandbox = client();
    const drawing = sandbox.draw(request());
    const first = await theFrame();
    const frame = playFrame(first);
    const sent = await frame.request(1);

    sandbox.dispose();
    expect(await drawing).toEqual(DRAW_FAILED);
    expect(frames()).toHaveLength(0);
    frame.answer(sent.id, { kind: 'drawn', svg: SVG });

    const next = sandbox.draw(request());
    const second = await theFrame();
    expect(second).not.toBe(first);
    const replacement = playFrame(second);
    const again = await replacement.request(1);
    replacement.answer(again.id, { kind: 'drawn', svg: SVG });
    expect(await next).toEqual(DRAWN);
  });

  it('on dispose, ends a draw waiting for the frame: skipped if no longer current, load if it is', async () => {
    let current = true;
    const sandbox = client();
    const gone = sandbox.draw(request({ isCurrent: () => current }));
    await theFrame();
    current = false;
    sandbox.dispose();
    expect(await gone).toEqual(SKIPPED);
    expect(frames()).toHaveLength(0);

    const waiting = sandbox.draw(request());
    await theFrame();
    sandbox.dispose();
    expect(await waiting).toEqual(LOAD_FAILED);
    expect(frames()).toHaveLength(0);
    expect(errors).not.toHaveBeenCalled();
  });
});
