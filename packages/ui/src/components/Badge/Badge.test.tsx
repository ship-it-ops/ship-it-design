import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Badge } from './Badge';

describe('Badge', () => {
  it('renders its children', () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('renders a leading icon slot', () => {
    render(<Badge icon={<span data-testid="bicon">★</span>}>Featured</Badge>);
    expect(screen.getByTestId('bicon')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Badge variant="ok" dot>
        synced
      </Badge>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('reads the info text role for the info variant label', () => {
    render(<Badge variant="info">beta</Badge>);
    expect(screen.getByText('beta')).toHaveClass('text-info-text');
  });

  it('has no a11y violations (info variant)', async () => {
    const { container } = render(
      <Badge variant="info" dot>
        beta
      </Badge>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Badge color prop', () => {
  it('applies an inline tint background and color when `color` is provided', () => {
    render(<Badge color="#7c3aed">VIP</Badge>);
    const el = screen.getByText('VIP');
    // jsdom normalises color-mix: expands hex to rgb and rewrites percentage form
    expect(el.style.background).toMatch(/color-mix\(in oklab/);
    expect(el.style.color).toBe('rgb(124, 58, 237)');
  });

  it('does NOT apply variant classes when `color` is provided', () => {
    render(<Badge color="#7c3aed">VIPnoVar</Badge>);
    const el = screen.getByText('VIPnoVar');
    expect(el.className).not.toMatch(
      /text-ok|text-warn|text-err|text-purple|text-pink|text-accent-text/,
    );
  });

  it('warns and falls back to neutral when `color` is invalid', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Badge color="not-a-color">Bad</Badge>);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('[Badge]'));
    spy.mockRestore();
  });

  it('has no a11y violations (color path)', async () => {
    const { container } = render(<Badge color="#7c3aed">VIP</Badge>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Badge truncate', () => {
  const PATHS = [
    ['with a variant', { variant: 'warn' }],
    ['with a color', { color: '#7c3aed' }],
  ] as const;

  it.each(PATHS)('puts the label in an element that truncates, %s', (_, props) => {
    render(
      <Badge {...props} truncate dot icon={<span data-testid="bicon">★</span>} data-testid="badge">
        Waiting for approval
      </Badge>,
    );
    const badge = screen.getByTestId('badge');
    const label = screen.getByText('Waiting for approval');
    expect(badge).toHaveClass('min-w-0', 'max-w-full');
    expect(label.parentElement).toBe(badge);
    expect(label).toHaveClass('min-w-0', 'truncate');
    // Badge: dot, icon, label. The dot and the icon keep their size.
    const [dot, icon] = Array.from(badge.children);
    expect(badge.children).toHaveLength(3);
    expect(dot).toHaveClass('rounded-full', 'shrink-0');
    expect(icon).toContainElement(screen.getByTestId('bicon'));
    expect(icon).toHaveClass('shrink-0');
  });

  it.each(PATHS)('leaves the badge as it was without it, %s', (_, props) => {
    render(
      <Badge {...props} dot icon={<span>★</span>} data-testid="badge">
        Waiting for approval
      </Badge>,
    );
    const badge = screen.getByTestId('badge');
    // The label is the badge's own text, after the dot and the icon.
    expect(badge.children).toHaveLength(2);
    expect(badge.lastChild).toHaveProperty('nodeType', Node.TEXT_NODE);
    expect(badge.outerHTML).not.toMatch(/truncate|min-w-0|max-w-full|shrink-0/);
  });

  it('lets a max-w class of the caller replace the full width', () => {
    render(
      <Badge truncate className="max-w-[120px]" data-testid="badge">
        Waiting for approval
      </Badge>,
    );
    expect(screen.getByTestId('badge')).toHaveClass('max-w-[120px]');
    expect(screen.getByTestId('badge')).not.toHaveClass('max-w-full');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Badge truncate dot>
        Waiting for approval
      </Badge>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
