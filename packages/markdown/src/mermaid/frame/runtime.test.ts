// The frame's runtime with a stand-in Mermaid and a stand-in parent window: what it posts to the
// parent, what it draws with, and what it answers on the port it hands out.
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildConfig, type MermaidLike } from '../config';
import { MAX_TEXT_SIZE } from '../scan';

import {
  PROTOCOL,
  isReadyMessage,
  readResultMessage,
  type DrawMessage,
  type ResultMessage,
} from './protocol';
import { startFrameRuntime } from './runtime';

const SVG = '<svg viewBox="0 0 416 442"><g><rect/></g></svg>';
const CHART = 'flowchart TD; A-->B';
const BUILD = 'build-7f3a';

// Mermaid's own default settings: buildConfig puts every top-level key into `secure`.
const DEFAULTS = { securityLevel: 'strict', sankey: {}, journey: {}, c4: {} };

// A dark palette, so the settings it gives differ from the light fallback's.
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

/** A stand-in for Mermaid that parses everything and draws `SVG`. */
function fakeMermaid() {
  const setAccTitle = vi.fn();
  const setAccDescription = vi.fn();
  const mermaid = {
    // Mermaid's own value: true until something sets it.
    startOnLoad: true,
    initialize: vi.fn<MermaidLike['initialize']>(),
    parse: vi.fn<MermaidLike['parse']>(async () => ({ diagramType: 'flowchart' })),
    render: vi.fn<MermaidLike['render']>(async () => ({ svg: SVG })),
    mermaidAPI: {
      defaultConfig: DEFAULTS,
      getDiagramFromText: vi.fn<MermaidLike['mermaidAPI']['getDiagramFromText']>(async () => ({
        db: { setAccTitle, setAccDescription },
      })),
    },
  };
  return { mermaid, setAccTitle, setAccDescription };
}

const opened: MessagePort[] = [];

afterEach(() => {
  // Closing one end closes both, so the runtime's end stops listening too.
  for (const port of opened.splice(0)) port.close();
});

/**
 * Starts the runtime in a stand-in frame window: its own document, the origin given, and a parent
 * whose `postMessage` is recorded. Returns the port the runtime handed out, with every answer that
 * comes on it.
 */
function startFrame({ origin = 'null', mermaid = fakeMermaid().mermaid } = {}) {
  const document = window.document.implementation.createHTMLDocument('frame');
  const postMessage =
    vi.fn<(message: unknown, target: string, transfer?: Transferable[]) => void>();
  const frame = Object.assign(new EventTarget(), { origin, parent: { postMessage }, document });
  startFrameRuntime({ mermaid, window: frame as unknown as Window, build: BUILD });

  const transfer = postMessage.mock.calls[0]?.[2];
  const port = transfer?.[0] as MessagePort | undefined;
  const answers: ResultMessage[] = [];
  if (port) {
    opened.push(port);
    port.addEventListener('message', (event) => answers.push(event.data as ResultMessage));
    port.start();
  }
  return { frame, document, postMessage, port, answers };
}

function request(id: number, changes: Partial<DrawMessage> = {}): DrawMessage {
  return {
    type: 'ship-mermaid/draw',
    protocol: PROTOCOL,
    id,
    chart: CHART,
    layout: 'dagre',
    width: 640,
    palette: PALETTE,
    ...changes,
  };
}

/** Waits until `count` answers have come. */
async function until(answers: ResultMessage[], count: number) {
  await vi.waitFor(() => expect(answers).toHaveLength(count));
}

describe('The frame runtime, at start', () => {
  it.each(['https://app.example', 'http://localhost:3000'])(
    'posts nothing and changes nothing when its origin is %s',
    (origin) => {
      const { mermaid } = fakeMermaid();
      const { postMessage } = startFrame({ origin, mermaid });
      expect(postMessage).not.toHaveBeenCalled();
      expect(mermaid.startOnLoad).toBe(true);
    },
  );

  it('tells its parent it is ready, with its build and one port', () => {
    const { mermaid } = fakeMermaid();
    const { postMessage } = startFrame({ mermaid });
    expect(postMessage).toHaveBeenCalledTimes(1);
    const [message, target, transfer] = postMessage.mock.calls[0] ?? [];
    expect(message).toEqual({ type: 'ship-mermaid/ready', protocol: 1, build: BUILD });
    expect(isReadyMessage(message)).toBe(true);
    expect(target).toBe('*');
    expect(transfer).toHaveLength(1);
    expect(transfer?.[0]).toBeInstanceOf(MessagePort);
    expect(mermaid.startOnLoad).toBe(false);
  });
});

describe('The frame runtime, asked on its port', () => {
  it('answers on the port with the SVG Mermaid drew, and posts nothing more to its parent', async () => {
    const { mermaid } = fakeMermaid();
    const { port, answers, postMessage } = startFrame({ mermaid });
    port?.postMessage(request(1));
    await until(answers, 1);
    expect(answers[0]).toEqual({
      type: 'ship-mermaid/result',
      protocol: 1,
      id: 1,
      outcome: { kind: 'drawn', svg: SVG },
    });
    // The page reads the answer as it was sent.
    expect(readResultMessage(answers[0])).toEqual(answers[0]);
    expect(mermaid.render).toHaveBeenCalledWith('ship-mermaid-1', CHART);
    expect(postMessage).toHaveBeenCalledTimes(1);
  });

  it('sets Mermaid up with the settings buildConfig gives for the palette and layout sent', async () => {
    const { mermaid } = fakeMermaid();
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(1));
    await until(answers, 1);
    expect(mermaid.initialize).toHaveBeenCalledTimes(1);
    expect(mermaid.initialize).toHaveBeenCalledWith(buildConfig(PALETTE, 'dagre', DEFAULTS));
  });

  it('clears the accessible text kept from the diagram before, then sets Mermaid up', async () => {
    const { mermaid, setAccTitle, setAccDescription } = fakeMermaid();
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(1));
    await until(answers, 1);
    expect(mermaid.mermaidAPI.getDiagramFromText).toHaveBeenCalledWith(CHART);
    expect(setAccTitle).toHaveBeenCalledWith('');
    expect(setAccDescription).toHaveBeenCalledWith('');
    const cleared = setAccDescription.mock.invocationCallOrder[0] ?? Infinity;
    const setUp = mermaid.initialize.mock.invocationCallOrder[0] ?? -Infinity;
    expect(cleared).toBeLessThan(setUp);
  });

  it('draws in the same turn as it sets Mermaid up, with no wait between', async () => {
    const { mermaid } = fakeMermaid();
    // A microtask queued by `initialize` runs at the first `await` after it.
    let waited = false;
    mermaid.initialize.mockImplementation(() => {
      waited = false;
      queueMicrotask(() => {
        waited = true;
      });
    });
    let waitedBeforeRender: boolean | undefined;
    mermaid.render.mockImplementation(async () => {
      waitedBeforeRender = waited;
      return { svg: SVG };
    });
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(1));
    await until(answers, 1);
    expect(waitedBeforeRender).toBe(false);
  });

  it('lays its document out at the width the request gives, before it parses', async () => {
    const { mermaid } = fakeMermaid();
    let seen: string[] = [];
    const { port, answers, document } = startFrame({ mermaid });
    mermaid.parse.mockImplementation(async () => {
      seen = [
        document.documentElement.style.width,
        document.body.style.width,
        document.body.style.margin,
      ];
      return { diagramType: 'flowchart' };
    });
    port?.postMessage(request(1, { width: 512 }));
    await until(answers, 1);
    expect(seen).toEqual(['512px', '512px', '0px']);
  });

  it('answers a request for the ELK layout as not drawn, without calling Mermaid', async () => {
    const { mermaid } = fakeMermaid();
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(4, { layout: 'elk' }));
    await until(answers, 1);
    expect(answers[0]).toEqual({
      type: 'ship-mermaid/result',
      protocol: 1,
      id: 4,
      outcome: { kind: 'failed', reason: 'draw', detail: 'elk-unavailable' },
    });
    expect(mermaid.parse).not.toHaveBeenCalled();
    expect(mermaid.mermaidAPI.getDiagramFromText).not.toHaveBeenCalled();
    expect(mermaid.initialize).not.toHaveBeenCalled();
    expect(mermaid.render).not.toHaveBeenCalled();
  });

  it("answers text Mermaid cannot parse with the first line of Mermaid's message", async () => {
    const { mermaid } = fakeMermaid();
    mermaid.parse.mockImplementation(async (_text, options) => {
      if (options?.suppressErrors) return false;
      throw new Error(
        "Parse error on line 2:\n...A-->\n-----^\nExpecting 'NODE_STRING', got 'EOF'",
      );
    });
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(2));
    await until(answers, 1);
    expect(answers[0]?.outcome).toEqual({
      kind: 'failed',
      reason: 'parse',
      detail: 'Parse error on line 2',
    });
    expect(mermaid.initialize).not.toHaveBeenCalled();
    expect(mermaid.render).not.toHaveBeenCalled();
  });

  it("answers a draw that throws as not drawn, and removes Mermaid's leftover drawing", async () => {
    const { mermaid } = fakeMermaid();
    const { port, answers, document } = startFrame({ mermaid });
    mermaid.render.mockImplementation(async (id) => {
      const leftover = document.createElement('div');
      leftover.id = `d${id}`;
      document.body.append(leftover);
      throw new Error('draw failed');
    });
    port?.postMessage(request(7));
    await until(answers, 1);
    expect(answers[0]?.outcome).toEqual({ kind: 'failed', reason: 'draw' });
    expect(document.getElementById('dship-mermaid-7')).toBeNull();
  });

  it('draws one request at a time and answers them in the order they came', async () => {
    const { mermaid } = fakeMermaid();
    let release: () => void = () => undefined;
    mermaid.render.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve({ svg: '<svg id="first"/>' }))),
    );
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(1));
    port?.postMessage(request(2, { chart: 'flowchart TD; C-->D' }));
    await vi.waitFor(() => expect(mermaid.render).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 20));
    // The second has not even been parsed while the first is drawn.
    expect(mermaid.parse).toHaveBeenCalledTimes(1);

    release();
    await until(answers, 2);
    expect(answers.map((answer) => answer.id)).toEqual([1, 2]);
    expect(answers.map((answer) => answer.outcome)).toEqual([
      { kind: 'drawn', svg: '<svg id="first"/>' },
      { kind: 'drawn', svg: SVG },
    ]);
  });

  it('answers text as long as the limit', async () => {
    const { mermaid } = fakeMermaid();
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(request(1, { chart: 'x'.repeat(MAX_TEXT_SIZE) }));
    await until(answers, 1);
    expect(answers[0]?.outcome.kind).toBe('drawn');
  });
});

describe('The frame runtime, sent anything else', () => {
  it('does not answer a draw request sent to its window', async () => {
    const { mermaid } = fakeMermaid();
    const { frame, port, answers } = startFrame({ mermaid });
    frame.dispatchEvent(new MessageEvent('message', { data: request(1) }));
    window.dispatchEvent(new MessageEvent('message', { data: request(2) }));
    // The port's request is answered after anything sent before it, so its answer comes first only
    // if the window's requests were never answered.
    port?.postMessage(request(3));
    await until(answers, 1);
    expect(answers[0]?.id).toBe(3);
    expect(mermaid.parse).toHaveBeenCalledTimes(1);
  });

  it.each<[string, unknown]>([
    ['nothing', null],
    ['text', 'draw'],
    ['another type', { ...request(1), type: 'ship-mermaid/ready' }],
    ['another protocol', { ...request(1), protocol: 2 }],
    ['an id that is not a whole number', { ...request(1), id: 1.5 }],
    ['an id given as text', { ...request(1), id: '1' }],
    ['a chart that is not text', { ...request(1), chart: 42 }],
    ['a chart longer than the limit', request(1, { chart: 'x'.repeat(MAX_TEXT_SIZE + 1) })],
    ['another layout', { ...request(1), layout: 'cose' }],
    ['no width', { ...request(1), width: undefined }],
    ['a width of zero', request(1, { width: 0 })],
    ['a negative width', request(1, { width: -10 })],
    ['a width that is not finite', request(1, { width: Number.POSITIVE_INFINITY })],
    ['a width that is not a number', request(1, { width: Number.NaN })],
    ['a width given as text', { ...request(1), width: '640' }],
    ['no palette', { ...request(1), palette: undefined }],
    [
      'a missing colour',
      { ...request(1), palette: { ...PALETTE, colors: { ...PALETTE.colors, accent: undefined } } },
    ],
    [
      'a colour that is not text',
      { ...request(1), palette: { ...PALETTE, colors: { ...PALETTE.colors, bg: 0 } } },
    ],
    ['no font', { ...request(1), palette: { colors: PALETTE.colors } }],
  ])('does not answer a port message with %s', async (_name, message) => {
    const { mermaid } = fakeMermaid();
    const { port, answers } = startFrame({ mermaid });
    port?.postMessage(message);
    port?.postMessage(request(9));
    await until(answers, 1);
    expect(answers[0]?.id).toBe(9);
    expect(mermaid.parse).toHaveBeenCalledTimes(1);
  });
});
