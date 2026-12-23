// The page's side of the sandboxed frame. It makes one hidden frame, waits for the frame to say it
// is ready, then sends it the page's draws one at a time on the port the frame handed over, and
// reads each answer as untrusted. A frame that stops answering, or whose document changed under
// it, is discarded, and the next draw makes a new one.
import { DRAW_TIMEOUT_MS } from '../render';
import type { Palette } from '../tokens';

import {
  PROTOCOL,
  isDrawRequest,
  isReadyMessage,
  readResultMessage,
  type DrawMessage,
} from './protocol';

/**
 * How long a new frame may take to say it is ready before the diagrams waiting for it count as
 * "could not be loaded". The frame loads Mermaid whole, so it is longer than the page's own limit.
 */
export const FRAME_LOAD_TIMEOUT_MS = 60_000;

export interface FrameDrawRequest {
  chart: string;
  layout: 'dagre' | 'elk';
  /** The width of the page's body, in CSS pixels: the frame lays the drawing out in it. */
  width: number;
  palette: Palette;
  /** False once the diagram was unmounted or its inputs changed. */
  isCurrent: () => boolean;
}

/**
 * How a draw ended. `'setup'` is a frame that cannot be used: one from another build (detail
 * `'build-mismatch'`) or none that could be made. `'load'` is a frame that did not say it was
 * ready in time. `'parse'` and `'draw'` are the frame's own answers; `'draw'` is also an answer
 * the page refused and a frame that stopped answering.
 */
export type FrameDrawOutcome =
  | { kind: 'drawn'; svg: string }
  | { kind: 'failed'; reason: 'setup' | 'load' | 'parse' | 'draw'; detail?: string }
  | { kind: 'skipped' };

export interface FrameClient {
  /** Draws one diagram in the frame, after every draw asked for before it. Never rejects. */
  draw(request: FrameDrawRequest): Promise<FrameDrawOutcome>;
  /**
   * Calls `listener` whenever a frame says it is ready after its load limit has passed, so the
   * diagrams that failed with `'load'` can draw again. Returns the function that stops it.
   */
  onReady(listener: () => void): () => void;
  /** Removes the frame, closes its port and stops listening. The next draw makes a new frame. */
  dispose(): void;
}

/** Why a draw waiting for a frame got no port: its limit passed, its build differs, or it is gone. */
type NotReady = 'load' | 'mismatch' | 'discarded';

interface Frame {
  /** The port, once the frame said it is ready with this page's build. */
  port: MessagePort | null;
  /** What a draw waits for. A `ready` that comes after the limit replaces it. */
  ready: Promise<MessagePort | NotReady>;
  /** Settles the first `ready`; does nothing once it has settled. */
  settle: (value: MessagePort | NotReady) => void;
  /** True once the limit for `ready` passed without one. */
  late: boolean;
  /** The draw on the port, and how to end it. */
  drawing: { id: number; end: (outcome: FrameDrawOutcome) => void } | null;
  /** Removes the frame from the page, closes its port and removes its listeners and timer. */
  close: () => void;
}

/** The window the frame's messages come to. */
function windowOf(document: Document): Window {
  const view = document.defaultView;
  if (!view) throw new Error('The document has no window to listen on.');
  return view;
}

/**
 * The page's link to one hidden frame at `src`. The frame is made on the first draw, and again on
 * the first draw after it was discarded, unless it once announced another build than `build`.
 */
export function createFrameClient(options: {
  src: string;
  build: string;
  document?: Document;
  loadTimeoutMs?: number;
  drawTimeoutMs?: number;
}): FrameClient {
  const {
    src,
    build,
    loadTimeoutMs = FRAME_LOAD_TIMEOUT_MS,
    drawTimeoutMs = DRAW_TIMEOUT_MS,
  } = options;
  const listeners = new Set<() => void>();
  let frame: Frame | null = null;
  // A copy of the frame from another build stays wrong until the app serves the right one, so the
  // client stops making frames, and logging, after the first.
  let mismatched = false;
  // A frame that cannot be made fails the same way on every draw, so it is logged once.
  let setupLogged = false;
  let lastId = 0;
  // The frame draws one request at a time, and a draw's limit must not count the time it spent
  // waiting behind another, so a draw is sent only once the one before it has ended.
  let tail: Promise<unknown> = Promise.resolve();

  const mismatch = (): FrameDrawOutcome => ({
    kind: 'failed',
    reason: 'setup',
    detail: 'build-mismatch',
  });

  /** Takes `made` out of use. The draw on its port fails as "could not be drawn". */
  function discard(made: Frame): void {
    if (frame !== made) return;
    frame = null;
    made.close();
    made.settle('discarded');
    made.drawing?.end({ kind: 'failed', reason: 'draw' });
  }

  /** The frame, made now if there is none. Its one wait for `ready` starts as it is made. */
  function open(): Frame {
    if (frame) return frame;
    const document = options.document ?? globalThis.document;
    const view = windowOf(document);

    const url = new URL(src, document.baseURI);
    // A cached copy of another build would be refused, so each build has its own address.
    url.searchParams.set('v', build);

    const iframe = document.createElement('iframe');
    // Scripts only: without `allow-same-origin` the frame has no origin, so it cannot reach the
    // page, its storage or its cookies, and the browser blocks what Mermaid asks for while it draws.
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('title', '');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    // Out of view but as wide as the page: a frame 0 wide draws gantt charts 0 wide.
    iframe.style.cssText = [
      'position: fixed',
      'left: -10000px',
      'top: 0',
      `width: ${document.documentElement.clientWidth}px`,
      'height: 1px',
      'border: 0',
      'visibility: hidden',
      'pointer-events: none',
    ].join('; ');
    iframe.src = url.href;

    let settle: (value: MessagePort | NotReady) => void = () => undefined;
    const ready = new Promise<MessagePort | NotReady>((resolve) => {
      settle = resolve;
    });
    const made: Frame = { port: null, ready, settle, late: false, drawing: null, close };

    document.body.append(iframe);
    // One limit for every draw waiting: a frame that never loads fails them all at the same moment,
    // not each in turn. The frame is kept and still listened to, so a late `ready` serves the
    // draws that come after it.
    const deadline = setTimeout(() => {
      made.late = true;
      console.error(
        `[MermaidSandbox] The Mermaid frame at ${src} did not say it was ready within ${loadTimeoutMs} ms. Check that the app serves frame.html and frame.js there (ship-it-mermaid-frame copies them).`,
      );
      made.settle('load');
    }, loadTimeoutMs);

    function close() {
      clearTimeout(deadline);
      view.removeEventListener('message', onWindowMessage);
      made.port?.removeEventListener('message', onPortMessage);
      made.port?.close();
      iframe.remove();
    }

    function onPortMessage(event: MessageEvent<unknown>) {
      const { drawing } = made;
      if (!drawing) return;
      const result = readResultMessage(event.data);
      // An answer over the size limits is refused as a malformed one is, so its id is not read;
      // with one draw on the port at a time, it can only be this draw's.
      if (!result) drawing.end({ kind: 'failed', reason: 'draw' });
      else if (result.id === drawing.id) drawing.end(result.outcome);
    }

    function onWindowMessage(event: MessageEvent<unknown>) {
      const source = iframe.contentWindow;
      if (!source || event.source !== source) return;
      // The frame says nothing on the window after `ready`: a message now comes from another
      // document, loaded in the frame in place of its own.
      if (made.port) {
        discard(made);
        return;
      }
      const [port] = event.ports;
      if (!isReadyMessage(event.data) || event.ports.length !== 1 || !port) return;
      if (event.data.build !== build) {
        mismatched = true;
        console.error(
          `[MermaidSandbox] The Mermaid frame at ${src} is from build ${event.data.build}, and this page expects build ${build}. Copy the frame's files again with ship-it-mermaid-frame from the @ship-it-ui/markdown the page is built with. No diagram under this MermaidSandbox is drawn until then.`,
        );
        port.close();
        made.settle('mismatch');
        discard(made);
        return;
      }
      clearTimeout(deadline);
      made.port = port;
      port.addEventListener('message', onPortMessage);
      port.start();
      made.ready = Promise.resolve(port);
      made.settle(port);
      if (made.late) for (const listener of [...listeners]) listener();
    }

    view.addEventListener('message', onWindowMessage);
    frame = made;
    return made;
  }

  /** One draw: waits for the frame, sends the request on its port and waits for the answer. */
  async function drawOne(request: FrameDrawRequest): Promise<FrameDrawOutcome> {
    if (mismatched) return mismatch();
    if (!request.isCurrent()) return { kind: 'skipped' };

    const message: DrawMessage = {
      type: 'ship-mermaid/draw',
      protocol: PROTOCOL,
      id: 0,
      chart: request.chart,
      layout: request.layout,
      width: request.width,
      palette: { colors: request.palette.colors, fontFamily: request.palette.fontFamily },
    };
    // The frame does not answer a request it may not act on, such as text over Mermaid's limit or
    // an area with no width: sent, it would wait out its limit and cost the frame.
    if (!isDrawRequest(message)) return { kind: 'failed', reason: 'draw' };

    const made = open();
    let ready = await made.ready;
    if (frame !== made && typeof ready !== 'string') ready = 'discarded';
    if (ready === 'mismatch') return mismatch();
    if (ready === 'load') return { kind: 'failed', reason: 'load' };
    // The frame was taken away before it was ready, by `dispose`.
    if (ready === 'discarded') {
      return request.isCurrent() ? { kind: 'failed', reason: 'load' } : { kind: 'skipped' };
    }
    if (!request.isCurrent()) return { kind: 'skipped' };

    const port = ready;
    const id = ++lastId;
    return new Promise((resolve) => {
      port.postMessage({ ...message, id } satisfies DrawMessage);
      // The limit starts once the request is on the port. A frame that does not answer in time is
      // stuck, or busy with a draw that will never end, so it is discarded. Its answer cannot
      // come before this turn ends, so nothing is missed by listening for it after posting.
      const limit = setTimeout(() => discard(made), drawTimeoutMs);
      made.drawing = {
        id,
        end: (outcome) => {
          clearTimeout(limit);
          made.drawing = null;
          resolve(outcome);
        },
      };
    });
  }

  return {
    draw(request) {
      if (mismatched) return Promise.resolve(mismatch());
      // Making the frame is the only step that can throw: a `src` that is not a URL, or a
      // document with no window.
      const run = tail
        .then(() => drawOne(request))
        .catch((error: unknown): FrameDrawOutcome => {
          if (!setupLogged) {
            setupLogged = true;
            console.error(
              `[MermaidSandbox] The Mermaid frame at ${src} could not be made: ${String(error)}. Check the src given to MermaidSandbox.`,
            );
          }
          return { kind: 'failed', reason: 'setup' };
        });
      tail = run;
      return run;
    },
    onReady(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      if (frame) discard(frame);
    },
  };
}
