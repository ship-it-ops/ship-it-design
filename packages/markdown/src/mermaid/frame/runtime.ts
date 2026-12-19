// What runs inside the sandboxed frame: it draws the page's requests with Mermaid and answers with
// the SVG text. Mermaid makes requests from a diagram's text while it draws, before the drawing can
// be cleaned; drawn here, apart from the page and with no origin of its own, those requests are
// the browser's to block.
import { buildConfig, clearAccessibleText, type MermaidLike } from '../config';

import {
  MAX_DETAIL_LENGTH,
  PROTOCOL,
  isDrawRequest,
  type DrawMessage,
  type ReadyMessage,
  type ResultMessage,
} from './protocol';

type Outcome = ResultMessage['outcome'];

/** The first line of a parser's message, without its trailing colon or caret drawing. */
function firstLine(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return (message.split('\n')[0] ?? '').trim().replace(/:$/, '').slice(0, MAX_DETAIL_LENGTH);
}

/** Lays the frame's page out at the width of the diagram's area, so labels wrap as they would there. */
function sizeTo(document: Document, width: number): void {
  document.documentElement.style.width = `${width}px`;
  if (!document.body) return;
  document.body.style.width = `${width}px`;
  document.body.style.margin = '0';
}

/** One draw. Never rejects: anything that throws is a failed draw. */
async function draw(
  mermaid: MermaidLike,
  document: Document,
  request: DrawMessage,
): Promise<Outcome> {
  // The frame bundles Mermaid without ELK, so it cannot lay a diagram out with it.
  if (request.layout === 'elk') {
    return { kind: 'failed', reason: 'draw', detail: 'elk-unavailable' };
  }

  const id = `ship-mermaid-${request.id}`;
  try {
    sizeTo(document, request.width);

    const parsed = await mermaid.parse(request.chart, { suppressErrors: true });
    if (parsed === false) {
      let detail = '';
      try {
        await mermaid.parse(request.chart);
      } catch (error) {
        detail = firstLine(error);
      }
      return { kind: 'failed', reason: 'parse', detail };
    }

    await clearAccessibleText(mermaid, request.chart);

    // Set up immediately before the draw, with no `await` between `initialize` and `render`: the
    // settings are Mermaid's own global ones, and nothing may change them in between.
    mermaid.initialize(
      buildConfig(request.palette, request.layout, mermaid.mermaidAPI.defaultConfig),
    );
    const { svg } = await mermaid.render(id, request.chart);
    return { kind: 'drawn', svg };
  } catch {
    // A draw that fails can leave Mermaid's temporary element, the drawing it was making, at the
    // end of `body`.
    document.getElementById(`d${id}`)?.remove();
    return { kind: 'failed', reason: 'draw' };
  }
}

/**
 * Starts the frame: hands its parent a port, then draws each request that comes on it, one at a
 * time, and answers on the same port. Messages on the window are never read, so only the page that
 * framed it, which holds the port, can ask for a draw. Does nothing in a frame that has an origin:
 * served from the app's own origin and framed without `sandbox`, a draw could reach the app.
 */
export function startFrameRuntime(options: {
  mermaid: MermaidLike;
  window: Window;
  build: string;
}): void {
  const { mermaid, window: frame, build } = options;
  if (frame.origin !== 'null') return;

  try {
    mermaid.startOnLoad = false;
  } catch {
    // A read-only property throws here in strict mode. `initialize` still sets `startOnLoad: false`
    // before every draw.
  }

  const { port1: port, port2 } = new MessageChannel();
  // Mermaid's settings are global, so the draws run one after another, each answered in turn.
  let queue = Promise.resolve();
  port.addEventListener('message', (event: MessageEvent<unknown>) => {
    const request = event.data;
    if (!isDrawRequest(request)) return;
    queue = queue
      .then(() => draw(mermaid, frame.document, request))
      .then((outcome) => {
        const result: ResultMessage = {
          type: 'ship-mermaid/result',
          protocol: PROTOCOL,
          id: request.id,
          outcome,
        };
        port.postMessage(result);
      })
      .catch(() => undefined);
  });
  port.start();

  const ready: ReadyMessage = { type: 'ship-mermaid/ready', protocol: PROTOCOL, build };
  // The same files serve any app, so the frame cannot name its parent's origin. The message holds
  // nothing secret, and the port it carries goes to the parent window alone.
  frame.parent.postMessage(ready, '*', [port2]);
}
