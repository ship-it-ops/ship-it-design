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
