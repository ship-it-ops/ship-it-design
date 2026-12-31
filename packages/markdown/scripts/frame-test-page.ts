// The page frame.browser.test.ts opens in Chrome, bundled there with esbuild. It draws through the
// package's own frame client, `drawInFrame` and `writeSvg`, into a host's shadow root inside an area
// laid out as MermaidDiagram lays out its own, and gives the test what it calls on `window`.
import { FRAME_BUILD } from '../src/mermaid/frame/build-id';
import { createFrameClient, type FrameClient } from '../src/mermaid/frame/client';
import { PROTOCOL, type DrawMessage } from '../src/mermaid/frame/protocol';
import { SYSTEM_FONT, drawInFrame, writeSvg, type DrawOutcome } from '../src/mermaid/render';
import { FALLBACK, readPalette } from '../src/mermaid/tokens';

/** The frame the app serves; the test serves a copy without its policy at another address. */
export const FRAME_SRC = '/mermaid-frame/frame.html';

/** What a draw left in the page. */
export interface Drawn {
  outcome: DrawOutcome | { kind: 'drawn' } | { kind: 'failed'; reason: string; detail?: string };
  /** The host's shadow root, as markup. */
  markup: string;
  /** The width in the drawing's `viewBox`, or null without one. */
  viewBoxWidth: number | null;
  bodyWidth: number;
  /** The area's widths: wider content than box means it scrolls. */
  scrollWidth: number;
  clientWidth: number;
}

/** What the probe the test adds to frame.js could read: true where reading did not throw. */
export interface ProbeAnswer {
  type: 'probe';
  parentDocument: boolean;
  cookie: boolean;
  storage: boolean;
}

export interface DrawOptions {
  /** The frame to draw in; the app's frame by default. */
  src?: string;
  layout?: 'dagre' | 'elk';
  /** How long the frame may take to say it is ready; the client's own limit by default. */
  loadTimeoutMs?: number;
}

declare global {
  interface Window {
    /** Draws through `drawInFrame`, as MermaidDiagram does. */
    draw(chart: string, options?: DrawOptions): Promise<Drawn>;
    /** Draws through the client and writes the frame's SVG uncleaned: a control. */
    drawRaw(chart: string): Promise<Drawn>;
    /** Writes `svg` as the frame's answer, through `drawInFrame` and the page's cleaning. */
    writeAnswer(svg: string): Promise<Drawn>;
    /** Writes `svg` uncleaned: a control. */
    writeRawAnswer(svg: string): Drawn;
    /** Asks the client's frame what it can read. */
    probe(): Promise<ProbeAnswer>;
    /** Sends one draw request, written by hand, to a frame of its own, and resolves with the answer. */
    askFrame(request: Pick<DrawMessage, 'id' | 'chart' | 'layout' | 'width'>): Promise<unknown>;
  }
}

/** An area as MermaidDiagram draws one: 600 pixels wide, scrolling sideways, painting nothing outside itself. */
function makeArea(): { area: HTMLDivElement; host: HTMLDivElement } {
  const area = document.createElement('div');
  area.style.cssText = 'width: 600px; overflow-x: auto; contain: paint';
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  area.append(host);
  document.body.append(area);
  return { area, host };
}

const cleaned = makeArea();
const raw = makeArea();

/**
 * One client per frame address, kept for the life of the page, as MermaidSandbox keeps one. Its
 * load limit is the one its first draw gave.
 */
const clients = new Map<string, FrameClient>();

function clientFor(src: string, loadTimeoutMs?: number): FrameClient {
  let client = clients.get(src);
  if (!client) {
    client = createFrameClient({ src, build: FRAME_BUILD, loadTimeoutMs });
    clients.set(src, client);
  }
  return client;
}

/** What the test reads after a draw into `area`'s host. */
function report(outcome: Drawn['outcome'], { area, host }: ReturnType<typeof makeArea>): Drawn {
  const svg = host.shadowRoot?.querySelector('svg');
  const box = (svg?.getAttribute('viewBox') ?? '')
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  return {
    outcome,
    markup: host.shadowRoot?.innerHTML ?? '',
    viewBoxWidth: box.length === 4 && Number.isFinite(box[2]) ? (box[2] ?? null) : null,
    bodyWidth: document.body.clientWidth,
    scrollWidth: area.scrollWidth,
    clientWidth: area.clientWidth,
  };
}

window.draw = async (chart, { src = FRAME_SRC, layout = 'dagre', loadTimeoutMs } = {}) => {
  const outcome = await drawInFrame(
    {
      chart,
      layout,
      area: () => cleaned.area,
      host: () => cleaned.host,
      isCurrent: () => true,
    },
    clientFor(src, loadTimeoutMs),
  );
  return report(outcome, cleaned);
};

window.drawRaw = async (chart) => {
  const outcome = await clientFor(FRAME_SRC).draw({
    chart,
    layout: 'dagre',
    width: document.body.clientWidth,
    palette: { ...readPalette(raw.area), fontFamily: SYSTEM_FONT },
    isCurrent: () => true,
  });
  if (outcome.kind !== 'drawn') return report(outcome, raw);
  return window.writeRawAnswer(outcome.svg);
};

window.writeAnswer = async (svg) => {
  // A client whose frame answers `svg` to any draw: an answer no chart makes the frame's Mermaid
  // return, which the page must clean all the same.
  const answering: FrameClient = {
    draw: () => Promise.resolve({ kind: 'drawn', svg }),
    onReady: () => () => undefined,
    dispose: () => undefined,
  };
  const outcome = await drawInFrame(
    {
      chart: 'flowchart LR\n  A --> B',
      layout: 'dagre',
      area: () => cleaned.area,
      host: () => cleaned.host,
      isCurrent: () => true,
    },
    answering,
  );
  return report(outcome, cleaned);
};

window.writeRawAnswer = (svg) => {
  // Parsed as the page would parse it, but never cleaned: whatever the frame returned reaches the
  // page.
  const template = document.createElement('template');
  template.innerHTML = svg;
  writeSvg(raw.host, template.content);
  return report({ kind: 'drawn' }, raw);
};

/** The window of the client's frame, which a draw makes. */
function clientFrame(): Window {
  // The client gives its frame an absolute address.
  const frame = document.querySelector<HTMLIFrameElement>(`iframe[src*="${FRAME_SRC}?"]`);
  if (!frame?.contentWindow) throw new Error('There is no frame to probe: draw first.');
  return frame.contentWindow;
}

window.probe = () => {
  const frame = clientFrame();
  return new Promise((resolve) => {
    // The answer is a message on the window after `ready`, so the client discards this frame as it
    // arrives; the captured window still names it.
    window.addEventListener('message', function onAnswer(event: MessageEvent<ProbeAnswer>) {
      if (event.source !== frame || event.data?.type !== 'probe') return;
      window.removeEventListener('message', onAnswer);
      resolve(event.data);
    });
    frame.postMessage({ type: 'probe' }, '*');
  });
};

window.askFrame = (request) => {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('sandbox', 'allow-scripts');
  iframe.src = `${FRAME_SRC}?v=${FRAME_BUILD}`;
  return new Promise((resolve) => {
    window.addEventListener('message', function onReady(event: MessageEvent<{ type?: string }>) {
      const [port] = event.ports;
      const ready =
        event.source === iframe.contentWindow && event.data?.type === 'ship-mermaid/ready';
      if (!ready || !port) return;
      window.removeEventListener('message', onReady);
      port.onmessage = (answer) => {
        port.close();
        iframe.remove();
        resolve(answer.data);
      };
      const message: DrawMessage = {
        type: 'ship-mermaid/draw',
        protocol: PROTOCOL,
        palette: { colors: FALLBACK, fontFamily: SYSTEM_FONT },
        ...request,
      };
      port.postMessage(message);
    });
    document.body.append(iframe);
  });
};
