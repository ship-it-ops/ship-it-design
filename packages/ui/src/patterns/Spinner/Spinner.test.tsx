import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Spinner } from './Spinner';

describe('Spinner', () => {
  it('exposes a default loading label', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Loading');
  });

  it('honours a custom label', () => {
    render(<Spinner label="Indexing repos" />);
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Indexing repos');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Spinner />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps its status role and label without decorative', () => {
    const { container } = render(<Spinner />);
    const root = container.firstElementChild;
    expect(screen.getByRole('status')).toBe(root);
    expect(root).toHaveAttribute('aria-label', 'Loading');
    expect(root).not.toHaveAttribute('aria-hidden');
  });

  it('drops its role and label and hides itself when decorative', () => {
    const { container } = render(<Spinner decorative label="Indexing repos" />);
    const root = container.firstElementChild;
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(root).not.toHaveAttribute('role');
    expect(root).not.toHaveAttribute('aria-label');
    expect(root).toHaveAttribute('aria-hidden', 'true');
  });
});
