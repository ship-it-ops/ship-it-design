import { act, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { StatusRegion } from './StatusRegion';

/**
 * Moves fake time on by `ms` and lets React apply what the timers set. The
 * region takes its first message 100ms after it mounts.
 */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('StatusRegion', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is a status region, empty on the first render', () => {
    render(<StatusRegion message="Saved" />);
    const region = screen.getByRole('status');
    expect(region.textContent).toBe('');
  });

  it('is in the server HTML as an empty status region, without its message', () => {
    const html = renderToString(<StatusRegion message="Saved" />);
    expect(html).not.toContain('Saved');
    expect(html).toMatch(/^<span [^>]*role="status"[^>]*><\/span>$/);
  });

  it('holds its message 100ms after it mounts, and not before', () => {
    render(<StatusRegion message="Saved" />);
    const region = screen.getByRole('status');
    advance(99);
    expect(region.textContent).toBe('');
    advance(1);
    expect(region).toHaveTextContent('Saved');
  });

  it('once ready, shows a changed message in the render that changes it', () => {
    const { rerender } = render(<StatusRegion message="Saved 1 time" />);
    advance(100);
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Saved 1 time');
    rerender(<StatusRegion message="Saved 2 times" />);
    expect(region.textContent).toBe('Saved 2 times');
  });

  it('stays empty for an empty message', () => {
    render(<StatusRegion message="" />);
    advance(100);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('empties when the message is cleared once ready', () => {
    const { rerender } = render(<StatusRegion message="Saved" />);
    advance(100);
    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Saved');
    rerender(<StatusRegion message="" />);
    expect(region.textContent).toBe('');
  });

  it('without clearAfter, still holds its message long after it appeared', () => {
    render(<StatusRegion message="Saved" />);
    advance(100);
    advance(60_000);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  describe('with clearAfter', () => {
    it('removes a message clearAfter ms after it appears', () => {
      render(<StatusRegion message="Saved" clearAfter={1500} />);
      advance(100);
      const region = screen.getByRole('status');
      expect(region).toHaveTextContent('Saved');
      advance(1499);
      expect(region).toHaveTextContent('Saved');
      advance(1);
      expect(region.textContent).toBe('');
    });

    it('restarts the wait when a new message arrives before the old one is removed', () => {
      const { rerender } = render(<StatusRegion message="Saved 1 time" clearAfter={1500} />);
      advance(100);
      advance(1000);
      const region = screen.getByRole('status');
      rerender(<StatusRegion message="Saved 2 times" clearAfter={1500} />);
      expect(region.textContent).toBe('Saved 2 times');
      advance(1499);
      expect(region.textContent).toBe('Saved 2 times');
      advance(1);
      expect(region.textContent).toBe('');
    });

    it('stays empty when rendered again with the message it removed', () => {
      const { rerender } = render(<StatusRegion message="Saved" clearAfter={1500} />);
      advance(100);
      advance(1500);
      const region = screen.getByRole('status');
      expect(region.textContent).toBe('');
      rerender(<StatusRegion message="Saved" clearAfter={1500} />);
      expect(region.textContent).toBe('');
      advance(5000);
      expect(region.textContent).toBe('');
    });

    it("shows the same text again after an empty message: 'Saved', '', 'Saved'", () => {
      const { rerender } = render(<StatusRegion message="Saved" clearAfter={1500} />);
      advance(100);
      advance(1500);
      const region = screen.getByRole('status');
      expect(region.textContent).toBe('');
      rerender(<StatusRegion message="" clearAfter={1500} />);
      rerender(<StatusRegion message="Saved" clearAfter={1500} />);
      expect(region).toHaveTextContent('Saved');
      advance(1500);
      expect(region.textContent).toBe('');
    });

    it('ignores a value of 0 or less', () => {
      render(
        <>
          <StatusRegion message="Saved" clearAfter={0} />
          <StatusRegion message="Copied" clearAfter={-1} />
        </>,
      );
      advance(100);
      advance(60_000);
      const [first, second] = screen.getAllByRole('status');
      expect(first).toHaveTextContent('Saved');
      expect(second).toHaveTextContent('Copied');
    });

    it('leaves no timer running once unmounted', () => {
      const { unmount } = render(<StatusRegion message="Saved" clearAfter={1500} />);
      advance(100);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('passes className and a data- attribute to the element, and stays visually hidden', () => {
    render(<StatusRegion message="Saved" className="custom" data-testid="announcer" />);
    const region = screen.getByRole('status');
    expect(region).toHaveClass('custom');
    expect(region).toHaveAttribute('data-testid', 'announcer');
    expect(region).toHaveStyle({ position: 'absolute' });
  });

  it('forwards a ref to the span it renders', () => {
    const ref = createRef<HTMLSpanElement>();
    render(<StatusRegion ref={ref} message="Saved" />);
    expect(ref.current).toBe(screen.getByRole('status'));
    expect(ref.current?.tagName).toBe('SPAN');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<StatusRegion message="Saved" />);
    advance(100);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
    vi.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
