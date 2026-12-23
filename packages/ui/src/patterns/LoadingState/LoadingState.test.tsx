import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { LoadingState } from './LoadingState';

const DEFAULT_LABEL = 'Reading your world.';

/** The spinner's ring: the inner span of `Spinner`, the only `rounded-full` element. */
function ring(container: HTMLElement) {
  const el = container.querySelector('.rounded-full');
  if (!el) throw new Error('no spinner ring rendered');
  return el;
}

describe('LoadingState', () => {
  it('is exactly one status region holding the default label', () => {
    render(<LoadingState />);
    const regions = screen.getAllByRole('status');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveTextContent(DEFAULT_LABEL);
  });

  it('shows a custom label', () => {
    render(<LoadingState label="Fetching services" />);
    expect(screen.getByRole('status')).toHaveTextContent('Fetching services');
    expect(screen.getByText('Fetching services')).toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_LABEL)).not.toBeInTheDocument();
  });

  it('shows the label on screen without hideLabel', () => {
    render(<LoadingState />);
    const label = screen.getByText(DEFAULT_LABEL);
    expect(label).not.toHaveStyle({ position: 'absolute' });
    expect(label).toHaveClass('text-text-muted');
  });

  it('keeps the label for assistive technology but hides it from view with hideLabel', () => {
    render(<LoadingState hideLabel />);
    expect(screen.getByRole('status')).toHaveTextContent(DEFAULT_LABEL);
    expect(screen.getByText(DEFAULT_LABEL)).toHaveStyle({ position: 'absolute' });
  });

  it.each([
    ['sm', 'text-caption', 'h-3'],
    ['md', 'text-body-sm', 'h-4'],
    ['lg', 'text-body', 'h-5'],
  ] as const)('size="%s" gives the label %s and the spinner ring %s', (size, text, height) => {
    const { container } = render(<LoadingState size={size} />);
    expect(screen.getByText(DEFAULT_LABEL)).toHaveClass(text);
    expect(ring(container)).toHaveClass(height);
  });

  it('defaults to size md', () => {
    const { container } = render(<LoadingState />);
    expect(screen.getByText(DEFAULT_LABEL)).toHaveClass('text-body-sm');
    expect(screen.getByText(DEFAULT_LABEL)).not.toHaveClass('text-caption');
    expect(ring(container)).toHaveClass('h-4');
  });

  it('has no status role with announce={false} and still shows the label', () => {
    render(<LoadingState announce={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText(DEFAULT_LABEL)).toBeInTheDocument();
    expect(screen.getByText(DEFAULT_LABEL)).not.toHaveStyle({ position: 'absolute' });
  });

  it('lays out as a centred column by default', () => {
    const { container } = render(<LoadingState />);
    const root = container.firstElementChild;
    expect(root).toHaveClass('flex', 'flex-col', 'items-center', 'justify-center');
    expect(root).not.toHaveClass('inline-flex');
  });

  it('lays out inline with layout="inline"', () => {
    const { container } = render(<LoadingState layout="inline" />);
    const root = container.firstElementChild;
    expect(root).toHaveClass('inline-flex', 'items-center');
    expect(root).not.toHaveClass('flex-col');
  });

  it('fades in after a delay with delayed', () => {
    const { container } = render(<LoadingState delayed />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain('ship-fade-in');
    expect(root.className).toContain('400ms');
    expect(root.className).toContain('var(--duration-step)');
  });

  it('does not fade in without delayed', () => {
    const { container } = render(<LoadingState />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).not.toContain('ship-fade-in');
    expect(root.className).not.toContain('400ms');
  });

  it('forwards its ref to the root and merges className', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<LoadingState ref={ref} className="min-h-[200px]" />);
    const root = container.firstElementChild;
    expect(ref.current).toBe(root);
    expect(ref.current).toBe(screen.getByRole('status'));
    expect(root).toHaveClass('min-h-[200px]', 'flex-col');
  });

  it('has no a11y violations in the block layout', async () => {
    const { container } = render(<LoadingState />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations in the inline layout', async () => {
    const { container } = render(
      <div>
        <span>Services</span> <LoadingState layout="inline" size="sm" />
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
