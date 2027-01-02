import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';

import { ScrollArea } from './ScrollArea';

describe('ScrollArea', () => {
  it('renders the viewport with children', () => {
    render(
      <ScrollArea data-testid="scroll">
        <div>scrollable content</div>
      </ScrollArea>,
    );
    expect(screen.getByText('scrollable content')).toBeInTheDocument();
  });

  it('applies a custom class to the root', () => {
    render(
      <ScrollArea data-testid="scroll" className="h-32 w-64">
        <div>x</div>
      </ScrollArea>,
    );
    expect(screen.getByTestId('scroll').className).toContain('h-32');
  });

  it('renders the children regardless of orientation', () => {
    render(
      <ScrollArea orientation="horizontal" data-testid="scroll">
        <div style={{ width: 999 }}>wide content</div>
      </ScrollArea>,
    );
    expect(screen.getByText('wide content')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <ScrollArea aria-label="Recent activity">
        <ul>
          <li>One</li>
          <li>Two</li>
        </ul>
      </ScrollArea>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('ScrollArea reading direction', () => {
  const area = (
    <ScrollArea role="region" aria-label="Recent activity">
      <div>scrollable content</div>
    </ScrollArea>
  );

  it('is left-to-right with no provider and no dir on html', () => {
    render(area);
    expect(screen.getByRole('region', { name: 'Recent activity' })).toHaveAttribute('dir', 'ltr');
  });

  it('follows a DirectionProvider', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">{area}</DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('region', { name: 'Recent activity' })).toHaveAttribute('dir', 'rtl');
  });

  it("keeps a caller's dir inside a provider of the other direction", () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <ScrollArea dir="ltr" role="region" aria-label="Recent activity">
            <div>scrollable content</div>
          </ScrollArea>
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('region', { name: 'Recent activity' })).toHaveAttribute('dir', 'ltr');
  });
});
