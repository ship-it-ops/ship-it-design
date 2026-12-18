import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Markdown } from '../Markdown';

import { MermaidDiagram, mermaidFence } from './MermaidDiagram';
import { drawDiagram, idle, mermaidModule, withTimeout } from './render';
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
vi.mock('mermaid', () => ({
  default: {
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
  },
}));

const SVG =
  '<svg viewBox="0 0 416 442" width="100%" style="max-width: 416px"><title>Release flow</title><desc>How a release moves</desc><g><rect/></g></svg>';

const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';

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

/** Waits until a status region in the page reads `message`. */
async function expectStatus(message: string) {
  await waitFor(() =>
    expect(screen.getAllByRole('status').map((el) => el.textContent)).toContain(message),
  );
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

describe('MermaidDiagram: drawing (AC-21)', () => {
  it('parses, sets Mermaid up, then draws, with no await between the last two', async () => {
    let renderCallsSeenAfterInitialize = -1;
    mocks.initialize.mockImplementation(() => {
      queueMicrotask(() => {
        renderCallsSeenAfterInitialize = mocks.render.mock.calls.length;
      });
    });
    render(<MermaidDiagram chart={CHART} />);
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
    render(<MermaidDiagram chart={CHART} />);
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
    render(<MermaidDiagram chart={CHART} />);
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
        <MermaidDiagram chart={CHART} />
        <MermaidDiagram chart={OTHER} />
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
    render(<MermaidDiagram chart={CHART} />);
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
        <MermaidDiagram chart={CHART} />
      </div>,
    );
    await screen.findByRole('img', { name: 'Release flow' });
    expect(themeVariables(configs()[0])).toMatchObject({ background: '#0a0a0b', darkMode: true });
  });

  it('draws again in the new colours when a data-theme attribute changes them', async () => {
    render(<MermaidDiagram chart={CHART} />);
    await screen.findByRole('img', { name: 'Release flow' });
    document.documentElement.setAttribute('data-theme', 'dark');
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    await act(() => idle());
    expect(themeVariables(configs()[1])).toMatchObject({ background: '#0a0a0b', darkMode: true });
    expect(screen.getByRole('img', { name: 'Release flow' })).toBeInTheDocument();
  });

  it('does not draw again when a data-theme attribute leaves the colours as they were', async () => {
    render(<MermaidDiagram chart={CHART} />);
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
    render(<MermaidDiagram chart={CHART} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(onChange).toBeDefined();
    style.textContent = `:root { ${declarations(DARK)} font-family: Inter, sans-serif; }`;
    act(() => onChange?.());
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    await act(() => idle());
    expect(themeVariables(configs()[1]).background).toBe('#0a0a0b');
  });

  it('uses dagre by default and elk when asked', async () => {
    render(<MermaidDiagram chart={CHART} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    cleanup();
    render(<MermaidDiagram chart={CHART} layout="elk" />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(2));
    expect(configs().map((config) => config.layout)).toEqual(['dagre', 'elk']);
  });

  it('loads nothing on the server, and loads Mermaid once mounted', async () => {
    const load = vi.spyOn(mermaidModule, 'load');
    const html = renderToString(<MermaidDiagram chart={CHART} />);
    expect(html).toContain('Reading your world.');
    expect(html).toContain('data-state="loading"');
    expect(load).not.toHaveBeenCalled();
    expect(mocks.initialize).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
    render(<MermaidDiagram chart={CHART} />);
    await waitFor(() => expect(load).toHaveBeenCalled());
  });

  it('turns startOnLoad off as soon as Mermaid is imported', async () => {
    const { default: mermaid } = await import('mermaid');
    render(<MermaidDiagram chart={CHART} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mermaid.startOnLoad).toBe(false);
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
    const { container } = render(<MermaidDiagram chart={CHART} />);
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
        <MermaidDiagram chart={CHART} />
        <MermaidDiagram chart={OTHER} />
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
    render(<MermaidDiagram chart={CHART} />);
    const second = render(<MermaidDiagram chart={OTHER} />);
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
    const view = render(<MermaidDiagram chart={CHART} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    view.unmount();
    await settle(() => first.release());
    expect(document.querySelector('svg')).toBeNull();
    expect(error).not.toHaveBeenCalled();
  });

  it('draws only the new text of a diagram changed while it waits', async () => {
    const first = held();
    mocks.render.mockImplementationOnce(() => first.promise);
    render(<MermaidDiagram chart={CHART} />);
    const second = render(<MermaidDiagram chart={OTHER} />);
    await waitFor(() => expect(mocks.render).toHaveBeenCalledTimes(1));
    second.rerender(<MermaidDiagram chart="flowchart TD; E-->F" />);
    await settle(() => first.release());
    expect(mocks.render.mock.calls.map((call) => call[1])).toEqual([CHART, 'flowchart TD; E-->F']);
  });
});

describe('MermaidDiagram: what it shows (AC-22)', () => {
  it('shows a skeleton, then the diagram named and described by its SVG', async () => {
    const { container } = render(<MermaidDiagram chart={CHART} />);
    const [figure] = figures(container);
    expect(screen.getByRole('status', { name: 'Reading your world.' })).toBeInTheDocument();
    expect(figure).toHaveAttribute('data-state', 'loading');
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(figure).toHaveAttribute('data-state', 'ready');
    expect(screen.queryByRole('status', { name: 'Reading your world.' })).toBeNull();
    expect(image).toHaveAccessibleDescription('How a release moves');
  });

  it('is named by label, then "Diagram", when the SVG has no title', async () => {
    mocks.render.mockResolvedValue(drawn('<svg viewBox="0 0 10 10"><g><rect/></g></svg>'));
    render(<MermaidDiagram chart={CHART} label="Release" />);
    const named = await screen.findByRole('img', { name: 'Release' });
    expect(named).not.toHaveAttribute('aria-describedby');
    cleanup();
    await idle();
    render(<MermaidDiagram chart={CHART} />);
    const unnamed = await screen.findByRole('img', { name: 'Diagram' });
    expect(unnamed).not.toHaveAttribute('aria-describedby');
  });

  it('holds the source under "Show source"', async () => {
    render(<MermaidDiagram chart={CHART} />);
    await screen.findByRole('img', { name: 'Release flow' });
    const summary = screen.getByText('Show source');
    expect(summary.tagName).toBe('SUMMARY');
    const details = summary.closest('details');
    expect(details?.querySelector('pre')).toHaveTextContent(CHART);
  });

  it('keeps the size of a wide diagram, so it scrolls', async () => {
    render(<MermaidDiagram chart={CHART} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const svg = image.querySelector('svg');
    expect(svg).toHaveAttribute('width', '416');
    expect(svg).toHaveAttribute('height', '442');
    expect(svg?.style.maxWidth).toBe('none');
  });

  it.each([
    [
      'load',
      () => {
        vi.spyOn(mermaidModule, 'load').mockRejectedValueOnce(new Error('offline'));
      },
      undefined,
    ],
    [
      'parse',
      () => {
        mocks.parse
          .mockResolvedValueOnce(false)
          .mockRejectedValueOnce(new Error('Parse error on line 2:\n...caret art\n----^'));
      },
      'Parse error on line 2',
    ],
    [
      'draw',
      () => {
        mocks.render.mockRejectedValueOnce(new Error('boom'));
      },
      undefined,
    ],
  ] as const)('shows the source and why when the %s step fails', async (reason, fail, detail) => {
    fail();
    const onError = vi.fn();
    const { container } = render(<MermaidDiagram chart={CHART} onError={onError} />);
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
    const load = vi.spyOn(mermaidModule, 'load');
    const { container } = render(<MermaidDiagram chart={'  \n '} />);
    const [figure] = figures(container);
    expect(figure).toHaveAttribute('data-state', 'empty');
    await wait(150);
    expect(screen.getAllByRole('status').map((el) => el.textContent)).toEqual(['']);
    expect(screen.queryByRole('status', { name: 'Reading your world.' })).toBeNull();
    expect(figure?.querySelector('details, pre, p')).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('calls onError for no diagram that draws', async () => {
    const onError = vi.fn();
    render(<MermaidDiagram chart={CHART} onError={onError} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(onError).not.toHaveBeenCalled();
  });

  // A stalled import, and a failed one tried again, are tested in `loader.test.tsx`, where
  // Mermaid has not been loaded yet.

  it('fails as "could not be drawn" when a draw never settles, and the queue moves on', async () => {
    vi.useFakeTimers();
    mocks.render.mockReturnValueOnce(new Promise(() => {}));
    const onError = vi.fn();
    const { container } = render(
      <>
        <MermaidDiagram chart={CHART} onError={onError} />
        <MermaidDiagram chart={OTHER} />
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
        <MermaidDiagram chart={CHART} />
        <MermaidDiagram chart={OTHER} />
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
    const load = vi.spyOn(mermaidModule, 'load');
    const onError = vi.fn();
    const chart = `flowchart TD\n  A-->B\n%% ${'x'.repeat(50_000)}`;
    const { container } = render(<MermaidDiagram chart={chart} onError={onError} allowImages />);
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
    const load = vi.spyOn(mermaidModule, 'load');
    const onError = vi.fn();
    const chart = `flowchart TD\n  A\n  style A fill:url(https://example.invalid/a.png)\n%% ${'x'.repeat(50_000)}`;
    // The check before drawing refuses this text too, so only the order of the two checks
    // decides which message is shown.
    expect(asksForImage(chart)).toBe(true);
    const { container } = render(<MermaidDiagram chart={chart} onError={onError} />);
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
    render(<MermaidDiagram chart={chart} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('answers a 400,000-character text in under 200 ms, without loading Mermaid', async () => {
    const load = vi.spyOn(mermaidModule, 'load');
    const start = performance.now();
    const outcome = await drawDiagram({
      chart: 'style '.repeat(400_000 / 6 + 1),
      layout: 'dagre',
      allowImages: false,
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
      area: () => {
        throw new Error('no area');
      },
      host: () => null,
      isCurrent: () => true,
    });
    expect(outcome).toEqual({ kind: 'failed', reason: 'draw' });
  });

  it('takes its too-long message from labels', async () => {
    const chart = `flowchart TD\n%% ${'x'.repeat(50_000)}`;
    render(<MermaidDiagram chart={chart} labels={{ tooLong: 'Too long to draw.' }} />);
    await expectStatus('Too long to draw.');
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

  it('draws a mermaid fence inside Markdown, and leaves a Mermaid fence as code', async () => {
    const fences = { mermaid: mermaidFence };
    render(<Markdown fences={fences}>{['```mermaid', CHART, '```'].join('\n')}</Markdown>);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledTimes(1);
    expect(mocks.render.mock.calls[0]?.[1]).toBe(CHART);
    cleanup();
    await idle();
    render(<Markdown fences={fences}>{['```Mermaid', CHART, '```'].join('\n')}</Markdown>);
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent(CHART);
    await wait(20);
    expect(mocks.render).toHaveBeenCalledTimes(1);
  });

  it('refuses an image shape in a mermaid fence: mermaidFence never sets allowImages', async () => {
    const fences = { mermaid: mermaidFence };
    const load = vi.spyOn(mermaidModule, 'load');
    const chart = 'flowchart TD\n  A@{ img: "https://example.invalid/fence.png", label: "A" }';
    render(<Markdown fences={fences}>{['```mermaid', chart, '```'].join('\n')}</Markdown>);
    await expectStatus(MESSAGES.blocked);
    const [figure] = figures(document.body);
    expect(figure).toHaveAttribute('data-state', 'failed');
    expect(within(figure!).getByText(MESSAGES.blocked, { selector: 'p' })).toBeVisible();
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
  });

  it('keeps the diagram area focusable, so a wide diagram can be scrolled from the keyboard', async () => {
    render(<MermaidDiagram chart={CHART} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(image).toHaveAttribute('tabindex', '0');
  });

  it("gives the diagram area the theme's text colour, so forced colours do not reach its labels", async () => {
    render(<MermaidDiagram chart={CHART} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    // The drawing keeps its own colours in forced colours; a label that inherits its colour must
    // inherit the theme's, which Mermaid draws the text in, not the system's.
    expect(image).toHaveClass('forced-color-adjust-none');
    expect(image).toHaveClass('text-text');
    // Labels are HTML inside a `foreignObject`, where the browser turns forced colours back on
    // (seen in Chrome: black labels on a dark node), so the area says it again for that element.
    expect(image).toHaveClass('[&_foreignObject]:forced-color-adjust-none');
  });

  it('makes the element the SVG is written into inert, so nothing in a label takes focus', async () => {
    render(<MermaidDiagram chart={CHART} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    const host = image.querySelector('svg')?.parentElement;
    expect(host).toHaveAttribute('aria-hidden', 'true');
    expect(host).toHaveAttribute('inert');
    expect(image).not.toHaveAttribute('inert');
  });

  it('has no accessibility violation when ready', async () => {
    const { container } = render(<MermaidDiagram chart={CHART} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violation when failed', async () => {
    mocks.render.mockRejectedValueOnce(new Error('boom'));
    const { container } = render(<MermaidDiagram chart={CHART} />);
    await expectStatus(MESSAGES.draw);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('MermaidDiagram: what the text cannot do (AC-23)', () => {
  it("sets every security setting, and locks Mermaid's own settings too", async () => {
    render(<MermaidDiagram chart={CHART} />);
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
        // Only the mocked `mermaidAPI.defaultConfig` names these three.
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
    const load = vi.spyOn(mermaidModule, 'load');
    const onError = vi.fn();
    const { container } = render(<MermaidDiagram chart={IMAGE_CHART} onError={onError} />);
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
    render(<MermaidDiagram chart={IMAGE_CHART} allowImages />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), IMAGE_CHART);
  });

  const STYLE_CHART = [
    'stateDiagram-v2',
    '  [*] --> Still',
    '  classDef evil background-image:url(https://example.invalid/a.png)',
    '  class Still evil',
  ].join('\n');

  it('refuses a chart whose style loads from an address, and draws it with allowImages', async () => {
    const onError = vi.fn();
    const { container } = render(<MermaidDiagram chart={STYLE_CHART} onError={onError} />);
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
    render(<MermaidDiagram chart={STYLE_CHART} allowImages />);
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
    const load = vi.spyOn(mermaidModule, 'load');
    const onError = vi.fn();
    const { container } = render(<MermaidDiagram chart={chart} onError={onError} />);
    const [figure] = figures(container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(MESSAGES.blocked, { selector: 'p' })).toBeVisible();
    expect(figure!.querySelector('pre')?.textContent).toBe(chart);
    expect(onError).toHaveBeenCalledWith('blocked', undefined);
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();

    cleanup();
    await idle();
    render(<MermaidDiagram chart={chart} allowImages />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('refuses a C4 style that loads from another host through an escape, in a fence too', async () => {
    // `\\75rl(` here is `\75rl(` in the text, which CSS reads as `url(`.
    const chart = [
      'C4Context',
      '  Person(a, "Alice")',
      '  System(b, "Sys")',
      '  Rel(a, b, "uses")',
      '  UpdateElementStyle(a, $bgColor="\\75rl(//example.invalid/c-bg.svg#a)")',
    ].join('\n');
    const fences = { mermaid: mermaidFence };
    const load = vi.spyOn(mermaidModule, 'load');
    render(<Markdown fences={fences}>{['```mermaid', chart, '```'].join('\n')}</Markdown>);
    await expectStatus(MESSAGES.blocked);
    const [figure] = figures(document.body);
    expect(figure).toHaveAttribute('data-state', 'failed');
    expect(figure!.querySelector('pre')?.textContent).toBe(chart);
    expect(load).not.toHaveBeenCalled();
    expect(mocks.render).not.toHaveBeenCalled();
  });

  it('draws an ordinary class diagram with a method named url', async () => {
    const chart = 'classDiagram\n  class Link {\n    +url(String) String\n  }';
    render(<MermaidDiagram chart={chart} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), chart);
  });

  it('never calls bindFunctions', async () => {
    render(<MermaidDiagram chart={CHART} />);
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
    render(<MermaidDiagram chart={CHART} />);
    const image = await screen.findByRole('img', { name: 'Release flow' });
    expect(image.querySelector('svg')).not.toBeNull();
    expect(image.querySelector('a')).toBeNull();
    expect(image.querySelector('script')).toBeNull();
    expect(image.querySelector('[onclick]')).toBeNull();
    expect(image).toHaveTextContent('Docs');
  });
});
