// Loading Mermaid for a draw in the page, through the app's `loadMermaid`. Each test gives its own
// loader function, so nothing it loads was loaded before it starts: a load is kept per function.
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MermaidLike } from './config';
import { MermaidDiagram } from './MermaidDiagram';
import { idle } from './render';

const mocks = vi.hoisted(() => ({
  initialize: vi.fn(),
  parse: vi.fn(),
  render: vi.fn(),
}));

/** A stand-in for Mermaid, with `startOnLoad` on as Mermaid's own is until something sets it. */
function mermaid(): MermaidLike {
  return {
    startOnLoad: true,
    initialize: mocks.initialize,
    parse: mocks.parse,
    render: mocks.render,
    mermaidAPI: {
      defaultConfig: { securityLevel: 'strict' },
      getDiagramFromText: () => Promise.resolve({ db: {} }),
    },
  };
}

const SVG = '<svg viewBox="0 0 10 10"><title>Release flow</title><g><rect/></g></svg>';
const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';
const LOAD_FAILED = 'This diagram could not be loaded, so its source is shown.';

beforeEach(() => {
  mocks.initialize.mockReset();
  mocks.parse.mockReset();
  mocks.render.mockReset();
  mocks.parse.mockResolvedValue({ diagramType: 'flowchart-v2', config: {} });
  mocks.render.mockResolvedValue({ svg: SVG, diagramType: 'flowchart' });
});

afterEach(async () => {
  cleanup();
  if (vi.isFakeTimers()) await vi.runAllTimersAsync();
  vi.useRealTimers();
  await idle();
  vi.restoreAllMocks();
});

function figures(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll('figure')];
}

describe('Loading Mermaid', () => {
  it('fails every diagram waiting for a stalled load at the same moment', async () => {
    vi.useFakeTimers();
    const loadMermaid = vi.fn(() => new Promise<MermaidLike>(() => {}));
    const onError = vi.fn();
    const { container } = render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} onError={onError} />
        <MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} onError={onError} />
      </>,
    );
    const [first, second] = figures(container);
    await act(() => vi.advanceTimersByTimeAsync(19_999));
    expect(first).toHaveAttribute('data-state', 'loading');
    expect(second).toHaveAttribute('data-state', 'loading');
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(first).toHaveAttribute('data-state', 'failed');
    expect(second).toHaveAttribute('data-state', 'failed');
    expect(within(first!).getByText(LOAD_FAILED, { selector: 'p' })).toBeVisible();
    expect(within(second!).getByText(LOAD_FAILED, { selector: 'p' })).toBeVisible();
    expect(first!.querySelector('pre')).toHaveTextContent(CHART);
    expect(onError.mock.calls).toEqual([
      ['load', undefined],
      ['load', undefined],
    ]);
    expect(loadMermaid).toHaveBeenCalledTimes(1);
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it('loads again for a diagram that comes after a failed load, and draws it', async () => {
    const loadMermaid = vi
      .fn<() => Promise<{ default: MermaidLike }>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ default: mermaid() });
    const onError = vi.fn();
    const first = render(
      <MermaidDiagram chart={CHART} loadMermaid={loadMermaid} onError={onError} />,
    );
    const [figure] = figures(first.container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(LOAD_FAILED, { selector: 'p' })).toBeVisible();
    expect(onError).toHaveBeenCalledWith('load', undefined);
    expect(mocks.render).not.toHaveBeenCalled();
    first.unmount();
    await act(() => idle());

    render(<MermaidDiagram chart={OTHER} loadMermaid={loadMermaid} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(loadMermaid).toHaveBeenCalledTimes(2);
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), OTHER);
  });

  it('fails as "could not be loaded" when the loader throws rather than rejects', async () => {
    const onError = vi.fn();
    const loadMermaid = () => {
      throw new Error('no chunk');
    };
    render(<MermaidDiagram chart={CHART} loadMermaid={loadMermaid} onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalledWith('load', undefined));
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it('shares one load among the diagrams given the same function, and only those', async () => {
    const shared = vi.fn(() => Promise.resolve(mermaid()));
    const own = vi.fn(() => Promise.resolve({ default: mermaid() }));
    render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={shared} />
        <MermaidDiagram chart={OTHER} loadMermaid={shared} />
        <MermaidDiagram chart="flowchart TD; E-->F" loadMermaid={own} />
      </>,
    );
    await waitFor(() =>
      expect(screen.getAllByRole('img', { name: 'Release flow' })).toHaveLength(3),
    );
    expect(shared).toHaveBeenCalledTimes(1);
    expect(own).toHaveBeenCalledTimes(1);
    expect(mocks.render).toHaveBeenCalledTimes(3);
  });

  it('draws with Mermaid itself or with a module whose default is Mermaid, and turns startOnLoad off', async () => {
    const itself = mermaid();
    const inModule = mermaid();
    render(
      <>
        <MermaidDiagram chart={CHART} loadMermaid={() => Promise.resolve(itself)} />
        <MermaidDiagram chart={OTHER} loadMermaid={() => Promise.resolve({ default: inModule })} />
      </>,
    );
    await waitFor(() =>
      expect(screen.getAllByRole('img', { name: 'Release flow' })).toHaveLength(2),
    );
    expect(itself.startOnLoad).toBe(false);
    expect(inModule.startOnLoad).toBe(false);
  });
});
