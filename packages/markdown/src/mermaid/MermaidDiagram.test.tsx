import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Markdown } from '../Markdown';

import type { MermaidLike } from './config';
import type { FrameClient, FrameDrawOutcome, FrameDrawRequest } from './frame/client';
import { MermaidSandbox, MermaidSandboxContext } from './frame/MermaidSandbox';
import {
  createMermaidFence,
  MermaidDiagram,
  mermaidFence,
  type MermaidDiagramProps,
} from './MermaidDiagram';
import { drawDiagram, idle, withTimeout } from './render';
import { asksForImage } from './scan';

const mocks = vi.hoisted(() => ({
  initialize: vi.fn(),
  parse: vi.fn(),
  render: vi.fn(),
  bindFunctions: vi.fn(),
  getDiagramFromText: vi.fn(),
  setAccTitle: vi.fn(),
  setAccDescription: vi.fn(),
}));

/** The Mermaid a draw in the page loads: a stand-in whose calls the tests read. */
const mermaid: MermaidLike = {
  // Mermaid's own value: true until something sets it.
  startOnLoad: true,
  initialize: mocks.initialize,
  parse: mocks.parse,
  render: mocks.render,
  mermaidAPI: {
    // Mermaid's own default settings: buildConfig puts every top-level key into `secure`.
    defaultConfig: { securityLevel: 'strict', sankey: {}, journey: {}, c4: {} },
    getDiagramFromText: mocks.getDiagramFromText,
  },
};

/** The app's loader for drawing in the page. One function, so every diagram given it shares one load. */
const loadMermaid = () => Promise.resolve({ default: mermaid });

/** A loader no draw has used yet, to tell whether a draw loads Mermaid at all. */
function freshLoader() {
  return vi.fn(() => Promise.resolve(mermaid));
}

const SVG =
  '<svg viewBox="0 0 416 442" width="100%" style="max-width: 416px"><title>Release flow</title><desc>How a release moves</desc><g><rect/></g></svg>';

const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';
const SYSTEM_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const LIGHT = {
  bg: '#fbfbfa',
  panel: '#ffffff',
  'panel-2': '#f5f5f3',
  border: '#e8e8e4',
  'border-strong': '#d6d6d0',
  text: '#0e0e10',
  'text-muted': '#5a5a63',
  accent: '#006871',
};

const DARK = {
  bg: '#0a0a0b',
  panel: '#111113',
  'panel-2': '#16161a',
  border: '#1f1f24',
  'border-strong': '#2a2a31',
  text: '#ededef',
  'text-muted': '#8a8a94',
  accent: '#4cdbe3',
};

function declarations(colors: Record<string, string>): string {
  return Object.entries(colors)
    .map(([name, value]) => `--color-${name}: ${value};`)
    .join(' ');
}

const THEME_CSS = `:root { ${declarations(LIGHT)} font-family: Inter, sans-serif; }
[data-theme='dark'] { ${declarations(DARK)} }`;

const MESSAGES = {
  load: 'This diagram could not be loaded, so its source is shown.',
  parse: 'This diagram did not parse: Parse error on line 2',
  draw: 'This diagram could not be drawn, so its source is shown.',
  blocked:
    'This diagram was not drawn because its text looks as if it could load an image or a style from another place. Its source is shown instead.',
  tooLong: 'This diagram is too long to draw, so its source is shown.',
  setup: 'This diagram was not drawn because the diagram sandbox is not set up on this page.',
};

/** What `render` resolves with: an SVG and a `bindFunctions` that must never be called. */
function drawn(svg = SVG) {
  return { svg, diagramType: 'flowchart', bindFunctions: mocks.bindFunctions };
}

/** A promise the test settles, for a `render` held in flight. */
function held() {
  let release: (value: ReturnType<typeof drawn>) => void = () => undefined;
  const promise = new Promise<ReturnType<typeof drawn>>((resolve) => {
    release = resolve;
  });
  return { promise, release: (svg?: string) => release(drawn(svg)) };
}

/** Waits `ms` inside `act`, so the updates it lets through are flushed. */
function wait(ms: number) {
  return act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)));
}

/** Settles what the test held, then waits for the queue to empty, inside `act`. */
function settle(release: () => void) {
  return act(async () => {
    release();
    await idle();
  });
}

/** The first argument of each `initialize` call. */
function configs(): Record<string, unknown>[] {
  return mocks.initialize.mock.calls.map((call) => call[0] as Record<string, unknown>);
}

function themeVariables(config: Record<string, unknown> | undefined) {
  return (config?.themeVariables ?? {}) as Record<string, unknown>;
}

function figures(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll('figure')];
}

/** The element the drawing is written into: the one child of the diagram area. */
function hostOf(area: HTMLElement): HTMLElement {
  const host = area.firstElementChild;
  if (!(host instanceof HTMLElement)) throw new Error('The diagram area has no host.');
  return host;
}

/** The drawing: the shadow root of the area's host. */
function drawingOf(area: HTMLElement): ShadowRoot {
  const root = hostOf(area).shadowRoot;
  if (!root) throw new Error('The host has no shadow root.');
  return root;
}

/** The diagram area of a figure, found whether it is shown or hidden. */
function areaOf(figure: HTMLElement): HTMLElement {
  const area = figure.querySelector<HTMLElement>('[role="img"]');
  if (!area) throw new Error('The figure has no diagram area.');
  return area;
}

/** Waits until a status region in the page reads `message`. */
async function expectStatus(message: string) {
  await waitFor(() =>
    expect(screen.getAllByRole('status').map((el) => el.textContent)).toContain(message),
  );
}

// ---------------------------------------------------------------------------------------------
// A stand-in for the sandbox: a frame client that answers each draw with `answer`, and whose late
// `ready` the test sends.

let answer: (request: FrameDrawRequest) => FrameDrawOutcome | Promise<FrameDrawOutcome>;

function stubClient() {
  const listeners = new Set<() => void>();
  return {
    draw: vi.fn(async (request: FrameDrawRequest) => answer(request)),
    onReady: vi.fn((listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }),
    dispose: vi.fn(),
    /** The listeners of `onReady` still listening. */
    listeners,
    /** Calls every listener of `onReady`, as the client does when a late frame says it is ready. */
    readyLate() {
      for (const listener of [...listeners]) listener();
    },
  } satisfies FrameClient & Record<string, unknown>;
}

let client: ReturnType<typeof stubClient>;

/** Every request the stub client was asked to draw. */
function requests(): FrameDrawRequest[] {
  return client.draw.mock.calls.map(([request]) => request);
}

/** `children` under the stub client, as under a `MermaidSandbox`. */
function sandboxed(children: ReactNode) {
  return <MermaidSandboxContext.Provider value={client}>{children}</MermaidSandboxContext.Provider>;
}

type Path = 'page' | 'sandbox';
const PATHS: Path[] = ['page', 'sandbox'];

/** A diagram drawn on `path`: in the page with `loadMermaid`, or in the stub sandbox. */
function diagram(path: Path, props: MermaidDiagramProps) {
  return path === 'page' ? (
    <MermaidDiagram loadMermaid={loadMermaid} {...props} />
  ) : (
    sandboxed(<MermaidDiagram {...props} />)
  );
}

/** Makes every draw on `path` answer with `svg`. */
function answerWith(path: Path, svg: string) {
  if (path === 'page') mocks.render.mockResolvedValue(drawn(svg));
  else answer = () => ({ kind: 'drawn', svg });
}

/** Makes the next draw on `path` fail at `step`; returns the props that do it, if any. */
function failAt(path: Path, step: 'load' | 'parse' | 'draw'): Partial<MermaidDiagramProps> {
  if (path === 'sandbox') {
    answer = () =>
      step === 'parse'
        ? { kind: 'failed', reason: 'parse', detail: 'Parse error on line 2' }
        : { kind: 'failed', reason: step };
    return {};
  }
  if (step === 'load') return { loadMermaid: () => Promise.reject(new Error('offline')) };
  if (step === 'parse') {
    mocks.parse
      .mockResolvedValueOnce(false)
      .mockRejectedValueOnce(new Error('Parse error on line 2:\n...caret art\n----^'));
  } else mocks.render.mockRejectedValueOnce(new Error('boom'));
  return {};
}

let style: HTMLStyleElement;

beforeEach(() => {
  mocks.initialize.mockReset();
  mocks.parse.mockReset();
  mocks.render.mockReset();
  mocks.bindFunctions.mockReset();
  mocks.getDiagramFromText.mockReset();
  mocks.setAccTitle.mockReset();
  mocks.setAccDescription.mockReset();
  mocks.parse.mockResolvedValue({ diagramType: 'flowchart-v2', config: {} });
  mocks.render.mockResolvedValue(drawn());
  mocks.getDiagramFromText.mockResolvedValue({
    db: { setAccTitle: mocks.setAccTitle, setAccDescription: mocks.setAccDescription },
  });
  answer = () => ({ kind: 'drawn', svg: SVG });
  client = stubClient();
  style = document.createElement('style');
  style.textContent = THEME_CSS;
  document.head.append(style);
});

afterEach(async () => {
  cleanup();
  // A test that ends early with fake timers on can leave a queued job waiting on one of them.
  if (vi.isFakeTimers()) await vi.runAllTimersAsync();
  vi.useRealTimers();
  await idle();
  style.remove();
  document.documentElement.removeAttribute('data-theme');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MermaidDiagram: where it draws (AC-7)', () => {
  it('without a MermaidSandbox, shows its source and why, calls onError, and draws nothing', async () => {
    const onError = vi.fn();
    const { container } = render(<MermaidDiagram chart={CHART} onError={onError} />);
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    const message = within(figure!).getByText(MESSAGES.setup, { selector: 'p' });
    expect(message).toBeVisible();
    expect(figure!.querySelector('pre')).toHaveTextContent(CHART);
    await expectStatus(MESSAGES.setup);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('setup', 'no-provider');
    expect(hostOf(areaOf(figure!)).shadowRoot).toBeNull();
    expect(mocks.parse).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
  });

  it('under a MermaidSandbox, sends the diagram to its frame client', async () => {
    render(sandboxed(<MermaidDiagram chart={CHART} />));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(requests().map((request) => request.chart)).toEqual([CHART]);
    expect(mocks.render).not.toHaveBeenCalled();
  });

  it('with loadMermaid, draws in the page, even under a MermaidSandbox', async () => {
    render(sandboxed(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), CHART);
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('with loadMermaid, refuses text the check refuses before loadMermaid is called', async () => {
    const load = freshLoader();
    const onError = vi.fn();
    const chart = 'flowchart TD\n  A@{ img: "https://example.invalid/a.png", label: "A" }';
    render(sandboxed(<MermaidDiagram chart={chart} loadMermaid={load} onError={onError} />));
    await expectStatus(MESSAGES.blocked);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('does not draw again when it is given a new loadMermaid function', async () => {
    const view = render(<MermaidDiagram chart={CHART} loadMermaid={() => loadMermaid()} />);
    await screen.findByRole('img', { name: 'Release flow' });
    view.rerender(<MermaidDiagram chart={CHART} loadMermaid={() => loadMermaid()} />);
    await wait(50);
    await act(() => idle());
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: 'Release flow' })).toBeInTheDocument();
  });

  it('takes a loader of the published mermaid module, or of Mermaid itself', () => {
    type Loader = NonNullable<MermaidDiagramProps['loadMermaid']>;
    expectTypeOf(() => import('mermaid')).toExtend<Loader>();
    expectTypeOf(async () => (await import('mermaid')).default).toExtend<Loader>();
  });
});

describe('MermaidDiagram: drawing in the page (AC-21)', () => {
  it('parses, sets Mermaid up, then draws, with no await between the last two', async () => {
    let renderCallsSeenAfterInitialize = -1;
    mocks.initialize.mockImplementation(() => {
      queueMicrotask(() => {
        renderCallsSeenAfterInitialize = mocks.render.mock.calls.length;
      });
    });
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    const [parse = 0] = mocks.parse.mock.invocationCallOrder;
    const [initialize = 0] = mocks.initialize.mock.invocationCallOrder;
    const [draw = 0] = mocks.render.mock.invocationCallOrder;
    expect(parse).toBeLessThan(initialize);
    expect(initialize).toBeLessThan(draw);
    expect(renderCallsSeenAfterInitialize).toBe(1);
  });

  it("clears Mermaid's accessible title and description before each draw", async () => {
    // Mermaid keeps both in one store; a C4 diagram does not clear it, so without this it took
    // the title of the diagram drawn before it.
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.getDiagramFromText).toHaveBeenCalledWith(CHART);
    expect(mocks.setAccTitle).toHaveBeenCalledWith('');
    expect(mocks.setAccDescription).toHaveBeenCalledWith('');
    const [title = Infinity] = mocks.setAccTitle.mock.invocationCallOrder;
    const [description = Infinity] = mocks.setAccDescription.mock.invocationCallOrder;
    const [initialize = 0] = mocks.initialize.mock.invocationCallOrder;
    expect(title).toBeLessThan(initialize);
    expect(description).toBeLessThan(initialize);
  });

  it('still draws when Mermaid cannot read the text to clear the title', async () => {
    mocks.getDiagramFromText.mockRejectedValueOnce(new Error('cannot'));
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });

  it('draws two diagrams one at a time', async () => {
    let inFlight = 0;
    let peak = 0;
    mocks.render.mockImplementation(async () => {
      inFlight++;
      peak = Math.max(peak, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 10));
      inFlight--;
      return drawn();
    });
    render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
        <MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />
      </>,
    );
    await waitFor(() =>
      expect(screen.getAllByRole('img', { name: 'Release flow' })).toHaveLength(2),
    );
    expect(mocks.render).toHaveBeenCalledTimes(2);
    expect(peak).toBe(1);
    const calls = (['parse', 'initialize', 'render'] as const)
      .flatMap((name) => mocks[name].mock.invocationCallOrder.map((order) => ({ name, order })))
      .sort((a, b) => a.order - b.order)
      .map((call) => call.name);
    expect(calls).toEqual(['parse', 'initialize', 'render', 'parse', 'initialize', 'render']);
  });

  it("gives Mermaid the colours of the page's theme, as hex", async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    const variables = themeVariables(configs()[0]);
    expect(variables).toMatchObject({
      background: '#fbfbfa',
      primaryColor: '#ffffff',
      darkMode: false,
    });
    for (const [key, value] of Object.entries(variables)) {
      if (key === 'darkMode' || key === 'fontFamily') continue;
      expect(value, key).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('gives Mermaid the colours of the data-theme scope it sits in', async () => {
    render(
      <div data-theme="dark">
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
      </div>,
    );
    await screen.findByRole('img', { name: 'Release flow' });
    expect(themeVariables(configs()[0])).toMatchObject({ background: '#0a0a0b', darkMode: true });
  });

  it('draws again in the new colours when a data-theme attribute changes them', async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    document.documentElement.setAttribute('data-theme', 'dark');
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    await act(() => idle());
    expect(themeVariables(configs()[1])).toMatchObject({ background: '#0a0a0b', darkMode: true });
    expect(screen.getByRole('img', { name: 'Release flow' })).toBeInTheDocument();
  });

  it('does not draw again when a data-theme attribute leaves the colours as they were', async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    document.documentElement.setAttribute('data-theme', 'light');
    await wait(50);
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });

  it('draws again when the system colour scheme changes the colours', async () => {
    let onChange: (() => void) | undefined;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: (_type: string, listener: () => void) => {
          onChange = listener;
        },
        removeEventListener: vi.fn(),
      })),
    );
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(onChange).toBeDefined();
    style.textContent = `:root { ${declarations(DARK)} font-family: Inter, sans-serif; }`;
    act(() => onChange?.());
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    await act(() => idle());
    expect(themeVariables(configs()[1]).background).toBe('#0a0a0b');
  });

  it('uses dagre by default and elk when asked', async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    cleanup();
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} layout="elk" />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    expect(configs().map((config) => config.layout)).toEqual(['dagre', 'elk']);
  });

  it('loads nothing on the server, and loads Mermaid once mounted', async () => {
    const load = freshLoader();
    const html = renderToString(<MermaidDiagram chart={CHART} loadMermaid={load} />);
    expect(html).toContain('Reading your world.');
    expect(html).toContain('data-state="loading"');
    expect(load).not.toHaveBeenCalled();
    expect(mocks.initialize).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
    render(<MermaidDiagram chart={CHART} loadMermaid={load} />);
    await waitFor(() => expect(load).toHaveBeenCalled());
  });

  it('turns startOnLoad off as soon as Mermaid is loaded', async () => {
    const own: MermaidLike = { ...mermaid, startOnLoad: true };
    render(<MermaidDiagram chart={CHART} loadMermaid={() => Promise.resolve(own)} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(own.startOnLoad).toBe(false);
  });

  it('removes the element Mermaid left behind when its draw fails', async () => {
    const left: (HTMLElement | null)[] = [];
    mocks.render.mockImplementationOnce(async (id: string) => {
      const element = document.createElement('div');
      element.id = `d${id}`;
      document.body.append(element);
      left.push(document.getElementById(`d${id}`));
      throw new Error('boom');
    });
    const { container } = render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    const id = mocks.render.mock.calls[0]?.[0] as string;
    expect(left).toHaveLength(1);
    expect(left[0]).toBeInstanceOf(HTMLElement);
    expect(document.getElementById(`d${id}`)).toBeNull();
  });

  it('gives every draw a new id Mermaid accepts', async () => {
    render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
        <MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />
      </>,
    );
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    const ids = mocks.render.mock.calls.map((call) => call[0] as string);
    for (const id of ids) expect(id).toMatch(/^ship-mermaid-\d+$/);
    expect(new Set(ids).size).toBe(2);
  });

  it('skips a diagram unmounted while it waits', async () => {
    const first = held();
    mocks.render.mockImplementationOnce(() => first.promise);
    const error = vi.spyOn(console, 'error');
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    const second = render(<MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    second.unmount();
    await settle(() => first.release());
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('img', { name: 'Release flow' })).toBeInTheDocument();
    expect(error).not.toHaveBeenCalled();
  });

  it('writes nothing for a diagram unmounted while it draws', async () => {
    const first = held();
    mocks.render.mockImplementationOnce(() => first.promise);
    const error = vi.spyOn(console, 'error');
    const view = render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    const host = hostOf(areaOf(figures(view.container)[0]!));
    view.unmount();
    await settle(() => first.release());
    expect(host.shadowRoot).toBeNull();
    expect(document.querySelector('svg')).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it('draws only the new text of a diagram changed while it waits', async () => {
    const first = held();
    mocks.render.mockImplementationOnce(() => first.promise);
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    const second = render(<MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    second.rerender(<MermaidDiagram chart="flowchart TD; E-->F" loadMermaid={loadMermaid} />);
    await settle(() => first.release());
    expect(mocks.render.mock.calls.map((call) => call[1])).toEqual([CHART, 'flowchart TD; E-->F']);
  });
});

describe.each(PATHS)('MermaidDiagram drawn on the %s path: what it shows (AC-22)', (path) => {
  it('shows a skeleton, then the diagram named and described by its SVG', async () => {
    const { container } = render(diagram(path, { chart: CHART }));
    const [figure] = figures(container);
    expect(screen.getByRole('status', { name: 'Reading your world.' })).toBeInTheDocument();
    expect(figure).toHaveAttribute('data-state', 'loading');
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(figure).toHaveAttribute('data-state', 'ready');
    expect(screen.queryByRole('status', { name: 'Reading your world.' })).toBeNull();
    expect(image).toHaveAccessibleDescription('How a release moves');
  });

  it('is named by label, then "Diagram", when the SVG has no title', async () => {
    answerWith(path, '<svg viewBox="0 0 10 10"><g><rect/></g></svg>');
    render(diagram(path, { chart: CHART, label: 'Release' }));
    const named = await screen.findByRole('img', { name: 'Release' });
    expect(named).not.toHaveAttribute('aria-describedby');
    cleanup();
    await idle();
    render(diagram(path, { chart: CHART }));
    const unnamed = await screen.findByRole('img', { name: 'Diagram' });
    expect(unnamed).not.toHaveAttribute('aria-describedby');
  });

  it('holds the source under "Show source"', async () => {
    render(diagram(path, { chart: CHART }));
    await screen.findByRole('img', { name: 'Release flow' });
    const summary = screen.getByText('Show source');
    expect(summary.tagName).toBe('SUMMARY');
    const details = summary.closest('details');
    expect(details?.querySelector('pre')).toHaveTextContent(CHART);
  });

  it('keeps the size of a wide diagram, so it scrolls', async () => {
    render(diagram(path, { chart: CHART }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const svg = drawingOf(image).querySelector('svg');
    expect(svg).toHaveAttribute('width', '416');
    expect(svg).toHaveAttribute('height', '442');
    expect(svg?.style.maxWidth).toBe('none');
    expect(image).toHaveClass('overflow-x-auto');
  });

  it('marks the host with data-fit only when fit is set', async () => {
    const { rerender } = render(diagram(path, { chart: CHART }));
    const host = hostOf(await screen.findByRole('img', { name: 'Release flow' }));
    expect(host).not.toHaveAttribute('data-fit');
    rerender(diagram(path, { chart: CHART, fit: true }));
    expect(host).toHaveAttribute('data-fit');
    rerender(diagram(path, { chart: CHART, fit: false }));
    expect(host).not.toHaveAttribute('data-fit');
  });

  it('does not draw again when fit is switched', async () => {
    const { rerender } = render(diagram(path, { chart: CHART }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const svg = drawingOf(image).querySelector('svg');
    rerender(diagram(path, { chart: CHART, fit: true }));
    await wait(20);
    expect(hostOf(image)).toHaveAttribute('data-fit');
    expect(drawingOf(image).querySelector('svg')).toBe(svg);
    expect(path === 'page' ? mocks.render : client.draw).toHaveBeenCalledTimes(1);
  });

  it('gives a drawing with a viewBox its natural width, for fit to shrink it from', async () => {
    render(diagram(path, { chart: CHART, fit: true }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const svg = drawingOf(image).querySelector('svg');
    expect(svg).toHaveAttribute('data-sized');
    expect(svg?.style.getPropertyValue('--ship-mermaid-width')).toBe('416px');
    expect(svg?.style.maxWidth).toBe('none');
    // The rule reaches only a drawing whose natural width is known.
    expect(drawingOf(image).querySelector('style')?.textContent).toContain(
      ':host([data-fit]) > svg[data-sized] {',
    );
  });

  it.each([
    ['no viewBox', '<svg width="120" height="40"><title>Release flow</title><g/></svg>'],
    [
      'a viewBox with no width',
      '<svg viewBox="0 0 0 40" width="120" height="40"><title>Release flow</title><g/></svg>',
    ],
  ])('leaves a drawing with %s at its own size, even with fit', async (_name, svgText) => {
    answerWith(path, svgText);
    render(diagram(path, { chart: CHART, fit: true }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const svg = drawingOf(image).querySelector('svg');
    expect(svg).not.toHaveAttribute('data-sized');
    expect(svg?.style.getPropertyValue('--ship-mermaid-width')).toBe('');
    expect(svg).toHaveAttribute('width', '120');
  });

  it.each([
    ['load', undefined],
    ['parse', 'Parse error on line 2'],
    ['draw', undefined],
  ] as const)('shows the source and why when the %s step fails', async (reason, detail) => {
    const props = failAt(path, reason);
    const onError = vi.fn();
    const { container } = render(diagram(path, { chart: CHART, onError, ...props }));
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    const message = within(figure!).getByText(MESSAGES[reason], { selector: 'p' });
    expect(message).toBeVisible();
    expect(message).not.toHaveAttribute('role');
    const source = figure!.querySelector('pre');
    expect(source).toHaveTextContent(CHART);
    expect(source?.closest('details')).toBeNull();
    expect(screen.queryByRole('img')).toBeNull();
    await expectStatus(MESSAGES[reason]);
    expect(document.body.textContent).not.toContain('caret');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(reason, detail);
    if (reason === 'load') expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it('shows nothing for a blank chart and loads nothing', async () => {
    const load = freshLoader();
    const { container } = render(
      path === 'page'
        ? diagram(path, { chart: '  \n ', loadMermaid: load })
        : diagram(path, { chart: '  \n ' }),
    );
    const [figure] = figures(container);
    expect(figure).toHaveAttribute('data-state', 'empty');
    await wait(150);
    expect(screen.getAllByRole('status').map((el) => el.textContent)).toEqual(['']);
    expect(screen.queryByRole('status', { name: 'Reading your world.' })).toBeNull();
    expect(figure?.querySelector('details, pre, p')).toBeNull();
    expect(load).not.toHaveBeenCalled();
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('calls onError for no diagram that draws', async () => {
    const onError = vi.fn();
    render(diagram(path, { chart: CHART, onError }));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(onError).not.toHaveBeenCalled();
  });

  it('takes its too-long message from labels', async () => {
    const chart = `flowchart TD\n%% ${'x'.repeat(50_000)}`;
    render(diagram(path, { chart, labels: { tooLong: 'Too long to draw.' } }));
    await expectStatus('Too long to draw.');
  });

  it('keeps the diagram area focusable, so a wide diagram can be scrolled from the keyboard', async () => {
    render(diagram(path, { chart: CHART }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(image).toHaveAttribute('tabindex', '0');
  });

  it("gives the diagram area the theme's text colour, so forced colours do not reach its labels", async () => {
    render(diagram(path, { chart: CHART }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    // The drawing keeps its own colours in forced colours; a label that inherits its colour must
    // inherit the theme's, which Mermaid draws the text in, not the system's.
    expect(image).toHaveClass('forced-color-adjust-none');
    expect(image).toHaveClass('text-text');
    expect(image).toHaveClass('[&_foreignObject]:forced-color-adjust-none');
    // Labels are HTML inside a `foreignObject`, where the browser turns forced colours back on
    // (seen in Chrome: black labels on a dark node). The page's CSS does not reach into the
    // shadow root, so the shadow root's own style says it for that element.
    expect(drawingOf(image).querySelector('style')?.textContent).toContain(
      'svg, foreignObject { forced-color-adjust: none; }',
    );
  });

  it('makes the element the SVG is written into inert, so nothing in a label takes focus', async () => {
    render(diagram(path, { chart: CHART }));
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const host = hostOf(image);
    expect(drawingOf(image).querySelector('svg')).not.toBeNull();
    expect(host).toHaveAttribute('aria-hidden', 'true');
    expect(host).toHaveAttribute('inert');
    expect(image).not.toHaveAttribute('inert');
  });

  it('has no accessibility violation when ready', async () => {
    const { container } = render(diagram(path, { chart: CHART }));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violation when failed', async () => {
    const props = failAt(path, 'draw');
    const { container } = render(diagram(path, { chart: CHART, ...props }));
    await expectStatus(MESSAGES.draw);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('MermaidDiagram: limits of a draw in the page (AC-22)', () => {
  // A stalled load, and a failed one tried again, are tested in `loader.test.tsx`.

  it('fails as "could not be drawn" when a draw never settles, and the queue moves on', async () => {
    vi.useFakeTimers();
    mocks.render.mockReturnValueOnce(new Promise(() => {}));
    const onError = vi.fn();
    const { container } = render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} onError={onError} />
        <MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />
      </>,
    );
    const [first, second] = figures(container);
    await act(() => vi.advanceTimersByTimeAsync(19_000));
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(first).toHaveAttribute('data-state', 'loading');
    expect(second).toHaveAttribute('data-state', 'loading');
    await act(() => vi.advanceTimersByTimeAsync(1_000));
    expect(first).toHaveAttribute('data-state', 'failed');
    expect(within(first!).getByText(MESSAGES.draw, { selector: 'p' })).toBeVisible();
    expect(first!.querySelector('pre')).toHaveTextContent(CHART);
    expect(onError).toHaveBeenCalledWith('draw', undefined);
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(second).toHaveAttribute('data-state', 'ready');
    expect(mocks.render.mock.calls.map((call) => call[1])).toEqual([CHART, OTHER]);
  });

  it('fails as "could not be drawn" when parsing never settles, and does nothing when it does', async () => {
    vi.useFakeTimers();
    let release: (value: unknown) => void = () => undefined;
    mocks.parse.mockReturnValueOnce(
      new Promise((resolve) => {
        release = resolve;
      }),
    );
    const { container } = render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
        <MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />
      </>,
    );
    const [first, second] = figures(container);
    await act(() => vi.advanceTimersByTimeAsync(19_999));
    expect(first).toHaveAttribute('data-state', 'loading');
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(first).toHaveAttribute('data-state', 'failed');
    expect(within(first!).getByText(MESSAGES.draw, { selector: 'p' })).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(second).toHaveAttribute('data-state', 'ready');
    // The first parse settles at last: the draw it belonged to sets nothing and draws nothing.
    await act(async () => {
      release({ diagramType: 'flowchart-v2', config: {} });
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(mocks.initialize).toHaveBeenCalledTimes(1);
    expect(mocks.render.mock.calls.map((call) => call[1])).toEqual([OTHER]);
    expect(first).toHaveAttribute('data-state', 'failed');
  });

  it('refuses text over 50,000 characters before anything else, even with allowImages', async () => {
    const load = freshLoader();
    const onError = vi.fn();
    const chart = `flowchart TD\n  A-->B\n%% ${'x'.repeat(50_000)}`;
    const { container } = render(
      <MermaidDiagram chart={chart} loadMermaid={load} onError={onError} allowImages />,
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.tooLong, { selector: 'p' })).toBeVisible();
    expect(figure!.querySelector('pre')?.textContent).toBe(chart);
    await expectStatus(MESSAGES.tooLong);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
  });

  it('shows the too-long message, not the refusal, for long text the check would refuse too', async () => {
    const load = freshLoader();
    const onError = vi.fn();
    const chart = `flowchart TD\n  A\n  style A fill:url(https://example.invalid/a.png)\n%% ${'x'.repeat(50_000)}`;
    // The check before drawing refuses this text too, so only the order of the two checks
    // decides which message is shown.
    expect(asksForImage(chart)).toBe(true);
    const { container } = render(
      <MermaidDiagram chart={chart} loadMermaid={load} onError={onError} />,
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.tooLong, { selector: 'p' })).toBeVisible();
    expect(within(figure!).queryByText(MESSAGES.blocked)).toBeNull();
    await expectStatus(MESSAGES.tooLong);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
  });

  it('draws text of exactly 50,000 characters', async () => {
    const chart = 'flowchart TD; A-->B\n%% '.padEnd(50_000, 'x');
    expect(chart).toHaveLength(50_000);
    render(<MermaidDiagram chart={chart} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('answers a 400,000-character text in under 200 ms, without loading Mermaid', async () => {
    const load = freshLoader();
    const start = performance.now();
    const outcome = await drawDiagram({
      chart: 'style '.repeat(400_000 / 6 + 1),
      layout: 'dagre',
      allowImages: false,
      loadMermaid: load,
      area: () => null,
      host: () => null,
      isCurrent: () => true,
    });
    expect(performance.now() - start).toBeLessThan(200);
    expect(outcome).toEqual({ kind: 'failed', reason: 'tooLong' });
    expect(load).not.toHaveBeenCalled();
  });

  it('fails as "could not be drawn", and never rejects, when a step before the draw throws', async () => {
    const outcome = await drawDiagram({
      chart: CHART,
      layout: 'dagre',
      allowImages: false,
      loadMermaid,
      area: () => {
        throw new Error('no area');
      },
      host: () => null,
      isCurrent: () => true,
    });
    expect(outcome).toEqual({ kind: 'failed', reason: 'draw' });
  });

  it('withTimeout rejects after its limit, resolves with the value, and leaves no timer', async () => {
    vi.useFakeTimers();
    let outcome = 'pending';
    withTimeout(new Promise(() => {}), 3_000).then(
      () => {
        outcome = 'resolved';
      },
      () => {
        outcome = 'rejected';
      },
    );
    await vi.advanceTimersByTimeAsync(2_999);
    expect(outcome).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toBe('rejected');
    expect(vi.getTimerCount()).toBe(0);

    await expect(withTimeout(Promise.resolve('value'), 3_000)).resolves.toBe('value');
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('MermaidDiagram: the shadow root (AC-8)', () => {
  const STYLED =
    '<svg viewBox="0 0 10 10"><title>Release flow</title><style>:host { position: fixed; inset: 0 } #d .node { fill: red } :host-context(body) svg { opacity: 0 }</style><g><rect class="node"/></g></svg>';

  it.each(PATHS)(
    'on the %s path, writes the drawing and its style into the host’s shadow root, and nothing into the host',
    async (path) => {
      answerWith(path, STYLED);
      render(diagram(path, { chart: CHART }));
      const area = await screen.findByRole('img', { name: 'Release flow' });
      const host = hostOf(area);
      expect(host.childNodes).toHaveLength(0);
      const [own, svg, ...rest] = [...drawingOf(area).children];
      expect(rest).toEqual([]);
      expect(own?.localName).toBe('style');
      expect(own?.textContent).toBe(
        ':host { all: initial; display: block; color: inherit; } svg { display: block; } svg, foreignObject { forced-color-adjust: none; } ' +
          ':host([data-fit]) > svg[data-sized] { width: 100%; height: auto; min-width: calc(var(--ship-mermaid-width) * 0.625); max-width: var(--ship-mermaid-width) !important; }',
      );
      expect(svg?.localName).toBe('svg');
      const css = svg?.querySelector('style')?.textContent ?? '';
      expect(css).toContain('#d .node { fill: red }');
      expect(css).not.toMatch(/:host/i);
    },
  );

  it.each(PATHS)(
    'on the %s path, gives the scrolling area paint containment, and the host none',
    async (path) => {
      render(diagram(path, { chart: CHART }));
      const area = await screen.findByRole('img', { name: 'Release flow' });
      expect(area.style.contain).toBe('paint');
      expect(hostOf(area).style.contain).toBe('');
      expect(hostOf(area)).not.toHaveAttribute('style');
    },
  );

  it.each(PATHS)(
    'on the %s path, empties the shadow root when a draw after a drawing fails',
    async (path) => {
      const view = render(diagram(path, { chart: CHART }));
      const area = await screen.findByRole('img', { name: 'Release flow' });
      expect(drawingOf(area).querySelector('svg')).not.toBeNull();
      failAt(path, 'draw');
      view.rerender(diagram(path, { chart: OTHER }));
      const [figure] = figures(view.container);
      await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
      expect(drawingOf(area).childNodes).toHaveLength(0);
    },
  );

  it('empties the shadow root when a draw in the sandbox after a drawing is refused as too long', async () => {
    const view = render(sandboxed(<MermaidDiagram chart={CHART} />));
    const area = await screen.findByRole('img', { name: 'Release flow' });
    view.rerender(sandboxed(<MermaidDiagram chart={CHART.padEnd(50_001, ' ')} />));
    await expectStatus(MESSAGES.tooLong);
    expect(drawingOf(area).childNodes).toHaveLength(0);
  });
});

describe('MermaidDiagram: drawing in the sandbox (AC-9)', () => {
  it("sends the area's colours, the system font and the page's width", async () => {
    vi.spyOn(document.body, 'clientWidth', 'get').mockReturnValue(1024);
    render(
      sandboxed(
        <div data-theme="dark">
          <MermaidDiagram chart={CHART} />
        </div>,
      ),
    );
    await screen.findByRole('img', { name: 'Release flow' });
    expect(requests()).toHaveLength(1);
    expect(requests()[0]).toMatchObject({
      chart: CHART,
      layout: 'dagre',
      width: 1024,
      palette: { colors: DARK, fontFamily: SYSTEM_FONT },
    });
  });

  it('draws again when a data-theme change changes the colours, and not when it leaves them', async () => {
    render(sandboxed(<MermaidDiagram chart={CHART} />));
    await screen.findByRole('img', { name: 'Release flow' });
    // The palette sent names the system font, not the area's; the colours alone decide.
    document.documentElement.setAttribute('data-theme', 'light');
    await wait(50);
    expect(client.draw).toHaveBeenCalledTimes(1);
    document.documentElement.setAttribute('data-theme', 'dark');
    await waitFor(() => expect(client.draw).toHaveBeenCalledTimes(2));
    expect(requests()[1]?.palette.colors).toEqual(DARK);
    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Release flow' })).toBeInTheDocument(),
    );
  });

  it.each([
    [
      'a gantt chart with a task "Optimise image(s)"',
      ['gantt', '  title Release', '  section Build', '  Optimise image(s) :a1, 2024-01-01, 1d'],
    ],
    [
      'a sequence diagram whose properties statement gives an actor an icon',
      [
        'sequenceDiagram',
        '  participant Alice',
        '  properties Alice: {"icon": "https://example.invalid/icon.png"}',
      ],
    ],
  ])('draws %s, which the check in the page refuses', async (_name, lines) => {
    const chart = lines.join('\n');
    expect(asksForImage(chart)).toBe(true);
    const onError = vi.fn();
    const { container } = render(sandboxed(<MermaidDiagram chart={chart} onError={onError} />));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(figures(container)[0]).toHaveAttribute('data-state', 'ready');
    expect(requests().map((request) => request.chart)).toEqual([chart]);
    expect(onError).not.toHaveBeenCalled();
  });

  it('keeps no image address with allowImages, which has no effect in the sandbox', async () => {
    answer = () => ({
      kind: 'drawn',
      svg: '<svg viewBox="0 0 10 10"><title>Release flow</title><image href="https://example.invalid/a.png" width="10" height="10"/></svg>',
    });
    const chart = 'flowchart TD\n  A@{ img: "https://example.invalid/a.png", label: "A" }';
    render(sandboxed(<MermaidDiagram chart={chart} allowImages />));
    const area = await screen.findByRole('img', { name: 'Release flow' });
    const image = drawingOf(area).querySelector('image');
    expect(image).not.toBeNull();
    expect(image?.hasAttribute('href')).toBe(false);
    expect(drawingOf(area).innerHTML).not.toContain('example.invalid');
  });

  it("cleans the frame's answer before it is written", async () => {
    answer = () => ({
      kind: 'drawn',
      svg:
        '<svg viewBox="0 0 10 10" onload="window.__probe = 1"><title>Release flow</title>' +
        '<style>@import url(http://x/b.css); .n{fill:url(http://x/c.png)}</style>' +
        '<a href="https://example.invalid/x"><text>Docs</text></a>' +
        '<rect class="n" style="fill: url(http://x/d.png)"/></svg>',
    });
    render(sandboxed(<MermaidDiagram chart={CHART} />));
    const area = await screen.findByRole('img', { name: 'Release flow' });
    const drawing = drawingOf(area);
    const markup = drawing.innerHTML;
    expect(markup).not.toMatch(/@import|http:\/\/x|example\.invalid|onload/i);
    expect(drawing.querySelector('a')).toBeNull();
    expect(drawing.querySelector('[onload]')).toBeNull();
    expect(drawing.querySelector('svg style')?.textContent).toContain('.n{fill:none}');
    expect(drawing.querySelector('rect')?.getAttribute('style')).not.toContain('url(');
    expect(drawing.textContent).toContain('Docs');
  });

  it('sends neither a blank chart nor one over 50,000 characters, which fails as too long', async () => {
    const onError = vi.fn();
    const long = 'flowchart TD; A-->B\n%% '.padEnd(50_001, 'x');
    const { container } = render(
      sandboxed(
        <>
          <MermaidDiagram chart={'  \n '} />
          <MermaidDiagram chart={long} onError={onError} />
        </>,
      ),
    );
    const [blank, tooLong] = figures(container);
    await waitFor(() => expect(tooLong).toHaveAttribute('data-state', 'failed'));
    expect(within(tooLong!).getByText(MESSAGES.tooLong, { selector: 'p' })).toBeVisible();
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(blank).toHaveAttribute('data-state', 'empty');
    await wait(20);
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('makes no frame when rendered on the server', () => {
    const html = renderToString(
      <MermaidSandbox src="/mermaid-frame/frame.html">
        <MermaidDiagram chart={CHART} />
      </MermaidSandbox>,
    );
    expect(html).toContain('data-state="loading"');
    expect(html).not.toContain('<iframe');
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('draws again a diagram that failed waiting for its frame, once the frame says it is ready', async () => {
    const answers = vi
      .fn<(request: FrameDrawRequest) => FrameDrawOutcome>()
      .mockReturnValueOnce({ kind: 'failed', reason: 'load' })
      .mockReturnValue({ kind: 'drawn', svg: SVG });
    answer = answers;
    const onError = vi.fn();
    const { container } = render(sandboxed(<MermaidDiagram chart={CHART} onError={onError} />));
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.load, { selector: 'p' })).toBeVisible();
    expect(onError).toHaveBeenCalledWith('load', undefined);
    await waitFor(() => expect(client.listeners.size).toBe(1));
    act(() => client.readyLate());
    await screen.findByRole('img', { name: 'Release flow' });
    expect(client.draw).toHaveBeenCalledTimes(2);
    // Drawn, it no longer listens.
    expect(client.listeners.size).toBe(0);
  });

  it('draws again when its frame says it is ready after the failure is reported, before it is shown', async () => {
    answer = vi
      .fn<(request: FrameDrawRequest) => FrameDrawOutcome>()
      .mockReturnValueOnce({ kind: 'failed', reason: 'load' })
      .mockReturnValue({ kind: 'drawn', svg: SVG });
    // The frame's `ready` comes as `onError` hears of the failure, before React has shown it and
    // run the effects that follow.
    const onError = vi.fn((reason: string) => {
      if (reason === 'load') client.readyLate();
    });
    render(sandboxed(<MermaidDiagram chart={CHART} onError={onError} />));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(client.draw).toHaveBeenCalledTimes(2);
    expect(client.listeners.size).toBe(0);
  });

  it('draws again when its frame says it is ready while the draw that fails is on its way', async () => {
    let fail: (outcome: FrameDrawOutcome) => void = () => undefined;
    answer = vi
      .fn<(request: FrameDrawRequest) => FrameDrawOutcome | Promise<FrameDrawOutcome>>()
      .mockReturnValueOnce(
        new Promise<FrameDrawOutcome>((resolve) => {
          fail = resolve;
        }),
      )
      .mockReturnValue({ kind: 'drawn', svg: SVG });
    render(sandboxed(<MermaidDiagram chart={CHART} />));
    await waitFor(() => expect(client.draw).toHaveBeenCalledTimes(1));
    act(() => client.readyLate());
    await act(async () => fail({ kind: 'failed', reason: 'load' }));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(client.draw).toHaveBeenCalledTimes(2);
  });

  it('stops listening for its frame when it unmounts', async () => {
    answer = () => ({ kind: 'failed', reason: 'load' });
    const view = render(sandboxed(<MermaidDiagram chart={CHART} />));
    await waitFor(() => expect(client.listeners.size).toBe(1));
    view.unmount();
    expect(client.listeners.size).toBe(0);
  });

  it('does not listen for its frame after any other outcome', async () => {
    answer = () => ({ kind: 'failed', reason: 'draw' });
    const { container } = render(sandboxed(<MermaidDiagram chart={CHART} />));
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(client.listeners.size).toBe(0);
  });

  it('draws in the sandbox while a draw in the page is held', async () => {
    const page = held();
    mocks.render.mockImplementationOnce(() => page.promise);
    const { container } = render(
      sandboxed(
        <>
          <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
          <MermaidDiagram chart={OTHER} />
        </>,
      ),
    );
    const [inPage, inFrame] = figures(container);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(inFrame).toHaveAttribute('data-state', 'ready'));
    expect(inPage).toHaveAttribute('data-state', 'loading');
    await settle(() => page.release());
    expect(inPage).toHaveAttribute('data-state', 'ready');
  });

  it('draws in the page while a draw in the sandbox is held', async () => {
    answer = () => new Promise<FrameDrawOutcome>(() => {});
    const { container } = render(
      sandboxed(
        <>
          <MermaidDiagram chart={OTHER} />
          <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />
        </>,
      ),
    );
    const [inFrame, inPage] = figures(container);
    await waitFor(() => expect(client.draw).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(inPage).toHaveAttribute('data-state', 'ready'));
    expect(inFrame).toHaveAttribute('data-state', 'loading');
  });

  it('fails layout="elk" at once, without reaching the frame', async () => {
    const onError = vi.fn();
    const { container } = render(
      sandboxed(<MermaidDiagram chart={CHART} layout="elk" onError={onError} />),
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.draw, { selector: 'p' })).toBeVisible();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('draw', 'elk-unavailable');
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('writes nothing from an answer that comes after its chart changed while it was drawing', async () => {
    const STALE =
      '<svg viewBox="0 0 10 10"><title>Stale flow</title><g><rect class="stale"/></g></svg>';
    const answers = new Map<string, (outcome: FrameDrawOutcome) => void>();
    answer = (request) =>
      new Promise<FrameDrawOutcome>((resolve) => {
        answers.set(request.chart, resolve);
      });
    const view = render(sandboxed(<MermaidDiagram chart={CHART} />));
    await waitFor(() => expect(client.draw).toHaveBeenCalledTimes(1));
    const area = areaOf(figures(view.container)[0]!);
    view.rerender(sandboxed(<MermaidDiagram chart={OTHER} />));
    await waitFor(() => expect(client.draw).toHaveBeenCalledTimes(2));

    // The answer to the chart it no longer shows comes first, as the frame client sends one draw
    // at a time.
    await act(async () => answers.get(CHART)?.({ kind: 'drawn', svg: STALE }));
    expect(hostOf(area).shadowRoot?.innerHTML ?? '').not.toContain('Stale flow');
    expect(figures(view.container)[0]).toHaveAttribute('data-state', 'loading');

    await act(async () => answers.get(OTHER)?.({ kind: 'drawn', svg: SVG }));
    await screen.findByRole('img', { name: 'Release flow' });
    expect(drawingOf(area).innerHTML).not.toContain('Stale flow');
  });

  it('shows the setup message for a frame from another build', async () => {
    answer = () => ({ kind: 'failed', reason: 'setup', detail: 'build-mismatch' });
    const onError = vi.fn();
    render(sandboxed(<MermaidDiagram chart={CHART} onError={onError} />));
    await expectStatus(MESSAGES.setup);
    expect(onError).toHaveBeenCalledWith('setup', 'build-mismatch');
  });

  it('draws a mermaid fence inside Markdown in the sandbox, and leaves a Mermaid fence as code', async () => {
    const fences = { mermaid: mermaidFence };
    render(
      sandboxed(<Markdown fences={fences}>{['```mermaid', CHART, '```'].join('\n')}</Markdown>),
    );
    await screen.findByRole('img', { name: 'Release flow' });
    expect(requests().map((request) => request.chart)).toEqual([CHART]);
    expect(mocks.render).not.toHaveBeenCalled();
    cleanup();
    render(
      sandboxed(<Markdown fences={fences}>{['```Mermaid', CHART, '```'].join('\n')}</Markdown>),
    );
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent(CHART);
    await wait(20);
    expect(client.draw).toHaveBeenCalledTimes(1);
  });

  it('draws a fence with the options given to createMermaidFence', async () => {
    const fences = {
      mermaid: createMermaidFence({ labels: { showSource: 'Voir la source' }, fit: true }),
    };
    render(
      sandboxed(<Markdown fences={fences}>{['```mermaid', CHART, '```'].join('\n')}</Markdown>),
    );
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(screen.getByText('Voir la source')).toBeInTheDocument();
    expect(hostOf(image)).toHaveAttribute('data-fit');
    expect(requests().map((request) => request.chart)).toEqual([CHART]);
  });

  it.each([
    [
      'an image shape',
      'flowchart TD\n  A@{ img: "https://example.invalid/fence.png", label: "A" }',
    ],
    [
      'a C4 style that loads from another host through an escape',
      [
        'C4Context',
        '  Person(a, "Alice")',
        '  System(b, "Sys")',
        '  Rel(a, b, "uses")',
        '  UpdateElementStyle(a, $bgColor="\\75rl(//example.invalid/c-bg.svg#a)")',
      ].join('\n'),
    ],
  ])(
    'sends a mermaid fence holding %s to the frame: the text check is for the page',
    async (_name, chart) => {
      expect(asksForImage(chart)).toBe(true);
      const fences = { mermaid: mermaidFence };
      render(
        sandboxed(<Markdown fences={fences}>{['```mermaid', chart, '```'].join('\n')}</Markdown>),
      );
      await screen.findByRole('img', { name: 'Release flow' });
      expect(requests().map((request) => request.chart)).toEqual([chart]);
      expect(mocks.render).not.toHaveBeenCalled();
    },
  );
});

describe('MermaidDiagram: what the text cannot do in the page (AC-23)', () => {
  it("sets every security setting, and locks Mermaid's own settings too", async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    const config = configs()[0] ?? {};
    expect(config).toMatchObject({
      securityLevel: 'strict',
      suppressErrorRendering: true,
      startOnLoad: false,
      theme: 'base',
      look: 'classic',
    });
    expect(config.secure).toEqual(
      expect.arrayContaining([
        'secure',
        'securityLevel',
        'startOnLoad',
        'maxTextSize',
        'suppressErrorRendering',
        'maxEdges',
        'theme',
        'themeVariables',
        'themeCSS',
        'fontFamily',
        'altFontFamily',
        'darkMode',
        'look',
        'layout',
        'htmlLabels',
        'handDrawnSeed',
        'dompurifyConfig',
        'elk',
        'layered',
        'flowchart',
        'sequence',
        'class',
        'state',
        'er',
        // Only the stand-in's `mermaidAPI.defaultConfig` names these three.
        'sankey',
        'journey',
        'c4',
      ]),
    );
    const purify = config.dompurifyConfig as { FORBID_TAGS: string[]; FORBID_ATTR: string[] };
    expect([...purify.FORBID_TAGS].sort()).toEqual(
      [
        'img',
        'image',
        'svg',
        'style',
        'iframe',
        'object',
        'embed',
        'video',
        'audio',
        'picture',
        'source',
        'a',
        'form',
        'input',
        'button',
        'textarea',
        'select',
        'option',
        'datalist',
        'track',
        'map',
        'area',
        'dialog',
        'details',
        'summary',
      ].sort(),
    );
    expect([...purify.FORBID_ATTR].sort()).toEqual(
      [
        'style',
        'src',
        'srcset',
        'href',
        'xlink:href',
        'background',
        'tabindex',
        'popover',
        'popovertarget',
        'usemap',
        'id',
        'name',
      ].sort(),
    );
  });

  const IMAGE_CHART = 'flowchart TD\n  A@{ img: "https://example.invalid/a.png", label: "A" }';

  it('refuses a chart that asks for an image, and draws it with allowImages', async () => {
    const load = freshLoader();
    const onError = vi.fn();
    const { container } = render(
      <MermaidDiagram chart={IMAGE_CHART} loadMermaid={load} onError={onError} />,
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.blocked, { selector: 'p' })).toBeVisible();
    expect(figure!.querySelector('pre')?.textContent).toBe(IMAGE_CHART);
    await expectStatus(MESSAGES.blocked);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();

    cleanup();
    await idle();
    render(<MermaidDiagram chart={IMAGE_CHART} loadMermaid={loadMermaid} allowImages />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), IMAGE_CHART);
  });

  it("keeps an image shape's address with allowImages", async () => {
    mocks.render.mockResolvedValue(
      drawn(
        '<svg viewBox="0 0 10 10"><title>Release flow</title><image href="https://example.invalid/a.png" width="10" height="10"/></svg>',
      ),
    );
    render(<MermaidDiagram chart={IMAGE_CHART} loadMermaid={loadMermaid} allowImages />);
    const area = await screen.findByRole('img', { name: 'Release flow' });
    expect(drawingOf(area).querySelector('image')?.getAttribute('href')).toBe(
      'https://example.invalid/a.png',
    );
  });

  const STYLE_CHART = [
    'stateDiagram-v2',
    '  [*] --> Still',
    '  classDef evil background-image:url(https://example.invalid/a.png)',
    '  class Still evil',
  ].join('\n');

  it('refuses a chart whose style loads from an address, and draws it with allowImages', async () => {
    const onError = vi.fn();
    const { container } = render(
      <MermaidDiagram chart={STYLE_CHART} loadMermaid={loadMermaid} onError={onError} />,
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.blocked, { selector: 'p' })).toBeVisible();
    expect(figure!.querySelector('pre')?.textContent).toBe(STYLE_CHART);
    await expectStatus(MESSAGES.blocked);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(mocks.initialize).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();

    cleanup();
    await idle();
    render(<MermaidDiagram chart={STYLE_CHART} loadMermaid={loadMermaid} allowImages />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.initialize).toHaveBeenCalledTimes(1);
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), STYLE_CHART);
  });

  it.each([
    [
      'a sequence diagram that gives an actor an icon',
      [
        'sequenceDiagram',
        '  participant Alice',
        '  properties Alice: {"icon": "https://example.invalid/icon.png"}',
      ].join('\n'),
    ],
    [
      'a style whose call name has a directive written inside it',
      [
        'stateDiagram-v2',
        '  [*] --> Still',
        '  classDef evil background-image:u%%{init: {}}%%rl(https://example.invalid/a.png)',
        '  class Still evil',
      ].join('\n'),
    ],
  ])('refuses %s before Mermaid is loaded, and draws it with allowImages', async (_name, chart) => {
    const load = freshLoader();
    const onError = vi.fn();
    const { container } = render(
      <MermaidDiagram chart={chart} loadMermaid={load} onError={onError} />,
    );
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.blocked, { selector: 'p' })).toBeVisible();
    expect(figure!.querySelector('pre')?.textContent).toBe(chart);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();

    cleanup();
    await idle();
    render(<MermaidDiagram chart={chart} loadMermaid={loadMermaid} allowImages />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('refuses a C4 style that loads from another host through an escape', async () => {
    // `\\75rl(` here is `\75rl(` in the text, which CSS reads as `url(`.
    const chart = [
      'C4Context',
      '  Person(a, "Alice")',
      '  System(b, "Sys")',
      '  Rel(a, b, "uses")',
      '  UpdateElementStyle(a, $bgColor="\\75rl(//example.invalid/c-bg.svg#a)")',
    ].join('\n');
    const load = freshLoader();
    render(<MermaidDiagram chart={chart} loadMermaid={load} />);
    await expectStatus(MESSAGES.blocked);
    const [figure] = figures(document.body);
    expect(figure).toHaveAttribute('data-state', 'failed');
    expect(figure!.querySelector('pre')?.textContent).toBe(chart);
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
  });

  it('draws an ordinary class diagram with a method named url', async () => {
    const chart = 'classDiagram\n  class Link {\n    +url(String) String\n  }';
    render(<MermaidDiagram chart={chart} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('never calls bindFunctions', async () => {
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(mocks.bindFunctions).not.toHaveBeenCalled();
  });

  it('cleans the SVG before it is written', async () => {
    mocks.render.mockResolvedValue(
      drawn(
        '<svg viewBox="0 0 10 10" xmlns:xlink="http://www.w3.org/1999/xlink"><title>Release flow</title><a xlink:href="https://example.invalid/x"><text>Docs</text></a><script>window.__probe = 1</script><g onclick="window.__probe = 1"><rect/></g></svg>',
      ),
    );
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const drawing = drawingOf(image);
    expect(drawing.querySelector('svg')).not.toBeNull();
    expect(drawing.querySelector('a')).toBeNull();
    expect(drawing.querySelector('script')).toBeNull();
    expect(drawing.querySelector('[onclick]')).toBeNull();
    expect(drawing.textContent).toContain('Docs');
  });
});
