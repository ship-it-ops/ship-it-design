import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, type MouseEvent, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import {
  Anchor,
  isInternalHref,
  LinkProvider,
  normaliseHref,
  useLinkComponent,
  type LinkComponentProps,
} from './LinkProvider';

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

function withProvider(children: ReactNode) {
  return <LinkProvider component={StubLink}>{children}</LinkProvider>;
}

function isRouted(name: string) {
  return screen.getByRole('link', { name }).hasAttribute('data-router');
}

describe('Anchor', () => {
  it('renders a plain <a href> with no provider', () => {
    render(<Anchor href="/docs">Docs</Anchor>);
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('href', '/docs');
    expect(link).not.toHaveAttribute('data-router');
  });

  it('renders the provided component for an internal href', () => {
    render(withProvider(<Anchor href="/docs">Docs</Anchor>));
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/docs');
  });

  it('treats a relative path and a query as internal', () => {
    render(
      withProvider(
        <>
          <Anchor href="settings">Relative</Anchor>
          <Anchor href="?page=2">Query</Anchor>
        </>,
      ),
    );
    expect(isRouted('Relative')).toBe(true);
    expect(isRouted('Query')).toBe(true);
  });

  it.each([
    ['https', 'https://example.com'],
    ['mailto', 'mailto:someone@example.com'],
    ['tel', 'tel:+15555550100'],
    ['protocol-relative', '//example.com'],
    ['hash-only', '#section'],
    ['slash then backslash', '/\\evil.example'],
    ['two backslashes', '\\\\evil.example'],
    ['leading space before https', ' https://evil.example'],
    ['leading tab before javascript', '\tjavascript:alert(1)'],
  ])('renders a plain <a> for a %s href', (_label, href) => {
    render(withProvider(<Anchor href={href}>Out</Anchor>));
    const link = screen.getByRole('link', { name: 'Out' });
    expect(link).not.toHaveAttribute('data-router');
  });

  it('renders a plain <a> for target="_blank"', () => {
    render(
      withProvider(
        <Anchor href="/docs" target="_blank" rel="noreferrer">
          Docs
        </Anchor>,
      ),
    );
    expect(isRouted('Docs')).toBe(false);
  });

  it('renders the provided component for target="_self"', () => {
    render(
      withProvider(
        <Anchor href="/docs" target="_self">
          Docs
        </Anchor>,
      ),
    );
    expect(isRouted('Docs')).toBe(true);
  });

  it('renders a plain <a> for a download link', () => {
    render(
      withProvider(
        <Anchor href="/report.csv" download>
          Report
        </Anchor>,
      ),
    );
    expect(isRouted('Report')).toBe(false);
  });

  it('forwards the ref to the anchor without a provider', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <Anchor ref={ref} href="/docs">
        Docs
      </Anchor>,
    );
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Docs' }));
  });

  it('forwards the ref to the anchor through the provided component', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      withProvider(
        <Anchor ref={ref} href="/docs">
          Docs
        </Anchor>,
      ),
    );
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Docs' }));
    expect(ref.current).toHaveAttribute('data-router');
  });

  it('passes className and aria-current through to the provided component', () => {
    render(
      withProvider(
        <Anchor href="/docs" className="nav-item" aria-current="page">
          Docs
        </Anchor>,
      ),
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveClass('nav-item');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('fires an onClick passed to Anchor', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
    render(
      withProvider(
        <Anchor href="/docs" onClick={onClick}>
          Docs
        </Anchor>,
      ),
    );
    await user.click(screen.getByRole('link', { name: 'Docs' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      withProvider(
        <nav aria-label="Main">
          <Anchor href="/docs" aria-current="page">
            Docs
          </Anchor>
          <Anchor href="https://example.com">External</Anchor>
        </nav>,
      ),
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('useLinkComponent', () => {
  function Probe() {
    return <span>{useLinkComponent() === StubLink ? 'stub' : 'none'}</span>;
  }

  it('returns null with no provider and the component inside one', () => {
    const { unmount } = render(<Probe />);
    expect(screen.getByText('none')).toBeInTheDocument();
    unmount();
    render(withProvider(<Probe />));
    expect(screen.getByText('stub')).toBeInTheDocument();
  });
});

describe('isInternalHref', () => {
  it('rejects empty and missing values', () => {
    expect(isInternalHref(undefined)).toBe(false);
    expect(isInternalHref('')).toBe(false);
    expect(isInternalHref(' \t\n')).toBe(false);
  });

  it('reads values the way a browser does', () => {
    expect(isInternalHref('/\\evil.example')).toBe(false);
    expect(isInternalHref('\\\\evil.example')).toBe(false);
    expect(isInternalHref('/\t/evil.example')).toBe(false);
    expect(isInternalHref('java\nscript:alert(1)')).toBe(false);
    expect(isInternalHref('\u0001https://evil.example')).toBe(false);
    expect(isInternalHref('/docs/intro')).toBe(true);
  });
});

describe('normaliseHref', () => {
  it.each([
    ['a tab inside a scheme', 'java\tscript:alert(1)', 'javascript:alert(1)'],
    ['a newline inside a scheme', 'java\nscript:alert(1)', 'javascript:alert(1)'],
    ['a carriage return inside a path', '/do\rcs', '/docs'],
    ['a tab between two slashes', '/\t/evil.example', '//evil.example'],
    ['leading spaces and tabs', ' \tjavascript:alert(1)', 'javascript:alert(1)'],
    ['a leading control character', '\u0001https://evil.example', 'https://evil.example'],
    ['a leading NUL', '\u0000javascript:alert(1)', 'javascript:alert(1)'],
    ['trailing control characters and spaces', '/docs\u0001 \u001f', '/docs'],
    ['a slash then a backslash', '/\\evil.example', '//evil.example'],
    ['two backslashes', '\\\\evil.example', '//evil.example'],
    ['a backslash inside a path', '/a\\b', '/a/b'],
  ])('reads %s the way a browser does', (_label, href, expected) => {
    expect(normaliseHref(href)).toBe(expected);
  });

  it('keeps spaces and control characters that are inside the value', () => {
    expect(normaliseHref('/a b\u0001c')).toBe('/a b\u0001c');
  });

  it('does not change case, or a value that needs no change', () => {
    expect(normaliseHref('HTTPS://A.Example/Path?q=1#Frag')).toBe(
      'HTTPS://A.Example/Path?q=1#Frag',
    );
  });

  it('returns an empty string for a value of only spaces and control characters', () => {
    expect(normaliseHref('')).toBe('');
    expect(normaliseHref(' \t\n\u0000')).toBe('');
  });

  it('reads a value with 50,000 spaces inside it in under 200 ms', () => {
    // A value from data can be any length. Trimming with a pattern that ends in `+$` tries the
    // trailing run again from every space inside the value, which took seconds for this one.
    const href = `/a${' '.repeat(50_000)}b`;
    // Processor time, the fastest of three runs: a slow trim uses it on every run, while a busy
    // machine, such as a CI runner with every package's tests running at once, only makes the
    // work wait. The limit stays where it is; do not raise it.
    let read = '';
    const times = [0, 1, 2].map(() => {
      const start = process.cpuUsage();
      read = normaliseHref(href);
      const used = process.cpuUsage(start);
      return (used.user + used.system) / 1000;
    });
    expect(read).toBe(href);
    expect(Math.min(...times)).toBeLessThan(200);
  });
});
