import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, createRef, forwardRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  MenuLinkItem,
} from '../../components/DropdownMenu';
import { Anchor, LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../components/Tooltip';
import { FLIP_IN_RTL } from '../../utils/direction';
import { NavItem, NavSection, useNavRail } from '../Sidebar';

import { AppShell, type AppShellProps } from './AppShell';

/** Records each address the router link below navigates to. */
const navigate = vi.fn<(href: string) => void>();

// Behaves as a router's link does: it calls the `onClick` it is given, leaves
// the click alone when that handler prevented its default, leaves a modified
// click to the browser, and otherwise navigates on the client instead of
// letting the browser load the page. A stub that let the default through
// could not show whether the drawer closes for a real router, which always
// prevents the default of a plain click before the drawer sees it.
const RouterLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function RouterLink(
  { href, onClick, children, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

const navigation = (
  <NavSection label="Workspace">
    <NavItem icon="⌂" label="Home" href="/home" active />
    <NavItem icon="$" label="Billing" href="/billing" />
    <NavItem icon="▣" label="Archive" href="/archive" disabled />
  </NavSection>
);

type ShellProps = Omit<AppShellProps, 'nav'> & { nav?: AppShellProps['nav'] };

function shell(props: ShellProps = {}) {
  return (
    <LinkProvider component={RouterLink}>
      <AppShell
        nav={navigation}
        brand={<span>Acme</span>}
        account={<span>Signed in as Ada</span>}
        {...props}
      >
        <h1>Dashboard</h1>
        <p>Page content</p>
      </AppShell>
    </LinkProvider>
  );
}

function renderShell(props: ShellProps = {}) {
  return render(shell(props));
}

/** The rail. Only reachable this way while the drawer is closed. */
function getRail() {
  return screen.getByRole('navigation', { name: 'Primary' });
}

async function openDrawer(name = 'Open navigation') {
  const button = screen.getByRole('button', { name });
  await userEvent.click(button);
  const dialog = await screen.findByRole('dialog');
  return { button, dialog };
}

/** Whether the drawer is mounted, even while a menu over it hides it from the accessibility tree. */
function drawerIsOpen() {
  return screen.queryByRole('dialog', { hidden: true }) !== null;
}

/** jsdom cannot load another page: cancels any click the app left to the browser. */
function cancelPageLoads() {
  const cancel = (event: MouseEvent) => event.preventDefault();
  document.addEventListener('click', cancel);
  return () => document.removeEventListener('click', cancel);
}

/**
 * A `window.matchMedia` stand-in for a window whose width the test changes.
 * `cross` tells every listener whether the window now matches its query, as a
 * browser does when the width passes the breakpoint. `matches` is what a list
 * says before that.
 */
function stubMatchMedia(matches = false) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const list = {
    matches,
    addEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.add(listener);
    },
    removeEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.delete(listener);
    },
  };
  const matchMedia = vi.fn((_query: string) => list);
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia;
  const cross = (next: boolean) => {
    list.matches = next;
    const event = { matches: next } as MediaQueryListEvent;
    act(() => [...listeners].forEach((listener) => listener(event)));
  };
  return { matchMedia, listeners, cross };
}

function expectVisuallyHidden(element: HTMLElement) {
  expect(element).toHaveStyle({ position: 'absolute', width: '1px', height: '1px' });
}

const setupMatchMedia = window.matchMedia;

beforeEach(() => navigate.mockReset());
afterEach(() => {
  window.matchMedia = setupMatchMedia;
  vi.restoreAllMocks();
});

describe('AppShell', () => {
  describe('skip link', () => {
    it('is the first link in the document and moves focus to <main id="main-content">', async () => {
      renderShell();
      const [first] = screen.getAllByRole('link');
      expect(first).toHaveAccessibleName('Skip to content');
      expect(first).toHaveAttribute('href', '#main-content');

      await userEvent.tab();
      expect(first).toHaveFocus();

      await userEvent.click(first!);
      const main = screen.getByRole('main');
      expect(main).toHaveAttribute('id', 'main-content');
      expect(main).toHaveFocus();
    });
  });

  describe('landmarks', () => {
    it('has one navigation, named "Primary", holding the brand, the account slot and the collapse button', () => {
      renderShell();
      const navigations = screen.getAllByRole('navigation');
      expect(navigations).toHaveLength(1);
      const rail = navigations[0]!;
      expect(rail).toHaveAccessibleName('Primary');
      expect(within(rail).getByText('Acme')).toBeInTheDocument();
      expect(within(rail).getByText('Signed in as Ada')).toBeInTheDocument();
      expect(within(rail).getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();
      expect(within(rail).getByRole('link', { name: 'Billing' })).toBeInTheDocument();
    });

    it('makes the phone bar the one banner, holding the menu button and the brand', () => {
      renderShell();
      const banners = screen.getAllByRole('banner');
      expect(banners).toHaveLength(1);
      const bar = banners[0]!;
      expect(within(bar).getByRole('button', { name: 'Open navigation' })).toBeInTheDocument();
      expect(within(bar).getByText('Acme')).toBeInTheDocument();
    });

    it('names the navigation with navLabel', () => {
      renderShell({ navLabel: 'Main menu' });
      expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Primary' })).not.toBeInTheDocument();
    });

    it('draws the rail as a navigation, with no complementary landmark', () => {
      renderShell();
      expect(screen.getAllByRole('navigation')).toHaveLength(1);
      expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    });

    it('puts the page in <main>, outside the navigation', () => {
      renderShell();
      const main = screen.getByRole('main');
      expect(main).toContainElement(screen.getByRole('heading', { name: 'Dashboard' }));
      expect(main).toContainElement(screen.getByText('Page content'));
      expect(getRail()).not.toContainElement(screen.getByText('Page content'));
    });
  });

  // jsdom runs no media query, so these pin the classes that do the work in a
  // browser.
  describe('layout classes', () => {
    it('shows the phone bar below md and the rail from md up', () => {
      renderShell();
      expect(screen.getByRole('banner')).toHaveClass('md:hidden');
      expect(getRail()).toHaveClass('hidden', 'md:flex');
    });

    it('keeps the skip link target clear of the phone bar and draws no outline around the page', () => {
      renderShell();
      expect(screen.getByRole('main')).toHaveClass(
        'scroll-mt-[52px]',
        'md:scroll-mt-0',
        'focus:outline-none',
      );
    });

    it('draws the same classes without collapseBelow as before it existed, and with "md"', () => {
      const classes = () => ({
        root: screen.getByTestId('shell').className,
        bar: screen.getByRole('banner').className,
        rail: getRail().className,
        main: screen.getByRole('main').className,
      });
      const { rerender } = render(shell({ 'data-testid': 'shell' } as ShellProps));
      const byDefault = classes();
      expect(byDefault.root).toBe('flex min-h-svh flex-col md:flex-row');
      expect(byDefault.bar).toBe(
        'bg-panel border-border text-text z-sticky sticky top-0 flex h-[52px] items-center gap-3 border-b px-3 md:hidden',
      );
      expect(byDefault.main).toBe(
        'min-w-0 flex-1 scroll-mt-[52px] focus:outline-none md:scroll-mt-0',
      );
      expect(getRail()).toHaveClass('hidden', 'md:flex');

      rerender(shell({ 'data-testid': 'shell', collapseBelow: 'md' } as ShellProps));
      expect(classes()).toEqual(byDefault);
    });

    it.each(['sm', 'md', 'lg'] as const)(
      'switches from the bar to the rail at %s with collapseBelow, and at no other width',
      (breakpoint) => {
        renderShell({ collapseBelow: breakpoint, 'data-testid': 'shell' } as ShellProps);
        const parts: [HTMLElement, string][] = [
          [screen.getByTestId('shell'), 'flex-row'],
          [screen.getByRole('banner'), 'hidden'],
          [getRail(), 'flex'],
          [screen.getByRole('main'), 'scroll-mt-0'],
        ];
        for (const [element, utility] of parts) {
          const responsive = [...element.classList].filter((name) => /^(sm|md|lg):/.test(name));
          expect(responsive).toEqual([`${breakpoint}:${utility}`]);
        }
      },
    );

    it('merges mainClassName onto <main>, and className onto the root only', () => {
      renderShell({ mainClassName: 'bg-panel flex-none', className: 'custom' });
      const main = screen.getByRole('main');
      expect(main).toHaveClass('bg-panel', 'flex-none', 'min-w-0', 'scroll-mt-[52px]');
      expect(main).not.toHaveClass('flex-1');
      expect(main).not.toHaveClass('custom');
    });

    it("positions the rail's scrolling list, so a hidden label in it cannot widen the page", () => {
      renderShell({ brand: undefined });
      expect(getRail().firstElementChild).toHaveClass('relative', 'overflow-y-auto');
    });
  });

  describe('tooltips in the page', () => {
    it("open with the application's TooltipProvider, not the shell's", async () => {
      render(
        <TooltipProvider delayDuration={0}>
          <AppShell nav={navigation}>
            <Tooltip>
              <TooltipTrigger>Details</TooltipTrigger>
              <TooltipContent>Opens at once</TooltipContent>
            </Tooltip>
          </AppShell>
        </TooltipProvider>,
      );
      await userEvent.hover(screen.getByRole('button', { name: 'Details' }));
      // The shell's own provider waits 300ms before opening a tooltip on
      // hover, so a tooltip found well before that took the application's
      // delay of 0.
      expect(await screen.findByRole('tooltip', {}, { timeout: 150 })).toHaveTextContent(
        'Opens at once',
      );
    });
  });

  describe('railTheme', () => {
    it('sets data-theme on the rail and on the phone bar', () => {
      renderShell({ railTheme: 'dark' });
      expect(getRail()).toHaveAttribute('data-theme', 'dark');
      expect(screen.getByRole('banner')).toHaveAttribute('data-theme', 'dark');
    });

    it('sets no data-theme without it', () => {
      renderShell();
      expect(getRail()).not.toHaveAttribute('data-theme');
      expect(screen.getByRole('banner')).not.toHaveAttribute('data-theme');
    });
  });

  describe('collapse', () => {
    it('names the collapse button by its action and gives it no aria-expanded', () => {
      renderShell();
      const button = screen.getByRole('button', { name: 'Collapse sidebar' });
      expect(button).not.toHaveAttribute('aria-expanded');
    });

    it('mirrors the icon of the collapse button in right-to-left, and not the menu icon', () => {
      renderShell();
      const collapse = screen.getByRole('button', { name: 'Collapse sidebar' });
      expect(collapse.querySelector('svg')).toHaveClass(FLIP_IN_RTL);
      const menu = screen.getByRole('button', { name: 'Open navigation' });
      expect(menu.querySelector('svg')).not.toHaveClass(FLIP_IN_RTL);
    });

    it('collapses from the keyboard, keeping focus on the same button', async () => {
      const onCollapsedChange = vi.fn();
      renderShell({ onCollapsedChange });
      const rail = getRail();
      expect(rail).toHaveClass('w-[240px]');
      expect(rail).not.toHaveClass('w-[56px]');
      expect(rail).not.toHaveAttribute('data-collapsed');

      const button = screen.getByRole('button', { name: 'Collapse sidebar' });
      act(() => button.focus());
      await userEvent.keyboard('{Enter}');

      expect(button).toHaveFocus();
      expect(button).toHaveAccessibleName('Expand sidebar');
      expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBe(button);
      expect(rail).toHaveClass('w-[56px]');
      expect(rail).not.toHaveClass('w-[240px]');
      expect(rail).toHaveAttribute('data-collapsed', 'true');
      expect(onCollapsedChange).toHaveBeenCalledTimes(1);
      expect(onCollapsedChange).toHaveBeenCalledWith(true);

      await userEvent.keyboard('{Enter}');
      expect(button).toHaveFocus();
      expect(button).toHaveAccessibleName('Collapse sidebar');
      expect(rail).toHaveClass('w-[240px]');
      expect(rail).not.toHaveAttribute('data-collapsed');
      expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
    });

    it('only calls the handler when collapsed is given', async () => {
      const onCollapsedChange = vi.fn();
      const { rerender } = renderShell({ collapsed: false, onCollapsedChange });
      await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
      expect(onCollapsedChange).toHaveBeenCalledWith(true);
      expect(getRail()).toHaveClass('w-[240px]');
      expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();

      rerender(shell({ collapsed: true, onCollapsedChange }));
      expect(getRail()).toHaveClass('w-[56px]');
      expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument();
    });

    it('renders the collapse button only while collapsible', () => {
      const { rerender } = renderShell();
      expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();
      rerender(shell({ collapsible: false }));
      expect(screen.queryByRole('button', { name: 'Collapse sidebar' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Expand sidebar' })).not.toBeInTheDocument();
    });
  });

  describe('items in a collapsed rail', () => {
    it('keep their label as their name, hide it visually and show it in a tooltip on focus', async () => {
      renderShell();
      const link = within(getRail()).getByRole('link', { name: 'Billing' });
      expect(within(link).getByText('Billing')).not.toHaveStyle({ position: 'absolute' });

      await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
      expect(link).toHaveAccessibleName('Billing');
      expectVisuallyHidden(within(link).getByText('Billing'));

      act(() => link.focus());
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Billing');
    });
  });

  describe('labels', () => {
    it('renames the skip link, the collapse and expand button, the menu button and the dialog', async () => {
      renderShell({
        labels: {
          skipLink: 'Jump to the page',
          collapse: 'Hide the menu',
          expand: 'Show the menu',
          openNav: 'Menu',
          navTitle: 'Site menu',
        },
      });
      expect(screen.getAllByRole('link')[0]).toHaveAccessibleName('Jump to the page');
      expect(screen.queryByRole('link', { name: 'Skip to content' })).not.toBeInTheDocument();

      const toggle = screen.getByRole('button', { name: 'Hide the menu' });
      await userEvent.click(toggle);
      expect(toggle).toHaveAccessibleName('Show the menu');

      const { dialog } = await openDrawer('Menu');
      expect(dialog).toHaveAccessibleName('Site menu');
    });

    it('keeps the default of a label it is not given', () => {
      renderShell({ labels: { openNav: 'Menu' } });
      expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Skip to content' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument();
    });
  });

  describe('mainId', () => {
    it('gives <main> the id and points the skip link at it', async () => {
      renderShell({ mainId: 'app-main' });
      const main = screen.getByRole('main');
      expect(main).toHaveAttribute('id', 'app-main');
      const skip = screen.getByRole('link', { name: 'Skip to content' });
      expect(skip).toHaveAttribute('href', '#app-main');
      await userEvent.click(skip);
      expect(main).toHaveFocus();
    });
  });

  describe('slots', () => {
    it('render the brand and the account slot in the rail and in the open drawer', async () => {
      renderShell();
      const rail = getRail();
      expect(within(rail).getByText('Acme')).toBeInTheDocument();
      expect(within(rail).getByText('Signed in as Ada')).toBeInTheDocument();
      // The brand, the scrolling body, the account slot and the collapse row.
      expect(rail.children).toHaveLength(4);
      expect(screen.getByRole('banner').children).toHaveLength(2);

      const { dialog } = await openDrawer();
      expect(within(dialog).getByText('Acme')).toBeInTheDocument();
      expect(within(dialog).getByText('Signed in as Ada')).toBeInTheDocument();
      expect(within(dialog).getByRole('navigation').parentElement?.children).toHaveLength(3);
    });

    it('render no wrapper for a slot that is not given', async () => {
      renderShell({ brand: undefined, account: undefined });
      const rail = getRail();
      expect(screen.queryByText('Acme')).not.toBeInTheDocument();
      expect(screen.queryByText('Signed in as Ada')).not.toBeInTheDocument();
      // The scrolling body and the collapse row.
      expect(rail.children).toHaveLength(2);
      expect(rail.firstElementChild).toContainElement(
        within(rail).getByRole('link', { name: 'Billing' }),
      );
      expect(screen.getByRole('banner').children).toHaveLength(1);

      const { dialog } = await openDrawer();
      expect(within(dialog).getByRole('navigation').parentElement?.children).toHaveLength(1);
    });
  });

  describe('starting states', () => {
    it('starts the rail collapsed with defaultCollapsed, and the button still toggles it', async () => {
      const { unmount } = renderShell();
      expect(getRail()).toHaveClass('w-[240px]');
      unmount();

      renderShell({ defaultCollapsed: true });
      expect(getRail()).toHaveClass('w-[56px]');
      expect(getRail()).toHaveAttribute('data-collapsed', 'true');
      await userEvent.click(screen.getByRole('button', { name: 'Expand sidebar' }));
      expect(getRail()).toHaveClass('w-[240px]');
    });

    it('starts with the dialog open with defaultNavOpen', () => {
      const { unmount } = renderShell();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      unmount();

      renderShell({ defaultNavOpen: true });
      expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
    });
  });

  describe('useNavRail', () => {
    function RailProbe() {
      const { collapsed, inDrawer } = useNavRail();
      return <span data-testid="rail-state">{`collapsed=${collapsed} inDrawer=${inDrawer}`}</span>;
    }

    it('reads collapsed in a collapsed rail and inDrawer in the drawer', async () => {
      renderShell({ brand: <RailProbe />, defaultCollapsed: true });
      expect(within(getRail()).getByTestId('rail-state')).toHaveTextContent(
        'collapsed=true inDrawer=false',
      );

      const { dialog } = await openDrawer();
      expect(within(dialog).getByTestId('rail-state')).toHaveTextContent(
        'collapsed=false inDrawer=true',
      );
    });
  });

  describe('drawer', () => {
    it('gives focus back to the menu button without scrolling the page to its sticky bar', async () => {
      renderShell();
      const { button } = await openDrawer();
      const focus = vi.spyOn(button, 'focus');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(button).toHaveFocus());
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    });

    it('opens from the menu button, with the navigation, the account slot and the rail theme', async () => {
      renderShell({ railTheme: 'dark' });
      const menu = screen.getByRole('button', { name: 'Open navigation' });
      expect(menu).toHaveAttribute('aria-expanded', 'false');
      expect(menu).toHaveAttribute('aria-haspopup', 'dialog');

      const { dialog } = await openDrawer();
      expect(dialog).toHaveAccessibleName('Navigation');
      expect(dialog).toHaveAttribute('data-theme', 'dark');
      expect(within(dialog).getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
      expect(within(dialog).getByText('Signed in as Ada')).toBeInTheDocument();
      // The rail is still in the page, behind the dialog.
      expect(screen.getAllByRole('navigation', { hidden: true })).toHaveLength(2);
      expect(menu).toHaveAttribute('aria-expanded', 'true');
    });

    it('slides in from the side reading begins on', async () => {
      renderShell();
      const { dialog } = await openDrawer();
      // `Drawer` pins a start drawer with `start-0`; an end drawer gets
      // `end-0`, and a bottom sheet `left-0 right-0`.
      expect(dialog).toHaveClass('start-0');
      expect(dialog).not.toHaveClass('end-0');
    });

    it('closes when a navigation link inside is followed', async () => {
      renderShell();
      const { dialog } = await openDrawer();
      await userEvent.click(within(dialog).getByRole('link', { name: 'Billing' }));
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith('/billing');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });

    it('closes when a link item of an account menu opened from it is followed', async () => {
      renderShell({
        account: (
          <DropdownMenu>
            <DropdownMenuTrigger>Account</DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuLinkItem href="/profile">Profile</MenuLinkItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      });
      const { dialog } = await openDrawer();
      await userEvent.click(within(dialog).getByRole('button', { name: 'Account' }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Profile' }));
      expect(navigate).toHaveBeenCalledWith('/profile');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });

    it('stays open when a disabled link is clicked', async () => {
      renderShell();
      const { dialog } = await openDrawer();
      const archive = within(dialog).getByRole('link', { name: 'Archive' });
      expect(archive).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(archive);
      expect(navigate).not.toHaveBeenCalled();
      expect(drawerIsOpen()).toBe(true);
    });

    it.each([
      ['Control', 'ctrlKey'],
      ['Meta', 'metaKey'],
      ['Shift', 'shiftKey'],
      ['Alt', 'altKey'],
    ] as const)('stays open on a click with %s held', async (key, property) => {
      const user = userEvent.setup();
      renderShell();
      await user.click(screen.getByRole('button', { name: 'Open navigation' }));
      const dialog = await screen.findByRole('dialog');
      const link = within(dialog).getByRole('link', { name: 'Billing' });
      const held: boolean[] = [];
      link.addEventListener('click', (event) => held.push(event[property]));
      const stop = cancelPageLoads();
      await user.keyboard(`{${key}>}`);
      await user.click(link);
      await user.keyboard(`{/${key}}`);
      stop();
      // The click carried the key, so the drawer had it to go by.
      expect(held).toEqual([true]);
      expect(navigate).not.toHaveBeenCalled();
      expect(drawerIsOpen()).toBe(true);
    });

    it.each([
      ['opens in a new tab', { target: '_blank' }],
      ['downloads a file', { download: '' }],
    ])('stays open when a link that %s is clicked', async (_, attributes) => {
      renderShell({
        account: (
          <Anchor href="/report" {...attributes}>
            Report
          </Anchor>
        ),
      });
      const { dialog } = await openDrawer();
      const stop = cancelPageLoads();
      await userEvent.click(within(dialog).getByRole('link', { name: 'Report' }));
      stop();
      expect(drawerIsOpen()).toBe(true);
    });

    it('closes when a link with target="_self" is followed', async () => {
      renderShell({
        account: (
          <Anchor href="/report" target="_self">
            Report
          </Anchor>
        ),
      });
      const { dialog } = await openDrawer();
      await userEvent.click(within(dialog).getByRole('link', { name: 'Report' }));
      expect(navigate).toHaveBeenCalledWith('/report');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });

    it('closes on Escape and returns focus to the menu button', async () => {
      renderShell();
      const { button } = await openDrawer();
      expect(button).not.toHaveFocus();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      await waitFor(() => expect(button).toHaveFocus());
      expect(button).toHaveAttribute('aria-expanded', 'false');
    });

    it('takes navOpen and onNavOpenChange as a controlled pair', async () => {
      const onNavOpenChange = vi.fn();
      const { rerender } = renderShell({ navOpen: false, onNavOpenChange });
      await userEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
      expect(onNavOpenChange).toHaveBeenCalledWith(true);
      expect(drawerIsOpen()).toBe(false);

      rerender(shell({ navOpen: true, onNavOpenChange }));
      expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(onNavOpenChange).toHaveBeenLastCalledWith(false);
      expect(drawerIsOpen()).toBe(true);
    });

    it('follows navOpen when the caller keeps the state', async () => {
      function Controlled() {
        const [open, setOpen] = useState(false);
        return shell({ navOpen: open, onNavOpenChange: setOpen });
      }
      render(<Controlled />);
      const { dialog } = await openDrawer();
      await userEvent.click(within(dialog).getByRole('link', { name: 'Billing' }));
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });
  });

  describe('a window that widens past the breakpoint', () => {
    it.each([
      [undefined, '(min-width: 48rem)'],
      ['sm', '(min-width: 40rem)'],
      ['md', '(min-width: 48rem)'],
      ['lg', '(min-width: 64rem)'],
    ] as const)('closes the drawer, with collapseBelow %s', async (collapseBelow, query) => {
      const { matchMedia, listeners, cross } = stubMatchMedia();
      const onNavOpenChange = vi.fn();
      renderShell({ collapseBelow, onNavOpenChange });
      await openDrawer();
      expect(matchMedia).toHaveBeenCalledWith(query);
      expect(drawerIsOpen()).toBe(true);
      onNavOpenChange.mockClear();

      cross(true);
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      expect(onNavOpenChange).toHaveBeenCalledTimes(1);
      expect(onNavOpenChange).toHaveBeenCalledWith(false);
      expect(listeners.size).toBe(0);
    });

    it('stays open when the window narrows', async () => {
      const { cross } = stubMatchMedia(true);
      const onNavOpenChange = vi.fn();
      renderShell({ defaultNavOpen: true, onNavOpenChange });
      cross(false);
      expect(drawerIsOpen()).toBe(true);
      expect(onNavOpenChange).not.toHaveBeenCalled();
    });

    it('leaves a drawer that starts open on a wide window open', () => {
      const { listeners } = stubMatchMedia(true);
      const onNavOpenChange = vi.fn();
      renderShell({ defaultNavOpen: true, onNavOpenChange });
      expect(listeners.size).toBe(1);
      expect(drawerIsOpen()).toBe(true);
      expect(onNavOpenChange).not.toHaveBeenCalled();
    });

    it('asks a controlled shell to close once per crossing', () => {
      const { cross } = stubMatchMedia();
      const onNavOpenChange = vi.fn();
      // The application keeps the drawer open, so each crossing asks again.
      const { rerender } = renderShell({ navOpen: true, onNavOpenChange });
      cross(true);
      expect(onNavOpenChange.mock.calls).toEqual([[false]]);
      rerender(shell({ navOpen: true, onNavOpenChange }));
      expect(onNavOpenChange).toHaveBeenCalledTimes(1);
      cross(false);
      expect(onNavOpenChange).toHaveBeenCalledTimes(1);
      cross(true);
      expect(onNavOpenChange.mock.calls).toEqual([[false], [false]]);
    });

    it('does not call matchMedia while the drawer is closed', async () => {
      const { matchMedia, listeners } = stubMatchMedia();
      renderShell();
      expect(matchMedia).not.toHaveBeenCalled();
      await openDrawer();
      expect(listeners.size).toBe(1);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      expect(listeners.size).toBe(0);
    });

    it('opens and closes the drawer where there is no matchMedia', async () => {
      window.matchMedia = undefined as unknown as typeof window.matchMedia;
      renderShell();
      await openDrawer();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });

    it('moves focus to the rail when the menu button cannot take it', async () => {
      const { cross } = stubMatchMedia();
      renderShell();
      const { button } = await openDrawer();
      // In a browser the button is hidden at this width, so focusing it does
      // nothing. jsdom has no layout.
      vi.spyOn(button, 'focus').mockImplementation(() => {});
      cross(true);
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      await waitFor(() => expect(getRail()).toHaveFocus());
      expect(getRail()).toHaveAttribute('tabindex', '-1');
      expect(getRail()).toHaveClass('focus:outline-none');
    });
  });

  describe('currentPath', () => {
    it('closes the drawer when it changes, and not for its first value', async () => {
      const onNavOpenChange = vi.fn();
      const props = { defaultNavOpen: true, onNavOpenChange };
      const { rerender } = renderShell({ ...props, currentPath: '/home' });
      expect(drawerIsOpen()).toBe(true);
      rerender(shell({ ...props, currentPath: '/home' }));
      expect(drawerIsOpen()).toBe(true);
      expect(onNavOpenChange).not.toHaveBeenCalled();

      rerender(shell({ ...props, currentPath: '/billing' }));
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      expect(onNavOpenChange.mock.calls).toEqual([[false]]);
    });

    it('leaves the drawer open when the first value arrives after the first render', () => {
      const { rerender } = renderShell({ defaultNavOpen: true });
      rerender(shell({ defaultNavOpen: true, currentPath: '/home' }));
      expect(drawerIsOpen()).toBe(true);
    });

    it('closes the drawer for a new path that comes after a moment without one', async () => {
      const { rerender } = renderShell({ defaultNavOpen: true, currentPath: '/home' });
      rerender(shell({ defaultNavOpen: true }));
      expect(drawerIsOpen()).toBe(true);
      rerender(shell({ defaultNavOpen: true, currentPath: '/billing' }));
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
    });

    it('reports nothing when it changes while the drawer is closed', () => {
      const onNavOpenChange = vi.fn();
      const { rerender } = renderShell({ currentPath: '/home', onNavOpenChange });
      rerender(shell({ currentPath: '/billing', onNavOpenChange }));
      expect(onNavOpenChange).not.toHaveBeenCalled();
    });

    it('closes a controlled drawer without a console error', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const onNavOpenChange = vi.fn();
      function Controlled({ path }: { path: string }) {
        const [open, setOpen] = useState(true);
        return shell({
          currentPath: path,
          navOpen: open,
          onNavOpenChange: (next) => {
            onNavOpenChange(next);
            setOpen(next);
          },
        });
      }
      const { rerender } = render(
        <StrictMode>
          <Controlled path="/home" />
        </StrictMode>,
      );
      expect(drawerIsOpen()).toBe(true);
      rerender(
        <StrictMode>
          <Controlled path="/billing" />
        </StrictMode>,
      );
      await waitFor(() => expect(drawerIsOpen()).toBe(false));
      expect(onNavOpenChange.mock.calls).toEqual([[false]]);
      expect(consoleError).not.toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('has no violations in a whole-page scan with the drawer closed', async () => {
      renderShell({ railTheme: 'dark' });
      expect(
        await axe(document.body, { rules: { region: { enabled: true } } }),
      ).toHaveNoViolations();
    });

    it('has no violations with the drawer open', async () => {
      renderShell({ railTheme: 'dark' });
      await openDrawer();
      expect(
        await axe(document.body, { rules: { region: { enabled: false } } }),
      ).toHaveNoViolations();
    });
  });

  it('forwards its ref to the root, merges className and passes other props on', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <AppShell ref={ref} nav={navigation} className="custom" data-testid="shell">
        Page
      </AppShell>,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toHaveClass('custom', 'flex', 'min-h-svh');
    expect(ref.current).toHaveAttribute('data-testid', 'shell');
  });
});
