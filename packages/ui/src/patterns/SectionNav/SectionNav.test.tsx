import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';

import { SectionNav, type SectionNavItem, type SectionNavProps } from './SectionNav';

const navigate = vi.fn<(href: string) => void>();

// Behaves as a router's link does: it calls the `onClick` it is given first,
// does nothing more when that handler prevented the click's default, and
// otherwise records the address instead of letting the browser load the page.
const RouterLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function RouterLink(
  { children, href, onClick, ...props },
  ref,
) {
  return (
    <a
      {...props}
      href={href}
      ref={ref}
      data-router=""
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

const sections: SectionNavItem[] = [
  { id: 'general', label: 'General', href: '/settings/general' },
  { id: 'members', label: 'Members', href: '/settings/members' },
  { id: 'billing', label: 'Billing', href: '/settings/billing' },
  { id: 'help', label: 'Help', href: 'https://example.com' },
];

type NavProps = Partial<SectionNavProps>;

function tree(props: NavProps) {
  return (
    <LinkProvider component={RouterLink}>
      <SectionNav label="Settings" items={sections} {...props} />
    </LinkProvider>
  );
}

/** Renders a SectionNav inside the stub router's `LinkProvider`; `rerenderNav` keeps the provider. */
function renderNav(props: NavProps = {}) {
  const result = render(tree(props));
  return { ...result, rerenderNav: (next: NavProps) => result.rerender(tree(next)) };
}

/** The list of links and the element around it: the scroller, or the nav itself. */
function listParts() {
  const nav = screen.getByRole('navigation');
  const list = within(nav).getByRole('list');
  return { nav, list, items: within(list).getAllByRole('listitem') };
}

const cleanups: (() => void)[] = [];

beforeEach(() => navigate.mockReset());

afterEach(() => {
  for (const undo of cleanups.splice(0).reverse()) undo();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/**
 * Records whether each click that reaches the document had its default
 * prevented, then cancels it so jsdom does not try to load the address.
 */
function recordClicks() {
  const prevented: boolean[] = [];
  const listener = (event: MouseEvent) => {
    prevented.push(event.defaultPrevented);
    event.preventDefault();
  };
  document.addEventListener('click', listener);
  cleanups.push(() => document.removeEventListener('click', listener));
  return prevented;
}

describe('SectionNav', () => {
  it('is a navigation landmark named by label', () => {
    renderNav({ label: 'Workspace settings' });
    expect(screen.getByRole('navigation', { name: 'Workspace settings' })).toBeInTheDocument();
  });

  it('renders one link per item, in order, through the app link component for an internal address', () => {
    renderNav();
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual([
      'General',
      'Members',
      'Billing',
      'Help',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/settings/general',
      '/settings/members',
      '/settings/billing',
      'https://example.com',
    ]);
    for (const link of links.slice(0, 3)) expect(link).toHaveAttribute('data-router');
    expect(screen.getByRole('link', { name: 'Help' })).not.toHaveAttribute('data-router');
    expect(listParts().items).toHaveLength(4);
  });

  it('draws each link as an underline tab, with a focus outline inside it', () => {
    renderNav();
    expect(screen.getByRole('link', { name: 'General' })).toHaveClass(
      'border-b-2',
      'data-[state=active]:border-accent',
      'shrink-0',
      'whitespace-nowrap',
      'focus-visible:outline-hidden',
      'focus-visible:-outline-offset-2',
      'aria-disabled:cursor-not-allowed',
      'aria-disabled:opacity-40',
    );
  });

  it('marks the item matching value as the current page, and no other', () => {
    renderNav({ value: 'members' });
    const current = screen.getByRole('link', { name: 'Members' });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(current).toHaveAttribute('data-state', 'active');
    for (const name of ['General', 'Billing', 'Help']) {
      const link = screen.getByRole('link', { name });
      expect(link).not.toHaveAttribute('aria-current');
      expect(link).not.toHaveAttribute('data-state');
    }
  });

  it('marks the current link aria-current="true" with ariaCurrent="true"', () => {
    renderNav({ value: 'members', ariaCurrent: 'true' });
    const current = screen.getByRole('link', { name: 'Members' });
    expect(current).toHaveAttribute('aria-current', 'true');
    expect(current).toHaveAttribute('data-state', 'active');
  });

  it.each([
    { name: 'a value that matches no item', value: 'audit' },
    { name: 'no value', value: undefined },
  ])('marks no link current for $name', ({ value }) => {
    renderNav({ value });
    for (const link of screen.getAllByRole('link')) {
      expect(link).not.toHaveAttribute('aria-current');
      expect(link).not.toHaveAttribute('data-state');
    }
  });

  it('names a link with its badge as a separate word, after the label', () => {
    renderNav({
      items: [sections[0]!, { id: 'billing', label: 'Billing', href: '/b', badge: 3 }],
    });
    const link = screen.getByRole('link', { name: 'Billing 3' });
    expect(link.querySelector(':scope > span')).toBe(within(link).getByText('3'));
  });

  it('shows a badge of 0', () => {
    renderNav({ items: [{ id: 'drafts', label: 'Drafts', href: '/d', badge: 0 }] });
    const link = screen.getByRole('link', { name: 'Drafts 0' });
    expect(link.querySelector(':scope > span')).toBe(within(link).getByText('0'));
  });

  it.each([
    { name: 'false', badge: false },
    { name: 'an empty string', badge: '' },
  ])('renders no badge element for $name', ({ badge }) => {
    renderNav({ items: [{ id: 'drafts', label: 'Drafts', href: '/d', badge }] });
    const link = screen.getByRole('link', { name: 'Drafts' });
    // The tap area is the only element beside the label.
    expect(link.querySelectorAll(':scope > :not([data-tap-area])')).toHaveLength(0);
    expect(link.textContent).toBe('Drafts');
  });

  it('points the ref at the nav and merges className', () => {
    const ref = createRef<HTMLElement>();
    render(<SectionNav ref={ref} label="Settings" items={sections} className="custom-nav" />);
    const nav = screen.getByRole('navigation', { name: 'Settings' });
    expect(ref.current).toBe(nav);
    expect(nav).toHaveClass('custom-nav', 'flex', 'min-w-0', 'flex-col');
  });
});

describe('a disabled SectionNav link', () => {
  const items: SectionNavItem[] = [
    { id: 'general', label: 'General', href: '/settings/general' },
    { id: 'members', label: 'Members', href: '/settings/members', disabled: true },
    { id: 'billing', label: 'Billing', href: '/settings/billing' },
  ];

  it('keeps its href and is aria-disabled, where an enabled link is not', () => {
    renderNav({ items });
    const disabled = screen.getByRole('link', { name: 'Members' });
    expect(disabled).toHaveAttribute('href', '/settings/members');
    expect(disabled).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('link', { name: 'General' })).not.toHaveAttribute('aria-disabled');
  });

  it('does not reach the router link navigation when clicked, where an enabled link does', async () => {
    renderNav({ items });
    await userEvent.click(screen.getByRole('link', { name: 'Members' }));
    expect(navigate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('link', { name: 'General' }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/settings/general');
  });

  it('does not navigate on Enter, where an enabled link does', async () => {
    renderNav({ items });
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'General' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Members' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('leaves the click of Enter with its default prevented, where an enabled link does not', async () => {
    const prevented = recordClicks();
    // No provider: a plain link leaves the click alone unless SectionNav cancels it.
    render(<SectionNav label="Settings" items={items} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await userEvent.tab();
    expect(screen.getByRole('link', { name: 'Members' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(prevented).toEqual([false, true]);
  });

  it('is reached by Tab once, in order with the other links', async () => {
    renderNav({ items });
    for (const name of ['General', 'Members', 'Billing']) {
      await userEvent.tab();
      expect(screen.getByRole('link', { name })).toHaveFocus();
    }
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });
});

describe('SectionNav layout', () => {
  it('marks no element of a row with data-tabs-layout and scrolls its list in a relative wrapper', () => {
    const { container } = renderNav();
    const { nav, list } = listParts();
    expect(container.querySelector('[data-tabs-layout]')).toBeNull();
    const scroller = list.parentElement as HTMLElement;
    expect(scroller).not.toBe(nav);
    expect(scroller.parentElement).toBe(nav);
    expect(scroller).toHaveClass('overflow-x-auto', 'relative');
    expect(list).toHaveClass('w-max', 'min-w-full', 'border-b');
  });

  it('ignores collapseBelow on a row', () => {
    const { container } = renderNav({ collapseBelow: 'md' });
    expect(container.querySelector('[data-tabs-layout]')).toBeNull();
  });

  it.each([
    {
      name: 'orientation="vertical"',
      props: { orientation: 'vertical' as const },
      layout: 'vertical',
    },
    {
      name: 'orientation="vertical" collapseBelow="md"',
      props: { orientation: 'vertical' as const, collapseBelow: 'md' as const },
      layout: 'vertical-md',
    },
  ])(
    'with $name, marks every element carrying a tabs-vertical: class with data-tabs-layout="$layout"',
    ({ props, layout }) => {
      const { container } = renderNav(props);
      const { nav, list, items } = listParts();
      const links = screen.getAllByRole('link');
      const styled = Array.from(container.querySelectorAll('*')).filter((element) =>
        (element.getAttribute('class') ?? '').includes('tabs-vertical:'),
      );
      expect(styled).toEqual(expect.arrayContaining([nav, list, ...items, ...links]));
      for (const element of styled) {
        expect(element).toHaveAttribute('data-tabs-layout', layout);
      }
      for (const item of items) expect(item).toHaveClass('flex', 'tabs-vertical:flex-col');
      expect(nav).toHaveClass('tabs-vertical:flex-row');
      expect(list).toHaveClass('tabs-vertical:flex-col', 'tabs-vertical:border-e');
      for (const link of links) expect(link).toHaveClass('tabs-vertical:border-e-2');
    },
  );

  it('puts no scroller around the list of an unfolding column', () => {
    renderNav({ orientation: 'vertical' });
    const { nav, list } = listParts();
    expect(list.parentElement).toBe(nav);
  });

  it('puts a scroller around the list of a folding column', () => {
    renderNav({ orientation: 'vertical', collapseBelow: 'md' });
    const { nav, list } = listParts();
    const scroller = list.parentElement as HTMLElement;
    expect(scroller).not.toBe(nav);
    expect(scroller.parentElement).toBe(nav);
    expect(scroller).toHaveAttribute('data-tabs-layout', 'vertical-md');
    expect(scroller).toHaveClass('overflow-x-auto', 'relative', 'tabs-vertical:overflow-visible');
  });
});

describe('SectionNav width of a column', () => {
  it('grows the list of a column to the width of the nav', () => {
    renderNav({ orientation: 'vertical' });
    expect(listParts().list).toHaveClass('tabs-vertical:flex-1');
  });

  it('grows the scroller of a folding column too', () => {
    renderNav({ orientation: 'vertical', collapseBelow: 'md' });
    const { list } = listParts();
    expect(list).toHaveClass('tabs-vertical:flex-1');
    expect(list.parentElement).toHaveClass('tabs-vertical:flex-1');
  });
});

describe('SectionNav space under a row', () => {
  const STRIP_SPACE = 'pb-[var(--strip-space,0px)]';
  const NO_SPACE_IN_COLUMN = 'tabs-vertical:[--strip-space:0px]';

  /** The classes that pad the nav, under any variant. */
  const paddingClasses = (nav: HTMLElement) =>
    Array.from(nav.classList).filter((name) => /(^|:)p[by]?-/.test(name));

  it('comes from --strip-space', () => {
    renderNav();
    const { nav } = listParts();
    expect(nav).toHaveClass(STRIP_SPACE);
    expect(nav).not.toHaveClass(NO_SPACE_IN_COLUMN);
  });

  it('is there for a folded column, and is zero while it is a column', () => {
    renderNav({ orientation: 'vertical', collapseBelow: 'md' });
    expect(listParts().nav).toHaveClass(STRIP_SPACE, NO_SPACE_IN_COLUMN);
  });

  it('is absent from a nav that is always a column', () => {
    renderNav({ orientation: 'vertical' });
    const { nav } = listParts();
    expect(nav).not.toHaveClass(STRIP_SPACE);
    expect(nav).not.toHaveClass(NO_SPACE_IN_COLUMN);
  });

  // A `tabs-vertical:pb-*` class left on the nav would beat the caller's class in the column.
  it.each([
    { name: 'a row', props: {}, className: 'pb-4' },
    {
      name: 'a folding column',
      props: { orientation: 'vertical' as const, collapseBelow: 'md' as const },
      className: 'pb-4',
    },
    {
      name: 'a folding column',
      props: { orientation: 'vertical' as const, collapseBelow: 'md' as const },
      className: 'p-4',
    },
  ])("leaves only the caller's $className to pad $name", ({ props, className }) => {
    renderNav({ ...props, className });
    expect(paddingClasses(listParts().nav)).toEqual([className]);
  });
});

describe('SectionNav scrolling the current link into view', () => {
  /**
   * jsdom lays nothing out, so the sizes the effect reads are stubbed on
   * `HTMLElement.prototype` and restored after the test: every element is a
   * window of `clientWidth()`, 200px by default, on `scrollWidth` pixels of
   * content, and the current link sits at `left` and is `width` wide.
   */
  function stubLayout({
    left,
    width = 80,
    scrollWidth = 600,
    clientWidth = () => 200,
  }: {
    left: number;
    width?: number;
    scrollWidth?: number;
    clientWidth?: () => number;
  }) {
    const stub = (name: string, get: (this: HTMLElement) => number) => {
      const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
      Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
      cleanups.push(() => {
        if (original) Object.defineProperty(HTMLElement.prototype, name, original);
        else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
      });
    };
    stub('scrollWidth', () => scrollWidth);
    stub('clientWidth', clientWidth);
    stub('offsetLeft', function () {
      return this.hasAttribute('aria-current') ? left : 0;
    });
    stub('offsetWidth', function () {
      return this.hasAttribute('aria-current') ? width : 0;
    });
  }

  const scroller = () => listParts().list.parentElement as HTMLElement;

  it('centres a current link that lies outside the strip on mount, without scrollIntoView', () => {
    stubLayout({ left: 450 });
    const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    renderNav({ value: 'billing' });
    const { scrollLeft } = scroller();
    expect(scrollLeft).toBeLessThanOrEqual(450);
    expect(scrollLeft + 200).toBeGreaterThanOrEqual(530);
    expect(scrollLeft).toBe(390);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('clamps the scroll to the end of the strip', () => {
    stubLayout({ left: 560, width: 40 });
    renderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(400);
  });

  it('leaves the strip alone when the current link is already in view', () => {
    stubLayout({ left: 100 });
    renderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(0);
  });

  it('writes no scroll to a strip that fits, where it writes one to a strip that overflows', () => {
    const writeScroll = vi.spyOn(HTMLElement.prototype, 'scrollLeft', 'set');
    stubLayout({ left: 450, scrollWidth: 200 });
    renderNav({ value: 'billing' });
    expect(writeScroll).not.toHaveBeenCalled();
    cleanup();
    stubLayout({ left: 450 });
    renderNav({ value: 'billing' });
    expect(writeScroll).toHaveBeenCalledWith(390);
  });

  it('scrolls again when value changes', () => {
    stubLayout({ left: 450 });
    const { rerenderNav } = renderNav({ value: 'general' });
    scroller().scrollLeft = 0;
    rerenderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(390);
  });

  it('does not scroll again for a new items array holding the same items', () => {
    stubLayout({ left: 450 });
    const { rerenderNav } = renderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(390);
    scroller().scrollLeft = 0;
    rerenderNav({ value: 'billing', items: [...sections] });
    expect(scroller().scrollLeft).toBe(0);
  });

  it("scrolls again when the items' ids change", () => {
    stubLayout({ left: 450 });
    const { rerenderNav } = renderNav({ value: 'billing' });
    scroller().scrollLeft = 0;
    rerenderNav({
      value: 'billing',
      items: [...sections, { id: 'audit', label: 'Audit log', href: '/settings/audit' }],
    });
    expect(scroller().scrollLeft).toBe(390);
  });

  it('scrolls again when the strip changes width, and only then', () => {
    const callbacks = new Set<() => void>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private callback: () => void) {}
        observe() {
          callbacks.add(this.callback);
        }
        unobserve() {}
        disconnect() {
          callbacks.delete(this.callback);
        }
      },
    );
    const resize = () => act(() => callbacks.forEach((callback) => callback()));
    let clientWidth = 600;
    stubLayout({ left: 450, clientWidth: () => clientWidth });
    const { unmount } = renderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(0);
    clientWidth = 200;
    resize();
    expect(scroller().scrollLeft).toBe(390);
    scroller().scrollLeft = 0;
    resize();
    expect(scroller().scrollLeft).toBe(0);
    unmount();
    expect(callbacks.size).toBe(0);
  });

  it('works where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    stubLayout({ left: 450 });
    renderNav({ value: 'billing' });
    expect(scroller().scrollLeft).toBe(390);
  });
});

describe('SectionNav accessibility', () => {
  it('has no a11y violations for a row with a badge and a disabled item', async () => {
    const { container } = renderNav({
      value: 'general',
      items: [
        { id: 'general', label: 'General', href: '/settings/general' },
        { id: 'billing', label: 'Billing', href: '/settings/billing', badge: 2 },
        { id: 'danger', label: 'Danger zone', href: '/settings/danger', disabled: true },
      ],
    });
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations for a column', async () => {
    const { container } = renderNav({ value: 'members', orientation: 'vertical' });
    expect(await axe(container)).toHaveNoViolations();
  });
});
