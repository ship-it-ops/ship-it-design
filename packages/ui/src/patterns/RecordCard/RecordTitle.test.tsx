import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';

import { RecordTitle } from './RecordTitle';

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

afterEach(() => vi.restoreAllMocks());

describe('RecordTitle', () => {
  it('shows the title as text with neither href nor onClick', () => {
    render(<RecordTitle title="payment-webhook-v2" />);
    expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders a link named by the title with href, marked as the record control', () => {
    render(<RecordTitle title="payment-webhook-v2" href="/services/1" />);
    const link = screen.getByRole('link', { name: 'payment-webhook-v2' });
    expect(link).toHaveAttribute('href', '/services/1');
    expect(link).toHaveAttribute('data-record-control');
    expect(link).not.toHaveAttribute('data-router');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it("renders the provider's link component for the link", () => {
    render(
      <LinkProvider component={StubLink}>
        <RecordTitle title="payment-webhook-v2" href="/services/1" />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'payment-webhook-v2' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/services/1');
    expect(link).toHaveAttribute('data-record-control');
  });

  it('renders a button named by the title with onClick, which calls it once per click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<RecordTitle title="payment-webhook-v2" onClick={onClick} />);
    const button = screen.getByRole('button', { name: 'payment-webhook-v2' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-record-control');
    expect(screen.queryByRole('link')).toBeNull();
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  describe('titleAs', () => {
    it.each([
      ['text', {}, undefined],
      ['link', { href: '/services/1' }, 'link'],
      ['button', { onClick: () => {} }, 'button'],
    ] as const)('puts the %s inside a heading of the given level', (_, props, role) => {
      render(<RecordTitle title="payment-webhook-v2" titleAs="h3" {...props} />);
      const heading = screen.getByRole('heading', { level: 3, name: 'payment-webhook-v2' });
      expect(heading.tagName).toBe('H3');
      if (role) {
        expect(within(heading).getByRole(role, { name: 'payment-webhook-v2' })).toBeInTheDocument();
      }
    });

    it.each([
      ['text', {}],
      ['link', { href: '/services/1' }],
      ['button', { onClick: () => {} }],
    ])('renders no heading around the %s without it', (_, props) => {
      render(<RecordTitle title="payment-webhook-v2" {...props} />);
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
    });
  });

  describe('current', () => {
    it('gives the link aria-current="page"', () => {
      render(<RecordTitle title="payment-webhook-v2" href="/services/1" current />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it('gives the button aria-current="true"', () => {
      render(<RecordTitle title="payment-webhook-v2" onClick={() => {}} current />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    it('leaves aria-current off the link and the button without it', () => {
      const { rerender } = render(<RecordTitle title="payment-webhook-v2" href="/services/1" />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).not.toHaveAttribute(
        'aria-current',
      );
      rerender(<RecordTitle title="payment-webhook-v2" onClick={() => {}} />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).not.toHaveAttribute(
        'aria-current',
      );
    });
  });

  describe('truncation and outline', () => {
    it('gives the button its own truncation, the heading font and no outline', () => {
      render(<RecordTitle title="payment-webhook-v2" onClick={() => {}} />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveClass(
        'block',
        'max-w-full',
        'truncate',
        '[font:inherit]',
        'outline-none',
      );
    });

    it("aligns the button's text to the start, whichever side that is", () => {
      render(<RecordTitle title="payment-webhook-v2" onClick={() => {}} />);
      const button = screen.getByRole('button', { name: 'payment-webhook-v2' });
      expect(button).toHaveClass('text-start');
      expect(button).not.toHaveClass('text-left');
    });

    it('gives the link no outline', () => {
      render(<RecordTitle title="payment-webhook-v2" href="/services/1" />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveClass('outline-none');
    });

    it('keeps the forced-colours focus outline off the link and the button, for the record to draw', () => {
      const { rerender } = render(<RecordTitle title="payment-webhook-v2" href="/services/1" />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveClass(
        'forced-colors:!outline-none',
      );
      rerender(<RecordTitle title="payment-webhook-v2" onClick={() => {}} />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveClass(
        'forced-colors:!outline-none',
      );
    });
  });

  describe('lines', () => {
    it('truncates to one line by default, on the outer element and on the button', () => {
      const { container } = render(<RecordTitle title="payment-webhook-v2" onClick={() => {}} />);
      expect(container.firstElementChild).toHaveClass('truncate');
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveClass('truncate');
    });

    it.each([
      [2, 'line-clamp-2'],
      [3, 'line-clamp-3'],
    ] as const)('clamps to %i lines, and breaks a long name', (lines, clamp) => {
      const { container } = render(
        <RecordTitle title="payment-webhook-v2" onClick={() => {}} lines={lines} />,
      );
      const button = screen.getByRole('button', { name: 'payment-webhook-v2' });
      for (const element of [container.firstElementChild, button]) {
        expect(element).toHaveClass(clamp, 'break-words');
        expect(element).not.toHaveClass('truncate');
      }
    });

    it("never cuts the title with lines='all'", () => {
      const { container } = render(
        <RecordTitle title="payment-webhook-v2" href="/services/1" lines="all" />,
      );
      const outer = container.firstElementChild!;
      expect(outer).toHaveClass('break-words');
      expect(outer.className).not.toMatch(/truncate|line-clamp/);
    });
  });

  describe('className', () => {
    it('lands on the outer div', () => {
      const { container } = render(
        <RecordTitle title="payment-webhook-v2" href="/services/1" className="text-title-sm" />,
      );
      const outer = container.firstElementChild!;
      expect(outer.tagName).toBe('DIV');
      expect(outer).toHaveClass('text-title-sm', 'm-0', 'min-w-0');
      expect(screen.getByRole('link')).not.toHaveClass('text-title-sm');
    });

    it('lands on the heading when titleAs is given', () => {
      render(
        <RecordTitle
          title="payment-webhook-v2"
          titleAs="h3"
          onClick={() => {}}
          className="text-title-sm"
        />,
      );
      expect(screen.getByRole('heading', { level: 3 })).toHaveClass('text-title-sm', 'm-0');
      expect(screen.getByRole('button')).not.toHaveClass('text-title-sm');
    });
  });

  it('has no accessibility violations as a link', async () => {
    const { container } = render(
      <RecordTitle title="payment-webhook-v2" titleAs="h3" href="/services/1" current />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations as a button', async () => {
    const { container } = render(
      <RecordTitle title="payment-webhook-v2" titleAs="h3" onClick={() => {}} current />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
