import { render, screen } from '@testing-library/react';
import { createRef, forwardRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../LinkProvider';

import { TextLink } from './TextLink';

afterEach(() => vi.restoreAllMocks());

const StubLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function StubLink(
  { children, ...props },
  ref,
) {
  return (
    <a data-router="" ref={ref} {...props}>
      {children}
    </a>
  );
});

describe('TextLink', () => {
  it('renders the default look when no variant is given', () => {
    render(<TextLink href="/projects">Projects</TextLink>);
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveClass('text-accent-text', 'underline');
  });

  it('renders the default variant with the accent text colour and an underline', () => {
    render(
      <TextLink href="/projects" variant="default">
        Projects
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveClass('text-accent-text', 'underline');
  });

  it('renders the muted variant in the muted text colour, not the accent', () => {
    render(
      <TextLink href="/settings" variant="muted">
        Settings
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Settings' });
    expect(link).toHaveAttribute('href', '/settings');
    expect(link).toHaveClass('text-text-muted');
    expect(link).not.toHaveClass('text-accent-text');
  });

  it('renders the plain variant in the colour of the text around it', () => {
    render(
      <TextLink href="/projects/alpha" variant="plain">
        Alpha
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Alpha' });
    expect(link).toHaveAttribute('href', '/projects/alpha');
    expect(link).toHaveClass('text-inherit');
    expect(link).not.toHaveClass('text-accent-text');
  });

  it('underlines the underlined variant without hover, in the colour of the text around it', () => {
    render(
      <TextLink href="/terms" variant="underlined">
        Terms
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Terms' });
    expect(link).toHaveAttribute('href', '/terms');
    expect(link).toHaveClass(
      'text-inherit',
      'underline',
      'underline-offset-[3px]',
      'hover:decoration-2',
    );
    expect(link).not.toHaveClass('text-accent-text');
    expect(link).not.toHaveClass('no-underline');
  });

  it('gives the muted variant its hover colour and underline', () => {
    render(
      <TextLink href="/settings" variant="muted">
        Settings
      </TextLink>,
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveClass(
      'hover:text-text',
      'hover:underline',
    );
  });

  it('does not give the default or the plain variant the hover colour of the muted one', () => {
    render(
      <>
        <TextLink href="/projects" variant="default">
          Projects
        </TextLink>
        <TextLink href="/projects/alpha" variant="plain">
          Alpha
        </TextLink>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Projects' })).not.toHaveClass('hover:text-text');
    expect(screen.getByRole('link', { name: 'Alpha' })).not.toHaveClass('hover:text-text');
  });

  it("renders the provider's link component for an internal href", () => {
    render(
      <LinkProvider component={StubLink}>
        <TextLink href="/projects">Projects</TextLink>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/projects');
    expect(link).toHaveClass('text-accent-text');
  });

  it("does not render the provider's link component for an external href", () => {
    render(
      <LinkProvider component={StubLink}>
        <TextLink href="https://example.com">Example</TextLink>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Example' });
    expect(link).not.toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', 'https://example.com');
  });

  it('opens an external link in a new tab and says so in its name', () => {
    render(
      <TextLink href="https://example.com" external>
        Example
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: /opens in a new tab/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toContain('noopener');
    expect(link).toHaveAccessibleName('Example (opens in a new tab)');
  });

  it('shows a mark that is hidden from assistive technology on an external link', () => {
    render(
      <TextLink href="https://example.com" external>
        Example
      </TextLink>,
    );
    const mark = screen.getByRole('link').querySelector('svg');
    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps an external link inline, so it wraps like the text around it, with the mark after its text', () => {
    render(
      <TextLink href="https://example.com" external>
        Example
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Example (opens in a new tab)' });
    expect(link).toHaveClass('inline');
    expect(link).not.toHaveClass('inline-flex');
    const mark = link.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark?.previousSibling?.textContent).toBe('Example');
  });

  it('hides the words about the new tab from view', () => {
    render(
      <TextLink href="https://example.com" external>
        Example
      </TextLink>,
    );
    expect(screen.getByText('(opens in a new tab)')).toHaveStyle({ position: 'absolute' });
  });

  it('without external, is named by its children alone, has no target and no mark', () => {
    render(<TextLink href="https://example.com">Example</TextLink>);
    const link = screen.getByRole('link', { name: 'Example' });
    expect(link).toHaveAccessibleName('Example');
    expect(link).not.toHaveAttribute('target');
    expect(link.querySelector('svg')).toBeNull();
  });

  it('uses externalLabel in the name of an external link', () => {
    render(
      <TextLink href="https://example.com" external externalLabel="new window">
        Example
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Example (new window)' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).not.toHaveAccessibleName(/opens in a new tab/);
  });

  it("keeps a caller's target and rel on an external link, and then leaves out the label", () => {
    render(
      <TextLink href="https://example.com" external target="_self" rel="author">
        Example
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Example' });
    expect(link).toHaveAttribute('target', '_self');
    expect(link).toHaveAttribute('rel', 'author');
    expect(link).not.toHaveAccessibleName(/opens in a new tab/);
    expect(link.querySelector('svg')).not.toBeNull();
  });

  it("keeps a caller's rel on an external link that opens in a new tab", () => {
    render(
      <TextLink href="https://example.com" external rel="author">
        Example
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: /opens in a new tab/ });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'author');
  });

  it('forwards a ref to the anchor', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <TextLink ref={ref} href="/projects">
        Projects
      </TextLink>,
    );
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Projects' }));
    expect(ref.current?.tagName).toBe('A');
  });

  it('merges a className with its own classes', () => {
    render(
      <TextLink href="/projects" className="font-medium">
        Projects
      </TextLink>,
    );
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(link).toHaveClass('font-medium', 'text-accent-text');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <p>
        Read the <TextLink href="/guide">guide</TextLink>, browse the{' '}
        <TextLink href="/projects" variant="muted">
          projects
        </TextLink>{' '}
        or open the{' '}
        <TextLink href="https://example.com" external>
          reference
        </TextLink>
        .
      </p>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('TextLink in forced colours and right-to-left text', () => {
  it('keeps a focus outline where forced colours drop its focus ring', () => {
    render(<TextLink href="/projects">Projects</TextLink>);
    const link = screen.getByRole('link', { name: 'Projects' });
    expect(link).toHaveClass('focus-visible:ring-[3px]', 'focus-visible:outline-hidden');
  });

  it('puts the gap before the external mark on the side of its text, with a logical margin', () => {
    render(
      <TextLink href="https://example.com" external>
        Example
      </TextLink>,
    );
    const mark = screen
      .getByRole('link', { name: 'Example (opens in a new tab)' })
      .querySelector('svg');
    expect(mark).toHaveClass('ms-[2px]');
    expect(mark).not.toHaveClass('ml-[2px]');
  });
});
