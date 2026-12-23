'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import {
  forwardRef,
  useRef,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

import { Drawer } from '../../components/Dialog/Drawer';
import { TooltipProvider } from '../../components/Tooltip';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { NavRailProvider } from '../Sidebar/rail-context';
import { SkipLink } from '../SkipLink';

/** The words the shell shows or announces. Replace any of them through `labels`. */
export interface AppShellLabels {
  /** The skip link's text. Default "Skip to content". */
  skipLink: string;
  /** The collapse button's name while the rail is expanded. Default "Collapse sidebar". */
  collapse: string;
  /** The collapse button's name while the rail is collapsed. Default "Expand sidebar". */
  expand: string;
  /** The name of the phone bar's button that opens the drawer. Default "Open navigation". */
  openNav: string;
  /** The drawer's title, which names the dialog. Default "Navigation". */
  navTitle: string;
}

const DEFAULT_LABELS: AppShellLabels = {
  skipLink: 'Skip to content',
  collapse: 'Collapse sidebar',
  expand: 'Expand sidebar',
  openNav: 'Open navigation',
  navTitle: 'Navigation',
};

export interface AppShellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The navigation: `NavSection`s and `NavItem`s. It is rendered twice, in the
   * rail and in the phone drawer, so it must hold no fixed ids, and a
   * `NavSection`'s open state should be controlled (`open` and
   * `onOpenChange`) so both copies agree.
   */
  nav: ReactNode;
  /** Rendered at the top of the rail, in the phone bar and in the drawer. */
  brand?: ReactNode;
  /** Rendered at the foot of the rail and in the drawer, such as an account menu. */
  account?: ReactNode;
  /** The navigation landmark's name. Default `'Primary'`. */
  navLabel?: string;
  /**
   * The theme of the rail, the phone bar and the drawer, for a rail drawn in
   * another theme than the page. Without it they take the document's theme.
   */
  railTheme?: 'light' | 'dark';
  /**
   * Controlled: the rail is collapsed to icons. The application stores the
   * state where it likes. An application rendered on a server restores it
   * without a flash by reading it on the server, for example from a cookie,
   * and passing `collapsed`; it must not read storage while rendering, because
   * the server's HTML would not match. An application rendered only in the
   * browser can read its stored value before its first render (in its store's
   * initialiser) and pass `collapsed` or `defaultCollapsed`.
   */
  collapsed?: boolean;
  /** Uncontrolled: whether the rail starts collapsed. Default `false`. */
  defaultCollapsed?: boolean;
  /** Called with the new state when the collapse button is pressed. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Shows the button at the rail's foot that collapses and expands it. Default `true`. */
  collapsible?: boolean;
  /** Controlled: the phone drawer is open. */
  navOpen?: boolean;
  /** Uncontrolled: whether the phone drawer starts open. Default `false`. */
  defaultNavOpen?: boolean;
  /** Called with the new state when the phone drawer opens or closes. */
  onNavOpenChange?: (open: boolean) => void;
  /** The id of `<main>`, which the skip link points at. Default `'main-content'`. */
  mainId?: string;
  /** Replaces any of the shell's words. See `AppShellLabels` for the defaults. */
  labels?: Partial<AppShellLabels>;
  /** The page, rendered in `<main>`. */
  children?: ReactNode;
}

const ICON_BUTTON_CLASS =
  'text-text-muted hover:text-text inline-grid place-items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden';

/**
 * AppShell — an application's frame: a skip link, a navigation rail that can
 * be dark and can collapse to icons, an account slot, a bar and a drawer for
 * the navigation on a phone, and the `<main>` landmark around the page.
 *
 * Both layouts are in the page, and `md:` classes choose between them: below
 * `md` the bar with a menu button and the brand, from `md` up the rail. CSS
 * draws the first paint, and no media query runs in script. So a drawer left
 * open while the window widens past `md` stays open and covers the rail; it
 * does not sit beside it. Closing it then leaves focus on the page, since the
 * menu button it would return focus to is hidden at that width.
 *
 * Below `md` the bar is sticky and 52px tall. The document scrolls, not the
 * shell, so the shell cannot keep the browser from scrolling a focused
 * element under the bar, as it may when a keyboard user tabs backwards up a
 * long page. Give the document a scroll padding the height of the bar below
 * `md` (48rem), so focused elements stay in view:
 *
 * ```css
 * @media (width < 48rem) {
 *   html {
 *     scroll-padding-top: 52px;
 *   }
 * }
 * ```
 *
 * The shell's `TooltipProvider` covers the bar, the rail and the drawer, not
 * the page in `<main>`: a `Tooltip` there takes the provider the application
 * wraps around the shell, and needs one (`SimpleTooltip` brings its own).
 *
 * A menu opened from a dark rail, such as an account menu, is portalled to the
 * end of the page, out of the rail's theme: give its content
 * `data-theme="dark"` too.
 *
 * `useNavRail()` lets the brand and the account slot adapt to a collapsed
 * rail, for example to show a logo mark instead of the full logo.
 */
export const AppShell = forwardRef<HTMLDivElement, AppShellProps>(function AppShell(
  {
    nav,
    brand,
    account,
    navLabel = 'Primary',
    railTheme,
    collapsed: collapsedProp,
    defaultCollapsed = false,
    onCollapsedChange,
    collapsible = true,
    navOpen: navOpenProp,
    defaultNavOpen = false,
    onNavOpenChange,
    mainId = 'main-content',
    labels: labelsProp,
    className,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [collapsed, setCollapsed] = useControllableState({
    value: collapsedProp,
    defaultValue: defaultCollapsed,
    onChange: onCollapsedChange,
  });
  const [navOpen, setNavOpen] = useControllableState({
    value: navOpenProp,
    defaultValue: defaultNavOpen,
    onChange: onNavOpenChange,
  });
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const hasBrand = brand != null && typeof brand !== 'boolean';
  const hasAccount = account != null && typeof account !== 'boolean';

  // Radix would return focus to a trigger of its own; the drawer has none, so
  // without this focus would fall to the page body. Focusing the button in
  // `onOpenChange` would not do: the drawer's focus trap is still active then
  // and would pull focus back.
  const returnFocusToMenuButton = (event: Event) => {
    event.preventDefault();
    menuButtonRef.current?.focus();
  };

  const closeOnNavigation = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    // There is no early return for a click whose default was prevented: a
    // router's link prevents the default of a plain click to navigate on the
    // client, and React runs the link's handler before this one, so a
    // followed link always arrives here prevented. A link that cannot act is
    // told apart by `aria-disabled`, which `NavItem` and `MenuLinkItem` set.
    //
    // Nor is there a check that the link is inside this element in the DOM:
    // React passes clicks up through portals, so a `MenuLinkItem` in an
    // account menu opened from the drawer arrives here too, and following it
    // should close the drawer.
    const link = (event.target as Element).closest('a[href]');
    if (!link || link.getAttribute('aria-disabled') === 'true') return;
    // A link that opens another tab or downloads a file leaves this page
    // where it is, so the drawer stays open too.
    const target = link.getAttribute('target');
    if ((target && target.toLowerCase() !== '_self') || link.hasAttribute('download')) return;
    setNavOpen(false);
  };

  return (
    <div ref={ref} className={cn('flex min-h-svh flex-col md:flex-row', className)} {...props}>
      <SkipLink href={`#${mainId}`}>{labels.skipLink}</SkipLink>
      {/* The tooltips of a collapsed rail's items need this provider. It ends
          before <main>, so the page's tooltips keep the application's own
          provider. Its context reaches the drawer's portalled content. */}
      <TooltipProvider delayDuration={300}>
        {/* The page's banner, so the brand in it is inside a landmark. The
            page's own header sits inside <main> and is not a second banner. */}
        <header
          data-theme={railTheme}
          className="bg-panel border-border text-text z-sticky sticky top-0 flex h-[52px] items-center gap-3 border-b px-3 md:hidden"
        >
          <button
            ref={menuButtonRef}
            type="button"
            aria-label={labels.openNav}
            aria-expanded={navOpen}
            aria-haspopup="dialog"
            onClick={() => setNavOpen(true)}
            className={cn(ICON_BUTTON_CLASS, 'h-[36px] w-[36px]')}
          >
            <IconGlyph name="menu" size={20} />
          </button>
          {hasBrand && <div className="min-w-0 flex-1">{brand}</div>}
        </header>

        {/* The rail is the navigation landmark, so the brand, the account slot
            and the collapse button are inside it: outside any landmark they
            would fail a whole-page accessibility scan. */}
        <nav
          aria-label={navLabel}
          data-theme={railTheme}
          data-collapsed={collapsed || undefined}
          className={cn(
            'bg-panel border-border text-text sticky top-0 hidden h-svh shrink-0 flex-col border-e md:flex',
            collapsed ? 'w-[56px]' : 'w-[240px]',
          )}
        >
          <NavRailProvider value={{ collapsed, inDrawer: false }}>
            {hasBrand && <div className="px-[14px] pt-[14px] pb-2">{brand}</div>}
            {/* The padding leaves room for the items' focus rings, which a
                scrolling element would otherwise clip. */}
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-[10px]">{nav}</div>
            {hasAccount && <div className="border-border border-t p-[10px]">{account}</div>}
            {collapsible && (
              <div className={cn('flex p-[10px]', collapsed ? 'justify-center' : 'justify-end')}>
                {/* One element in both states, so it keeps focus when pressed.
                    No `aria-expanded`: the navigation is still read in full
                    when the rail is narrow, so "collapsed" would mislead. */}
                <button
                  type="button"
                  aria-label={collapsed ? labels.expand : labels.collapse}
                  onClick={() => setCollapsed(!collapsed)}
                  className={cn(ICON_BUTTON_CLASS, 'h-[32px] w-[32px]')}
                >
                  <IconGlyph name="panelLeft" size={16} />
                </button>
              </div>
            )}
          </NavRailProvider>
        </nav>

        {/* Titled with text, not the brand: a drawer titled by a logo alone is
            an unnamed dialog. */}
        <Drawer
          open={navOpen}
          onOpenChange={setNavOpen}
          side="left"
          title={labels.navTitle}
          theme={railTheme}
          width={280}
          onCloseAutoFocus={returnFocusToMenuButton}
        >
          <NavRailProvider value={{ collapsed: false, inDrawer: true }}>
            {/* Not a control: it only hears the clicks of the links inside,
                which Enter on a link fires too, and closes the drawer once a
                link has been followed. */}
            {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
            <div className="flex flex-col gap-3" onClick={closeOnNavigation}>
              {hasBrand && <div>{brand}</div>}
              <nav aria-label={navLabel} className="flex flex-col gap-2">
                {nav}
              </nav>
              {hasAccount && <div>{account}</div>}
            </div>
          </NavRailProvider>
        </Drawer>
      </TooltipProvider>

      {/* `scroll-mt` keeps the skip link's target clear of the phone bar;
          `focus:outline-none` keeps the global outline off the whole page
          when the skip link focuses it. */}
      <main
        id={mainId}
        className="min-w-0 flex-1 scroll-mt-[52px] focus:outline-none md:scroll-mt-0"
      >
        {children}
      </main>
    </div>
  );
});

AppShell.displayName = 'AppShell';
