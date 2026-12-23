import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { SkipLink } from './SkipLink';

beforeEach(() => {
  // jsdom keeps one window for the whole file, so a hash left by one test
  // would hide a change made by the next.
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
});

afterEach(() => vi.restoreAllMocks());

/** A page with the skip link first, a navigation, and the main content. */
function renderPage(link: ReactNode, main: ReactNode = <main id="main-content">Content</main>) {
  render(
    <>
      {link}
      <nav aria-label="Primary">
        <button type="button">Menu</button>
      </nav>
      {main}
    </>,
  );
  return {
    link: screen.getByRole('link'),
    other: screen.getByRole('button', { name: 'Menu' }),
  };
}

/** Collects errors reported while handling an event, such as a throw in a click handler. */
function collectErrors() {
  const errors: unknown[] = [];
  const onError = (event: ErrorEvent) => {
    errors.push(event.error);
    event.preventDefault();
  };
  window.addEventListener('error', onError);
  return {
    errors,
    stop: () => window.removeEventListener('error', onError),
  };
}

const MODIFIER_FLAGS = ['ctrlKey', 'metaKey', 'shiftKey', 'altKey'] as const;
type ModifierFlag = (typeof MODIFIER_FLAGS)[number];

/**
 * Records whether a click reached the document with its default prevented,
 * and which modifier keys it carried, then prevents it, since jsdom cannot
 * load another page.
 */
function recordClickDefault() {
  const seen: { defaultPrevented?: boolean } & Partial<Record<ModifierFlag, boolean>> = {};
  const record = (event: MouseEvent) => {
    seen.defaultPrevented = event.defaultPrevented;
    for (const flag of MODIFIER_FLAGS) seen[flag] = event[flag];
    event.preventDefault();
  };
  document.addEventListener('click', record);
  return {
    seen,
    stop: () => document.removeEventListener('click', record),
  };
}

describe('SkipLink', () => {
  it('is a link named "Skip to content" to #main-content', () => {
    render(<SkipLink />);
    const link = screen.getByRole('link', { name: 'Skip to content' });
    expect(link).toHaveAccessibleName('Skip to content');
    expect(link).toHaveAttribute('href', '#main-content');
  });

  it('takes its text from children and its target from href', () => {
    render(<SkipLink href="#app-main">Jump to the main content</SkipLink>);
    const link = screen.getByRole('link', { name: 'Jump to the main content' });
    expect(link).toHaveAttribute('href', '#app-main');
    expect(screen.queryByRole('link', { name: 'Skip to content' })).not.toBeInTheDocument();
  });

  it('merges className with its own classes', () => {
    render(<SkipLink className="extra" />);
    const link = screen.getByRole('link', { name: 'Skip to content' });
    expect(link).toHaveClass('extra', 'not-focus:sr-only', 'fixed');
  });

  it('moves focus to the target on click without changing the address', async () => {
    const { link, other } = renderPage(<SkipLink />);
    const main = screen.getByRole('main');
    expect(main).not.toHaveAttribute('tabindex');

    await userEvent.click(link);
    expect(main).toHaveFocus();
    expect(window.location.hash).toBe('');
    expect(main).toHaveAttribute('tabindex', '-1');

    // Once focus leaves, a click on empty page space must not focus the content.
    await userEvent.click(other);
    expect(other).toHaveFocus();
    expect(main).not.toHaveAttribute('tabindex');
  });

  it('keeps a tabindex the target already has', async () => {
    const { link, other } = renderPage(
      <SkipLink />,
      // The case under test: content that is already in the tab order, as a
      // scrolling region is.
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      <main id="main-content" tabIndex={0}>
        Content
      </main>,
    );
    const main = screen.getByRole('main');

    await userEvent.click(link);
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute('tabindex', '0');

    await userEvent.click(other);
    expect(main).toHaveAttribute('tabindex', '0');
  });

  it('reads the target id from a percent-encoded href', async () => {
    const { link } = renderPage(<SkipLink href="#caf%C3%A9" />, <main id="café">Content</main>);
    await userEvent.click(link);
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('');
  });

  it('does nothing, and does not throw, when no element has the id', async () => {
    const { errors, stop } = collectErrors();
    const { link } = renderPage(<SkipLink href="#nowhere" />);
    await userEvent.click(link);
    stop();
    expect(errors).toEqual([]);
    expect(link).toHaveFocus();
    expect(screen.getByRole('main')).not.toHaveFocus();
    expect(window.location.hash).toBe('');
  });

  it('does not throw on a malformed href, and reads its raw id', async () => {
    const { errors, stop } = collectErrors();
    const { link } = renderPage(<SkipLink href="#%E0%A4%A" />, <main id="%E0%A4%A">Content</main>);
    await userEvent.click(link);
    stop();
    expect(errors).toEqual([]);
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('');
  });

  it('moves focus to the target when Enter is pressed on it', async () => {
    const { link } = renderPage(<SkipLink />);
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
    expect(window.location.hash).toBe('');
  });

  it.each([
    { key: 'Control', flag: 'ctrlKey' },
    { key: 'Meta', flag: 'metaKey' },
    { key: 'Shift', flag: 'shiftKey' },
    { key: 'Alt', flag: 'altKey' },
  ] as const)('leaves a click with $key held ($flag) to the browser', async ({ key, flag }) => {
    const user = userEvent.setup();
    const { link } = renderPage(<SkipLink />);
    const main = screen.getByRole('main');
    const { seen, stop } = recordClickDefault();

    await user.keyboard(`{${key}>}`);
    await user.click(link);
    await user.keyboard(`{/${key}}`);
    stop();

    // The click carried the key under test, and only that one.
    for (const other of MODIFIER_FLAGS) expect(seen[other]).toBe(other === flag);
    expect(seen.defaultPrevented).toBe(false);
    expect(main).not.toHaveFocus();
    expect(main).not.toHaveAttribute('tabindex');
  });

  it('cancels a plain click on a hash link', async () => {
    const { link } = renderPage(<SkipLink />);
    const { seen, stop } = recordClickDefault();
    await userEvent.click(link);
    stop();
    expect(seen.defaultPrevented).toBe(true);
  });

  it('leaves a click on an href that does not start with # to the browser', async () => {
    const { link } = renderPage(<SkipLink href="/main-content" />);
    const { seen, stop } = recordClickDefault();
    await userEvent.click(link);
    stop();
    expect(seen.defaultPrevented).toBe(false);
    expect(screen.getByRole('main')).not.toHaveFocus();
  });

  it("calls the caller's onClick", async () => {
    const onClick = vi.fn();
    const { link } = renderPage(<SkipLink onClick={onClick} />);
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it("leaves focus where it was when the caller's onClick prevents the default", async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { link } = renderPage(<SkipLink onClick={onClick} />);
    const main = screen.getByRole('main');
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(link).toHaveFocus();
    expect(main).not.toHaveFocus();
    expect(main).not.toHaveAttribute('tabindex');
  });

  it('forwards its ref to the link', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(<SkipLink ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('link', { name: 'Skip to content' }));
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <>
        <SkipLink />
        <main id="main-content">Content</main>
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
