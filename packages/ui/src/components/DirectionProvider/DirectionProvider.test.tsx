import { act, cleanup, render, screen, within } from '@testing-library/react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { DirectionProvider, useDirection, type Direction } from './DirectionProvider';

const html = document.documentElement;

const WARNING = (dir: Direction) =>
  `[DirectionProvider] dir="${dir}" was given, but the page is drawn the other way here. Set dir on <html>, or on the element around this region, so the layout follows it.`;

/** Shows the direction `useDirection` gives it, in a status named `label`. */
function Reader({ dir, label = 'direction' }: { dir?: Direction; label?: string }) {
  const direction = useDirection(dir);
  return <output aria-label={label}>{direction}</output>;
}

/** A `Reader` that tells `onRender` of each of its renders. */
function CountedReader({ dir, onRender }: { dir?: Direction; onRender: () => void }) {
  onRender();
  const direction = useDirection(dir);
  return <output aria-label="direction">{direction}</output>;
}

const shown = (label = 'direction') => screen.getByRole('status', { name: label });

/** The hidden elements a provider renders in development to check the direction around it. */
const probes = () => document.querySelectorAll('[data-direction-probe]');

let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  // Unmount first: a reader still mounted would follow the attribute as it goes, outside `act`.
  cleanup();
  html.removeAttribute('dir');
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('useDirection', () => {
  it('uses the argument first', () => {
    html.setAttribute('dir', 'rtl');
    render(
      <DirectionProvider dir="rtl">
        <Reader dir="ltr" />
      </DirectionProvider>,
    );
    expect(shown()).toHaveTextContent('ltr');
  });

  it('uses the nearest provider', () => {
    // The document is left-to-right, so "rtl" can only come from the outer provider, and "ltr"
    // under it only from the inner one.
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <Reader label="outer" />
          <div dir="ltr">
            <DirectionProvider dir="ltr">
              <Reader label="inner" />
            </DirectionProvider>
          </div>
        </DirectionProvider>
      </div>,
    );
    expect(shown('outer')).toHaveTextContent('rtl');
    expect(shown('inner')).toHaveTextContent('ltr');
    expect(warn).not.toHaveBeenCalled();
  });

  it('a left-to-right provider inside a right-to-left page wins', () => {
    // The other way round from the test above: here only `<html>` says "rtl".
    html.setAttribute('dir', 'rtl');
    render(
      <div dir="ltr">
        <DirectionProvider dir="ltr">
          <Reader />
        </DirectionProvider>
      </div>,
    );
    expect(shown()).toHaveTextContent('ltr');
    expect(warn).not.toHaveBeenCalled();
  });

  it('reads dir on html', () => {
    /** What a reader with no provider shows when `<html>` has `dir` (`null`: no attribute). */
    const readWith = (dir: string | null) => {
      if (dir === null) html.removeAttribute('dir');
      else html.setAttribute('dir', dir);
      const { unmount } = render(<Reader />);
      const text = shown().textContent;
      unmount();
      return text;
    };

    expect(readWith('rtl')).toBe('rtl');
    expect(readWith('RTL')).toBe('rtl');
    expect(readWith('ltr')).toBe('ltr');
    expect(readWith('auto')).toBe('ltr');
    expect(readWith('')).toBe('ltr');
    expect(readWith(null)).toBe('ltr');
  });

  it('follows a change of dir on html', async () => {
    render(<Reader />);
    expect(shown()).toHaveTextContent('ltr');

    // The observer reports after the change, so `act` waits for it.
    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    expect(shown()).toHaveTextContent('rtl');

    await act(async () => {
      html.setAttribute('dir', 'auto');
    });
    expect(shown()).toHaveTextContent('ltr');

    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    expect(shown()).toHaveTextContent('rtl');

    await act(async () => {
      html.removeAttribute('dir');
    });
    expect(shown()).toHaveTextContent('ltr');
  });

  it('renders ltr on the server without a provider', () => {
    html.setAttribute('dir', 'rtl');
    const markup = renderToString(<Reader />);
    expect(markup).toContain('>ltr</output>');
    expect(markup).not.toContain('rtl');
  });

  it("renders the provider's direction on the server", () => {
    const markup = renderToString(
      <DirectionProvider dir="rtl">
        <Reader />
      </DirectionProvider>,
    );
    expect(markup).toContain('>rtl</output>');
    expect(markup).not.toContain('ltr');
  });

  it('hydrates without an error and ends right-to-left', async () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(<Reader />);
    document.body.appendChild(container);
    expect(container).toHaveTextContent('ltr');

    html.setAttribute('dir', 'rtl');
    const onRecoverableError = vi.fn();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, <Reader />, { onRecoverableError });
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
      expect(within(container).getByRole('status', { name: 'direction' })).toHaveTextContent('rtl');
    } finally {
      act(() => root?.unmount());
      container.remove();
    }
  });

  it('stops observing with its last reader', () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    const disconnect = vi.spyOn(MutationObserver.prototype, 'disconnect');

    const first = render(<Reader label="first" />);
    const second = render(<Reader label="second" />);
    // One observer serves every reader.
    expect(observe).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledWith(html, { attributes: true, attributeFilter: ['dir'] });

    first.unmount();
    expect(disconnect).not.toHaveBeenCalled();

    second.unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it('observes again for a reader that comes after the last one left', async () => {
    render(<Reader />).unmount();

    render(<Reader />);
    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    expect(shown()).toHaveTextContent('rtl');
  });

  it('does not render a reader under a provider again when dir on html changes', async () => {
    const onRender = vi.fn();
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <CountedReader onRender={onRender} />
        </DirectionProvider>
      </div>,
    );
    expect(onRender).toHaveBeenCalledTimes(1);

    // The provider decides, so the reader has nothing to follow in the document.
    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    await act(async () => {
      html.removeAttribute('dir');
    });
    expect(shown()).toHaveTextContent('rtl');
    expect(onRender).toHaveBeenCalledTimes(1);
  });

  it('does not render a reader given a direction again when dir on html changes', async () => {
    const onRender = vi.fn();
    render(<CountedReader dir="ltr" onRender={onRender} />);
    expect(onRender).toHaveBeenCalledTimes(1);

    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    expect(shown()).toHaveTextContent('ltr');
    expect(onRender).toHaveBeenCalledTimes(1);
  });

  it('follows dir on html once its own direction is taken away', async () => {
    const { rerender } = render(<Reader dir="ltr" />);
    await act(async () => {
      html.setAttribute('dir', 'rtl');
    });
    expect(shown()).toHaveTextContent('ltr');

    rerender(<Reader />);
    expect(shown()).toHaveTextContent('rtl');

    await act(async () => {
      html.removeAttribute('dir');
    });
    expect(shown()).toHaveTextContent('ltr');
  });

  it('hydrates a reader under a provider in one render', async () => {
    // The set-up of a server-rendered right-to-left app: `dir` on `<html>`, and the provider.
    html.setAttribute('dir', 'rtl');
    const onRender = vi.fn();
    const app = (
      <DirectionProvider dir="rtl">
        <CountedReader onRender={onRender} />
      </DirectionProvider>
    );
    const container = document.createElement('div');
    container.innerHTML = renderToString(app);
    document.body.appendChild(container);
    expect(container).toHaveTextContent('rtl');
    onRender.mockClear();

    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    try {
      await act(async () => {
        root = hydrateRoot(container, app, { onRecoverableError });
      });

      expect(onRecoverableError).not.toHaveBeenCalled();
      expect(within(container).getByRole('status', { name: 'direction' })).toHaveTextContent('rtl');
      // The server's markup was right already, so nothing is rendered a second time.
      expect(onRender).toHaveBeenCalledTimes(1);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      act(() => root?.unmount());
      container.remove();
    }
  });
});

describe('DirectionProvider', () => {
  it('warns when the direction around it differs', () => {
    const tree = (dir: Direction) => (
      <DirectionProvider dir={dir}>
        <Reader />
      </DirectionProvider>
    );
    const { rerender } = render(tree('rtl'));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(WARNING('rtl'));

    // Once for a provider, however often its direction comes to differ again.
    rerender(tree('ltr'));
    rerender(tree('rtl'));
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('warns for a left-to-right provider in a right-to-left page too', () => {
    html.setAttribute('dir', 'rtl');
    render(
      <DirectionProvider dir="ltr">
        <Reader />
      </DirectionProvider>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(WARNING('ltr'));
  });

  it('warns even when an element inside it carries its dir', () => {
    render(
      <>
        <div dir="rtl">Elsewhere</div>
        <DirectionProvider dir="rtl">
          <div dir="rtl">
            <Reader />
          </div>
        </DirectionProvider>
      </>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(WARNING('rtl'));
  });

  it('is silent when html has it', () => {
    html.setAttribute('dir', 'rtl');
    render(
      <DirectionProvider dir="rtl">
        <Reader />
      </DirectionProvider>,
    );
    expect(shown()).toHaveTextContent('rtl');
    expect(warn).not.toHaveBeenCalled();
  });

  it('is silent for a region that carries dir', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <Reader />
        </DirectionProvider>
      </div>,
    );
    expect(shown()).toHaveTextContent('rtl');
    expect(warn).not.toHaveBeenCalled();
  });

  it('is silent for a left-to-right provider in a page that sets no dir', () => {
    render(
      <DirectionProvider dir="ltr">
        <Reader />
      </DirectionProvider>,
    );
    expect(shown()).toHaveTextContent('ltr');
    expect(warn).not.toHaveBeenCalled();
  });

  it('renders one hidden probe, before the children of the outermost provider only', () => {
    const { container } = render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <DirectionProvider dir="rtl">
            <Reader />
          </DirectionProvider>
        </DirectionProvider>
      </div>,
    );
    expect(probes()).toHaveLength(1);
    const [probe] = probes();
    expect(probe?.tagName).toBe('SPAN');
    expect(probe).toHaveAttribute('hidden');
    expect(probe).toBeEmptyDOMElement();
    const region = container.firstElementChild;
    expect(region?.firstElementChild).toBe(probe);
    expect(probe?.nextElementSibling).toBe(shown());
  });

  it('renders no probe around an html element', async () => {
    // `<html>` has no `dir` here, so a check, were one made, would warn.
    const page = (
      <DirectionProvider dir="rtl">
        <html lang="ar">
          <body>
            <Reader />
          </body>
        </html>
      </DirectionProvider>
    );

    expect(renderToString(page)).not.toContain('data-direction-probe');

    // React draws `<html>` and `<body>` into the document's own two elements.
    let root: Root | undefined;
    try {
      await act(async () => {
        root = createRoot(document);
        root.render(page);
      });
      expect(shown()).toHaveTextContent('rtl');
      expect(probes()).toHaveLength(0);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      act(() => root?.unmount());
    }
  });

  it('renders no element and gives no warning in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { container } = render(
      <DirectionProvider dir="rtl">
        <Reader />
      </DirectionProvider>,
    );
    expect(probes()).toHaveLength(0);
    expect(container.firstElementChild).toBe(shown());
    expect(shown()).toHaveTextContent('rtl');
    expect(warn).not.toHaveBeenCalled();
  });
});
