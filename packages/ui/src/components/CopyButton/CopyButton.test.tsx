import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type MouseEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { CopyButton } from './CopyButton';

/** Moves fake time on by `ms` and lets React apply what the timers set. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/**
 * Sets up `userEvent` on fake timers, then puts a clipboard stub on
 * `navigator`. The order matters: `userEvent.setup()` attaches its own
 * clipboard stub, which would replace one defined before it.
 */
function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return { user, writeText };
}

/**
 * Renders the button and waits out the status region's first 100ms, after
 * which it shows each message as it changes.
 */
function renderReady(ui: Parameters<typeof render>[0]) {
  const result = render(ui);
  advance(100);
  return result;
}

describe('CopyButton', () => {
  let originalClipboard: PropertyDescriptor | undefined;

  beforeEach(() => {
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
    vi.useRealTimers();
  });

  it('writes its value to the clipboard when pressed', async () => {
    const { user, writeText } = setup();
    renderReady(<CopyButton value="npm i @ship-it-ui/ui" />);
    expect(writeText).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('npm i @ship-it-ui/ui');
  });

  it('calls a function value when pressed, not when rendered', async () => {
    const { user, writeText } = setup();
    const value = vi.fn(() => 'read at press time');
    renderReady(<CopyButton value={value} />);
    expect(value).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(value).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('read at press time');
  });

  it('announces "Copied" and shows the check glyph after the write, for 2,000ms', async () => {
    const { user } = setup();
    const onCopy = vi.fn();
    const onError = vi.fn();
    renderReady(<CopyButton value="abc" onCopy={onCopy} onError={onError} />);
    const button = screen.getByRole('button', { name: 'Copy' });
    const region = screen.getByRole('status');
    expect(button).toHaveAttribute('data-state', 'idle');
    expect(region.textContent).toBe('');

    await user.click(button);
    await waitFor(() => expect(region).toHaveTextContent('Copied'));
    expect(button).toHaveAttribute('data-state', 'copied');
    expect(onCopy).toHaveBeenCalledWith('abc');
    expect(onError).not.toHaveBeenCalled();

    advance(1500);
    expect(region).toHaveTextContent('Copied');
    expect(button).toHaveAttribute('data-state', 'copied');

    advance(500);
    expect(region.textContent).toBe('');
    expect(button).toHaveAttribute('data-state', 'idle');
  });

  it('keeps its name when the text is copied: the status region says it', async () => {
    const { user } = setup();
    renderReady(<CopyButton value="abc" />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'));
    expect(screen.getByRole('button')).toHaveAccessibleName('Copy');
  });

  it('empties the region on a second press and fills it again, restarting the timer', async () => {
    const { user, writeText } = setup();
    renderReady(<CopyButton value="abc" />);
    const button = screen.getByRole('button', { name: 'Copy' });
    const region = screen.getByRole('status');

    await user.click(button);
    await waitFor(() => expect(region).toHaveTextContent('Copied'));
    advance(1500);

    let resolveSecond!: () => void;
    writeText.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveSecond = resolve;
        }),
    );
    await user.click(button);
    expect(writeText).toHaveBeenCalledTimes(2);
    expect(region.textContent).toBe('');

    await act(async () => {
      resolveSecond();
    });
    expect(region).toHaveTextContent('Copied');

    // 2,500ms after the first press: its timer would have run out by now.
    advance(1000);
    expect(region).toHaveTextContent('Copied');
    expect(button).toHaveAttribute('data-state', 'copied');

    advance(1000);
    expect(region.textContent).toBe('');
    expect(button).toHaveAttribute('data-state', 'idle');
  });

  it('announces "Copy failed" when the write is rejected, and calls onError, not onCopy', async () => {
    const { user, writeText } = setup();
    const error = new Error('Permission denied');
    writeText.mockRejectedValue(error);
    const onCopy = vi.fn();
    const onError = vi.fn();
    renderReady(<CopyButton value="abc" onCopy={onCopy} onError={onError} />);
    const button = screen.getByRole('button', { name: 'Copy' });
    const region = screen.getByRole('status');

    await user.click(button);
    expect(writeText).toHaveBeenCalledWith('abc');
    await waitFor(() => expect(region).toHaveTextContent('Copy failed'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(error);
    expect(onCopy).not.toHaveBeenCalled();
    expect(button).toHaveAttribute('data-state', 'idle');

    advance(2000);
    expect(region.textContent).toBe('');
  });

  it.each([
    ['undefined', undefined],
    ['without writeText', {}],
  ])(
    'announces "Copy failed" when navigator.clipboard is %s, and calls onError, not onCopy',
    async (_name, clipboard) => {
      const { user } = setup();
      Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
      const onCopy = vi.fn();
      const onError = vi.fn();
      renderReady(<CopyButton value="abc" onCopy={onCopy} onError={onError} />);
      const button = screen.getByRole('button', { name: 'Copy' });

      await user.click(button);
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copy failed'));
      expect(onError).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledWith(expect.any(Error));
      expect(onCopy).not.toHaveBeenCalled();
      expect(button).toHaveAttribute('data-state', 'idle');
    },
  );

  it('is named "Copy" without children, and by its children with them', () => {
    setup();
    render(
      <>
        <CopyButton value="a" className="custom-icon" />
        <CopyButton value="b" className="custom-label">
          Copy link
        </CopyButton>
      </>,
    );
    const iconButton = screen.getByRole('button', { name: 'Copy' });
    const labelled = screen.getByRole('button', { name: 'Copy link' });
    expect(iconButton).toHaveClass('focus-visible:outline-hidden', 'custom-icon');
    expect(labelled).toHaveClass('focus-visible:outline-hidden', 'custom-label');
    expect(iconButton).not.toHaveTextContent('Copy');
    expect(labelled).toHaveTextContent('Copy link');
    // The glyph sits beside the words, hidden from assistive technology.
    expect(labelled.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(iconButton.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is named by copyLabel when it shows the glyph alone', () => {
    setup();
    render(<CopyButton value="a" copyLabel="Copy the token" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Copy the token');
  });

  it('announces copiedLabel in place of "Copied"', async () => {
    const { user } = setup();
    renderReady(
      <CopyButton value="https://example.com/a" copiedLabel="Link copied">
        Copy link
      </CopyButton>,
    );
    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Link copied'));
  });

  it('announces failedLabel in place of "Copy failed"', async () => {
    const { user, writeText } = setup();
    writeText.mockRejectedValue(new Error('denied'));
    renderReady(<CopyButton value="abc" failedLabel="Could not copy" />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Could not copy'));
  });

  it('keeps the confirmation for resetAfter milliseconds', async () => {
    const { user } = setup();
    renderReady(<CopyButton value="abc" resetAfter={500} />);
    const region = screen.getByRole('status');
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(region).toHaveTextContent('Copied'));
    advance(500);
    expect(region.textContent).toBe('');
  });

  it('leaves no timer behind when it unmounts during the confirmation', async () => {
    const { user } = setup();
    const { unmount } = renderReady(<CopyButton value="abc" />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts no timer when the write finishes after it unmounts', async () => {
    const { user, writeText } = setup();
    let resolveWrite!: () => void;
    writeText.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveWrite = resolve;
        }),
    );
    const onCopy = vi.fn();
    const { unmount } = renderReady(<CopyButton value="abc" onCopy={onCopy} />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    unmount();
    await act(async () => {
      resolveWrite();
    });
    expect(onCopy).toHaveBeenCalledWith('abc');
    expect(vi.getTimerCount()).toBe(0);
  });

  it("runs a caller's onClick first, and copies unless it prevents the default", async () => {
    const { user, writeText } = setup();
    const order: string[] = [];
    writeText.mockImplementation(async () => {
      order.push('write');
    });
    const onClick = vi.fn(() => {
      order.push('onClick');
    });
    renderReady(<CopyButton value="abc" onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('abc');
    expect(order).toEqual(['onClick', 'write']);
  });

  it("copies nothing when a caller's onClick prevents the default", async () => {
    const { user, writeText } = setup();
    const onClick = vi.fn((event: MouseEvent<HTMLButtonElement>) => event.preventDefault());
    renderReady(<CopyButton value="abc" onClick={onClick} />);
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('forwards a ref to the button', () => {
    setup();
    const iconRef = createRef<HTMLButtonElement>();
    const labelRef = createRef<HTMLButtonElement>();
    render(
      <>
        <CopyButton ref={iconRef} value="a" />
        <CopyButton ref={labelRef} value="b">
          Copy link
        </CopyButton>
      </>,
    );
    expect(iconRef.current).toBe(screen.getByRole('button', { name: 'Copy' }));
    expect(labelRef.current).toBe(screen.getByRole('button', { name: 'Copy link' }));
  });

  it('has no accessibility violations, before and after a copy', async () => {
    const { user } = setup();
    const { container } = renderReady(
      <div>
        <CopyButton value="a" />
        <CopyButton value="b">Copy link</CopyButton>
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getAllByRole('status')[0]).toHaveTextContent('Copied'));
    vi.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
