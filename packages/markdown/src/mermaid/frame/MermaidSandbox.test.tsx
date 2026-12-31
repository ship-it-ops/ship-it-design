// MermaidSandbox with diagrams that draw through it, and a stand-in frame: a `ready` dispatched on
// the page's window as if from the frame's window, with one end of a real `MessageChannel`.
import { act, cleanup, render } from '@testing-library/react';
import { StrictMode, useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { FRAME_LOAD_TIMEOUT_MS, type FrameDrawOutcome } from './client';
import { MermaidSandbox, useMermaidSandbox } from './MermaidSandbox';
import { PROTOCOL, type DrawMessage } from './protocol';

const SRC = '/mermaid-frame/frame.html';
const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';

const PALETTE = {
  colors: {
    bg: '#fbfbfa',
    panel: '#ffffff',
    'panel-2': '#f5f5f3',
    border: '#e8e8e4',
    'border-strong': '#d6d6d0',
    text: '#0e0e10',
    'text-muted': '#5a5a63',
    accent: '#006871',
  },
  fontFamily: 'Inter, sans-serif',
};

/** Every outcome a diagram's draw ended with, current or not, in the order they ended. */
const outcomes: [string, FrameDrawOutcome][] = [];
const opened: MessagePort[] = [];
let errors: MockInstance<typeof console.error>;

beforeEach(() => {
  errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  // A frame left by a test that failed must not count in the next one.
  document.body.replaceChildren();
  for (const port of opened.splice(0)) port.close();
  outcomes.length = 0;
  vi.useRealTimers();
  // The client's own messages are checked where a test expects them; anything else, such as an
  // update React saw outside `act`, fails the test.
  const others = errors.mock.calls.filter(
    ([message]) => !String(message).startsWith('[MermaidSandbox]'),
  );
  vi.restoreAllMocks();
  expect(others).toEqual([]);
});

/** The SVG the stand-in frame answers `chart` with. */
function svgFor(chart: string): string {
  return `<svg data-chart="${chart}"/>`;
}

/**
 * A diagram as one drawn through the sandbox would be: it draws on mount and when its sandbox
 * changes, acts on no draw it no longer wants, and draws again when the frame says it is ready late.
 */
function Diagram({ chart }: { chart: string }) {
  const sandbox = useMermaidSandbox();
  const [shown, setShown] = useState('waiting');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => sandbox?.onReady(() => setAttempt((n) => n + 1)), [sandbox]);

  useEffect(() => {
    if (!sandbox) return;
    let live = true;
    void sandbox
      .draw({ chart, layout: 'dagre', width: 640, palette: PALETTE, isCurrent: () => live })
      .then((outcome) => {
        outcomes.push([chart, outcome]);
        if (!live || outcome.kind === 'skipped') return;
        setShown(outcome.kind === 'drawn' ? outcome.svg : `failed: ${outcome.reason}`);
      });
    return () => {
      live = false;
    };
  }, [sandbox, chart, attempt]);

  return <p data-chart={chart}>{sandbox ? shown : 'no sandbox'}</p>;
}

/** What each diagram shows, in page order. */
function shown(): (string | null)[] {
  return [...document.querySelectorAll('p[data-chart]')].map((element) => element.textContent);
}

/** How many draws ended drawn. */
function drawnCount(): number {
  return outcomes.filter(([, outcome]) => outcome.kind === 'drawn').length;
}

/** The frames in the page. */
function frames(): HTMLIFrameElement[] {
  return [...document.querySelectorAll<HTMLIFrameElement>('iframe[sandbox]')];
}

/** Lets the event loop run until `check` holds. */
async function eventually(check: () => boolean) {
  for (let turn = 0; turn < 1_000 && !check(); turn += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
  expect(check()).toBe(true);
}

/**
 * Plays the frame's document in `iframe`: says it is ready with `build`, and answers each request
 * that comes on its port with `svgFor` its chart.
 */
function playFrame(iframe: HTMLIFrameElement, build = 'test-build') {
  const { port1, port2 } = new MessageChannel();
  opened.push(port1);
  const requests: DrawMessage[] = [];
  port1.addEventListener('message', (event) => {
    const sent = event.data as DrawMessage;
    requests.push(sent);
    port1.postMessage({
      type: 'ship-mermaid/result',
      protocol: PROTOCOL,
      id: sent.id,
      outcome: { kind: 'drawn', svg: svgFor(sent.chart) },
    });
  });
  port1.start();
  window.dispatchEvent(
    new MessageEvent('message', {
      data: { type: 'ship-mermaid/ready', protocol: PROTOCOL, build },
      source: iframe.contentWindow,
      ports: [port2],
    }),
  );
  return { requests };
}

describe('MermaidSandbox', () => {
  it('makes no frame until a diagram under it draws, then one frame that draws many diagrams', async () => {
    const charts = Array.from({ length: 8 }, (_, n) => `flowchart TD; A${n}-->B${n}`);
    const { container, rerender } = render(
      <MermaidSandbox src={SRC}>
        <span>No diagram yet</span>
      </MermaidSandbox>,
    );
    await eventually(() => true);
    expect(frames()).toHaveLength(0);
    // It renders nothing of its own.
    expect(container.innerHTML).toBe('<span>No diagram yet</span>');

    rerender(
      <MermaidSandbox src={SRC}>
        {charts.map((chart) => (
          <Diagram key={chart} chart={chart} />
        ))}
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    const [iframe] = frames();
    expect(new URL(iframe!.src).searchParams.get('v')).toBe('test-build');

    let frame: ReturnType<typeof playFrame> | undefined;
    await act(async () => {
      frame = playFrame(iframe!);
      await eventually(() => drawnCount() === charts.length);
    });
    expect(shown()).toEqual(charts.map(svgFor));
    expect(frame?.requests.map((sent) => sent.chart)).toEqual(charts);
    expect(frames()).toEqual([iframe]);
  });

  it('gives no client outside a MermaidSandbox', async () => {
    render(<Diagram chart={CHART} />);
    await eventually(() => true);
    expect(shown()).toEqual(['no sandbox']);
    expect(frames()).toHaveLength(0);
  });

  it('removes its frame when it unmounts while a diagram waits for it, and that draw ends', async () => {
    const { unmount } = render(
      <MermaidSandbox src={SRC}>
        <Diagram chart={CHART} />
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    const [iframe] = frames();

    unmount();
    expect(frames()).toHaveLength(0);
    await eventually(() => outcomes.length === 1);
    expect(outcomes).toEqual([[CHART, { kind: 'skipped' }]]);

    // The frame's ready, if it comes now, is heard by no one.
    const frame = playFrame(iframe!);
    await eventually(() => true);
    expect(frame.requests).toEqual([]);
    expect(frames()).toHaveLength(0);
  });

  it('makes one frame for each of two sandboxes, each drawing its own diagrams', async () => {
    render(
      <>
        <MermaidSandbox src={SRC}>
          <Diagram chart={CHART} />
        </MermaidSandbox>
        <MermaidSandbox src={SRC}>
          <Diagram chart={OTHER} />
        </MermaidSandbox>
      </>,
    );
    await eventually(() => frames().length === 2);
    const [first, second] = frames();

    let played: ReturnType<typeof playFrame>[] = [];
    await act(async () => {
      played = [playFrame(first!), playFrame(second!)];
      await eventually(() => drawnCount() === 2);
    });
    expect(shown()).toEqual([svgFor(CHART), svgFor(OTHER)]);
    const charts = played.map((frame) => frame.requests.map((sent) => sent.chart));
    expect(charts).toHaveLength(2);
    expect(charts.flat().sort()).toEqual([CHART, OTHER]);
    expect(charts.every((sent) => sent.length === 1)).toBe(true);
  });

  it('replaces its frame when src changes, and the diagrams draw again in the new one', async () => {
    const { rerender } = render(
      <MermaidSandbox src={SRC}>
        <Diagram chart={CHART} />
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    const [first] = frames();
    await act(async () => {
      playFrame(first!);
      await eventually(() => drawnCount() === 1);
    });

    rerender(
      <MermaidSandbox src="/v2/frame.html?cache=2">
        <Diagram chart={CHART} />
      </MermaidSandbox>,
    );
    expect(frames()).not.toContain(first);
    await eventually(() => frames().length === 1);
    const [second] = frames();
    const url = new URL(second!.src);
    expect(url.pathname).toBe('/v2/frame.html');
    expect([...url.searchParams]).toEqual([
      ['cache', '2'],
      ['v', 'test-build'],
    ]);

    let frame: ReturnType<typeof playFrame> | undefined;
    await act(async () => {
      frame = playFrame(second!);
      await eventually(() => drawnCount() === 2);
    });
    expect(frame?.requests.map((sent) => sent.chart)).toEqual([CHART]);
    expect(shown()).toEqual([svgFor(CHART)]);
  });

  it('fails its diagrams with setup on a frame from another build, until it is mounted again', async () => {
    const { rerender } = render(
      <MermaidSandbox key="first" src={SRC}>
        <Diagram chart={CHART} />
        <Diagram chart={OTHER} />
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    await act(async () => {
      playFrame(frames()[0]!, 'other-build');
      await eventually(() => outcomes.length === 2);
    });
    expect(shown()).toEqual(['failed: setup', 'failed: setup']);
    expect(frames()).toHaveLength(0);

    // A diagram added later fails at once: no new frame and no new log.
    rerender(
      <MermaidSandbox key="first" src={SRC}>
        <Diagram chart={CHART} />
        <Diagram chart={OTHER} />
        <Diagram chart="pie; 'a': 1" />
      </MermaidSandbox>,
    );
    await act(() => eventually(() => outcomes.length === 3));
    expect(outcomes[2]).toEqual([
      "pie; 'a': 1",
      { kind: 'failed', reason: 'setup', detail: 'build-mismatch' },
    ]);
    expect(frames()).toHaveLength(0);
    expect(errors).toHaveBeenCalledTimes(1);

    // Mounted again, it makes a new frame.
    rerender(
      <MermaidSandbox key="second" src={SRC}>
        <Diagram chart={CHART} />
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    await act(async () => {
      playFrame(frames()[0]!);
      await eventually(() => drawnCount() === 1);
    });
    expect(shown()).toEqual([svgFor(CHART)]);
  });

  it('draws its diagrams under StrictMode, from one frame', async () => {
    render(
      <StrictMode>
        <MermaidSandbox src={SRC}>
          <Diagram chart={CHART} />
          <Diagram chart={OTHER} />
        </MermaidSandbox>
      </StrictMode>,
    );
    await eventually(() => frames().length === 1);
    const [iframe] = frames();
    await act(async () => {
      playFrame(iframe!);
      await eventually(() => drawnCount() === 2);
    });
    expect(shown()).toEqual([svgFor(CHART), svgFor(OTHER)]);
    expect(frames()).toEqual([iframe]);
  });

  it('tells its subscribers of a ready that comes after the load limit, and the diagrams that failed with load draw again', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const subscriber = vi.fn();
    function Subscriber() {
      const sandbox = useMermaidSandbox();
      useEffect(() => sandbox?.onReady(subscriber), [sandbox]);
      return null;
    }
    render(
      <MermaidSandbox src={SRC}>
        <Subscriber />
        <Diagram chart={CHART} />
        <Diagram chart={OTHER} />
      </MermaidSandbox>,
    );
    await eventually(() => frames().length === 1);
    const [iframe] = frames();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(FRAME_LOAD_TIMEOUT_MS);
      await eventually(() => outcomes.length === 2);
    });
    expect(shown()).toEqual(['failed: load', 'failed: load']);
    expect(errors).toHaveBeenCalledTimes(1);
    expect(errors.mock.calls[0]?.[0]).toContain(SRC);
    expect(subscriber).not.toHaveBeenCalled();

    let frame: ReturnType<typeof playFrame> | undefined;
    await act(async () => {
      frame = playFrame(iframe!);
    });
    expect(subscriber).toHaveBeenCalledTimes(1);
    await act(() => eventually(() => drawnCount() === 2));
    expect(shown()).toEqual([svgFor(CHART), svgFor(OTHER)]);
    expect(frame?.requests.map((sent) => sent.chart)).toEqual([CHART, OTHER]);
    expect(frames()).toEqual([iframe]);
  });

  describe('loadTimeoutMs', () => {
    // The longest wait a browser's timer takes: a longer one fires at once.
    const LONGEST = 2_147_483_647;
    const limits: [string, number | undefined, number][] = [
      ['5 seconds', 5_000, 5_000],
      ['the default without the prop', undefined, 60_000],
      ['the default for 0', 0, 60_000],
      ['the default for a negative number', -1, 60_000],
      ['the default for NaN', Number.NaN, 60_000],
      ['the default for Infinity', Number.POSITIVE_INFINITY, 60_000],
      ['the longest a timer takes for a number above it', LONGEST + 1, LONGEST],
    ];
    it.each(limits)('is %s', async (_name, loadTimeoutMs, limit) => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      render(
        <MermaidSandbox src={SRC} loadTimeoutMs={loadTimeoutMs}>
          <Diagram chart={CHART} />
          <Diagram chart={OTHER} />
        </MermaidSandbox>,
      );
      await eventually(() => frames().length === 1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(limit - 1);
      });
      expect(shown()).toEqual(['waiting', 'waiting']);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await eventually(() => outcomes.length === 2);
      });
      expect(shown()).toEqual(['failed: load', 'failed: load']);
    });

    it('replaces the frame when it changes, and keeps it when it does not', async () => {
      const sandbox = (loadTimeoutMs: number) => (
        <MermaidSandbox src={SRC} loadTimeoutMs={loadTimeoutMs}>
          <Diagram chart={CHART} />
        </MermaidSandbox>
      );
      const { rerender } = render(sandbox(5_000));
      await eventually(() => frames().length === 1);
      const [first] = frames();

      rerender(sandbox(5_000));
      await eventually(() => true);
      expect(frames()).toEqual([first]);

      rerender(sandbox(10_000));
      expect(frames()).not.toContain(first);
      await eventually(() => frames().length === 1);
      await act(async () => {
        playFrame(frames()[0]!);
        await eventually(() => drawnCount() === 1);
      });
      expect(shown()).toEqual([svgFor(CHART)]);
    });
  });
});

describe('useMermaidSandbox', () => {
  it('is the same client for every render under one sandbox', () => {
    const seen: unknown[] = [];
    function Probe() {
      seen.push(useMermaidSandbox());
      return null;
    }
    const { rerender } = render(
      <MermaidSandbox src={SRC}>
        <Probe />
      </MermaidSandbox>,
    );
    rerender(
      <MermaidSandbox src={SRC}>
        <Probe />
      </MermaidSandbox>,
    );
    expect(seen).toHaveLength(2);
    expect(seen[0]).not.toBeNull();
    expect(seen[1]).toBe(seen[0]);
  });
});
