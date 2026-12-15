// Loading Mermaid, with the real loader. Each test imports the component afresh, so Mermaid has not
// been loaded yet when it starts; only the import itself is replaced, to make it fail or stall.
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Types only: the modules themselves are imported afresh before each test.
import type { MermaidDiagram as MermaidDiagramComponent } from './MermaidDiagram';
import type * as Render from './render';

const mocks = vi.hoisted(() => ({
  initialize: vi.fn(),
  parse: vi.fn(),
  render: vi.fn(),
}));
vi.mock('mermaid', () => ({
  default: {
    startOnLoad: true,
    initialize: mocks.initialize,
    parse: mocks.parse,
    render: mocks.render,
    mermaidAPI: {
      defaultConfig: { securityLevel: 'strict' },
      getDiagramFromText: () => Promise.resolve({ db: {} }),
    },
  },
}));

const SVG = '<svg viewBox="0 0 10 10"><title>Release flow</title><g><rect/></g></svg>';
const CHART = 'flowchart TD; A-->B';
const OTHER = 'flowchart TD; C-->D';
const LOAD_FAILED = 'This diagram could not be loaded, so its source is shown.';

let MermaidDiagram: typeof MermaidDiagramComponent;
let draw: typeof Render;

beforeEach(async () => {
  vi.resetModules();
  ({ MermaidDiagram } = await import('./MermaidDiagram'));
  draw = await import('./render');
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
  await draw.idle();
  vi.restoreAllMocks();
});

function figures(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll('figure')];
}

describe('Loading Mermaid', () => {
  it('fails every diagram waiting for a stalled import at the same moment', async () => {
    vi.useFakeTimers();
    const importMermaid = vi
      .spyOn(draw.mermaidModule, 'importMermaid')
      .mockReturnValue(new Promise(() => {}));
    const onError = vi.fn();
    const { container } = render(
      <>
        <MermaidDiagram chart={CHART} onError={onError} />
        <MermaidDiagram chart={OTHER} onError={onError} />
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
    expect(importMermaid).toHaveBeenCalledTimes(1);
    expect(mocks.initialize).not.toHaveBeenCalled();
  });

  it('tries the import again for a diagram that comes after a failed one, and draws it', async () => {
    const importMermaid = vi
      .spyOn(draw.mermaidModule, 'importMermaid')
      .mockRejectedValueOnce(new Error('offline'));
    const onError = vi.fn();
    const first = render(<MermaidDiagram chart={CHART} onError={onError} />);
    const [figure] = figures(first.container);
    await waitFor(() => expect(figure).toHaveAttribute('data-state', 'failed'));
    expect(within(figure!).getByText(LOAD_FAILED, { selector: 'p' })).toBeVisible();
    expect(onError).toHaveBeenCalledWith('load', undefined);
    expect(mocks.render).not.toHaveBeenCalled();
    first.unmount();
    await act(() => draw.idle());

    // The second call reaches the real import, which the test does not replace.
    render(<MermaidDiagram chart={OTHER} />);
    await screen.findByRole('img', { name: 'Release flow' });
    expect(importMermaid).toHaveBeenCalledTimes(2);
    expect(mocks.render).toHaveBeenCalledWith(expect.any(String), OTHER);
  });
});
