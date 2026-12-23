import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, useState } from 'react';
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

function expectVisuallyHidden(element: HTMLElement) {
  expect(element).toHaveStyle({ position: 'absolute', width: '1px', height: '1px' });
}

beforeEach(() => navigate.mockReset());
afterEach(() => vi.restoreAllMocks());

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

    it('slides in from the left', async () => {
      renderShell();
      const { dialog } = await openDrawer();
      // `Drawer` pins a left drawer with `left-0`; a right drawer gets
      // `right-0`, and a bottom sheet both.
      expect(dialog).toHaveClass('left-0');
      expect(dialog).not.toHaveClass('right-0');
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
