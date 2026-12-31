import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { BackLink } from './BackLink';

afterEach(() => vi.restoreAllMocks());

describe('BackLink', () => {
  it('renders a muted link named by its children alone', () => {
    render(<BackLink href="/projects">Back to projects</BackLink>);
    const link = screen.getByRole('link', { name: 'Back to projects' });
    expect(link).toHaveAccessibleName('Back to projects');
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveClass('text-text-muted');
  });

  it('sets its words in the small body size', () => {
    render(<BackLink href="/projects">Back to projects</BackLink>);
    expect(screen.getByRole('link', { name: 'Back to projects' })).toHaveClass('text-body-sm');
  });

  it('shows a default icon inside an element hidden from assistive technology', () => {
    render(<BackLink href="/projects">Back to projects</BackLink>);
    const icon = screen.getByRole('link').querySelector('svg');
    expect(icon).not.toBeNull();
    // The glyph hides itself; the wrapper around it must be hidden as well.
    expect(icon?.parentElement?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('replaces the default icon with a custom one', () => {
    render(
      <BackLink href="/projects" icon={<span data-testid="custom-icon">←</span>}>
        Back to projects
      </BackLink>,
    );
    const link = screen.getByRole('link', { name: 'Back to projects' });
    const custom = screen.getByTestId('custom-icon');
    expect(link).toContainElement(custom);
    expect(custom.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(link.querySelector('svg')).toBeNull();
  });

  it('forwards a ref to the anchor', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <BackLink ref={ref} href="/projects">
        Back to projects
      </BackLink>,
    );
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Back to projects' }));
    expect(ref.current?.tagName).toBe('A');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<BackLink href="/projects">Back to projects</BackLink>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('BackLink at touch density', () => {
  it('has the minimum size, with its words in the middle of the height', () => {
    render(<BackLink href="/projects">Back to projects</BackLink>);
    expect(screen.getByRole('link', { name: 'Back to projects' })).toHaveClass(
      'min-h-[var(--tap-min)]',
      'min-w-[var(--tap-min)]',
      'inline-flex',
      'items-center',
    );
  });
});
