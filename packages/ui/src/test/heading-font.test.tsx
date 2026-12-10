import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Card, CardLink } from '../components/Card';
import { AlertDialog, Dialog, Drawer, Sheet } from '../components/Dialog';
import { EmptyState } from '../patterns/EmptyState';
import { Heading } from '../utils/Heading';

/**
 * Titles carry `font-heading`, which resolves to `--font-family-heading`. It
 * falls back to the sans family, so nothing changes until a brand sets
 * `typography.fontFamily.heading` in its config.
 */
describe('heading font on titles', () => {
  it('Dialog title', () => {
    render(<Dialog open title="Dialog title" />);
    expect(screen.getByText('Dialog title')).toHaveClass('font-heading');
  });

  it('AlertDialog title', () => {
    render(<AlertDialog open title="Alert title" description="Body" />);
    expect(screen.getByText('Alert title')).toHaveClass('font-heading');
  });

  it('Drawer title on a side', () => {
    render(<Drawer open side="right" title="Drawer title" />);
    expect(screen.getByText('Drawer title')).toHaveClass('font-heading');
  });

  it('Drawer title on the bottom sheet', () => {
    render(<Drawer open side="bottom" title="Bottom title" />);
    expect(screen.getByText('Bottom title')).toHaveClass('font-heading');
  });

  it('Sheet title', () => {
    render(<Sheet open title="Sheet title" />);
    expect(screen.getByText('Sheet title')).toHaveClass('font-heading');
  });

  it('Card and CardLink titles', () => {
    render(
      <>
        <Card title="Card title" />
        <CardLink href="#x" title="Link title" />
      </>,
    );
    expect(screen.getByText('Card title')).toHaveClass('font-heading');
    expect(screen.getByText('Link title')).toHaveClass('font-heading');
  });

  it('EmptyState title', () => {
    render(<EmptyState title="Nothing here" />);
    expect(screen.getByRole('heading', { name: 'Nothing here' })).toHaveClass('font-heading');
  });

  it('keeps a consumer class passed to Heading', () => {
    render(<Heading className="tracking-tight">Section</Heading>);
    const h = screen.getByRole('heading', { name: 'Section' });
    expect(h).toHaveClass('font-heading');
    expect(h).toHaveClass('tracking-tight');
  });
});
