import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../../components/DirectionProvider';
import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { TooltipProvider } from '../../components/Tooltip';
import { FLIP_IN_RTL } from '../../utils/direction';

import { NavRailProvider, useNavRail, type NavRailState } from './rail-context';
import { NavItem, NavSection, Sidebar } from './Sidebar';

const Stub = forwardRef<HTMLAnchorElement, LinkComponentProps>(function Stub(
  { children, ...props },
  ref,
) {
  return (
    <a data-router="" {...props} ref={ref}>
      {children}
    </a>
  );
});

const navigate = vi.fn<(href: string) => void>();

// Behaves as a router's link does: it calls the `onClick` it is given first,
// leaves the click alone when that handler prevented its default, and
// otherwise navigates on the client instead of letting the browser load the
// page.
const NavigatingStub = forwardRef<HTMLAnchorElement, LinkComponentProps>(function NavigatingStub(
  { children, href, onClick, ...props },
  ref,
) {
  return (
    <a
      {...props}
      href={href}
      ref={ref}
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

describe('Sidebar', () => {
  it('renders nav items', () => {
    render(
      <Sidebar>
        <NavSection label="Workspace">
          <NavItem icon="⌂" label="Home" active />
          <NavItem icon="◇" label="Graph" badge="3" />
        </NavSection>
      </Sidebar>,
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Graph')).toBeInTheDocument();
  });

  it('marks the active item with aria-current', () => {
    render(
      <Sidebar>
        <NavItem label="Home" active />
      </Sidebar>,
    );
    expect(screen.getByRole('button', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  });

  it('fires onClick when activated', async () => {
    const onClick = vi.fn();
    render(
      <Sidebar>
        <NavItem label="Graph" onClick={onClick} />
      </Sidebar>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Graph' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Sidebar>
        <NavSection label="Workspace">
          <NavItem icon="⌂" label="Home" active />
          <NavItem icon="◇" label="Graph" badge="3" />
        </NavSection>
      </Sidebar>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('NavSection collapsible', () => {
    it('renders the eyebrow as a button when collapsible', () => {
      render(
        <NavSection label="Workspace" collapsible>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByRole('button', { name: /Workspace/ })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
    });

    it('toggles open state on click (uncontrolled)', async () => {
      render(
        <NavSection label="Workspace" collapsible>
          <NavItem label="Home" />
        </NavSection>,
      );
      const trigger = screen.getByRole('button', { name: /Workspace/ });
      expect(screen.getByText('Home')).toBeInTheDocument();
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      await userEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Home')).toBeInTheDocument();
    });

    it('honors defaultOpen={false}', () => {
      render(
        <NavSection label="Workspace" collapsible defaultOpen={false}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByRole('button', { name: /Workspace/ })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
    });

    it('supports controlled open state', async () => {
      const onOpenChange = vi.fn();
      render(
        <NavSection label="Workspace" collapsible open={false} onOpenChange={onOpenChange}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /Workspace/ }));
      expect(onOpenChange).toHaveBeenCalledWith(true);
      // Body stays hidden because the parent is the source of truth.
      expect(screen.queryByText('Home')).not.toBeInTheDocument();
    });

    it('renders a static eyebrow when not collapsible (default)', () => {
      render(
        <NavSection label="Workspace">
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.queryByRole('button', { name: /Workspace/ })).not.toBeInTheDocument();
      expect(screen.getByText('Workspace')).toBeInTheDocument();
    });

    it('renders the leading icon', () => {
      render(
        <NavSection label="Workspace" icon={<span data-testid="glyph">⌂</span>}>
          <NavItem label="Home" />
        </NavSection>,
      );
      expect(screen.getByTestId('glyph')).toBeInTheDocument();
    });

    it('applies indent padding and rail when indent > 0', () => {
      render(
        <NavSection label="Workspace" indent={12}>
          <NavItem label="Home" />
        </NavSection>,
      );
      const home = screen.getByText('Home');
      // The body is the parent of the NavItem. The indent and its rail are on
      // the side reading begins on.
      const body = home.closest('button')?.parentElement;
      expect(body?.style.paddingInlineStart).toBe('12px');
      expect(body?.style.paddingLeft).toBe('');
      expect(body).toHaveClass('ms-2', 'border-s');
      // One class per negated call: with several, the call passes as soon as
      // one of them is missing.
      expect(body).not.toHaveClass('ml-2');
      expect(body).not.toHaveClass('border-l');
    });

    it('does not indent or draw a rail when indent is 0', () => {
      render(
        <NavSection label="Workspace">
          <NavItem label="Home" />
        </NavSection>,
      );
      const home = screen.getByText('Home');
      const body = home.closest('button')?.parentElement;
      expect(body?.style.paddingInlineStart).toBe('');
      expect(body).not.toHaveClass('ms-2');
      expect(body).not.toHaveClass('border-s');
    });

    it('has no a11y violations when collapsible', async () => {
      const { container } = render(
        <Sidebar>
          <NavSection label="Workspace" collapsible icon={<span aria-hidden>⌂</span>}>
            <NavItem label="Home" active />
          </NavSection>
        </Sidebar>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

describe('NavSection action in a collapsible section', () => {
  afterEach(() => vi.restoreAllMocks());

  function renderSection(
    props: { onAdd?: () => void; onOpenChange?: (open: boolean) => void } = {},
  ) {
    const result = render(
      <Sidebar>
        <NavSection
          data-testid="section"
          label="Workspace"
          icon={<span aria-hidden>⌂</span>}
          collapsible
          onOpenChange={props.onOpenChange}
          action={
            <button type="button" onClick={props.onAdd}>
              Add
            </button>
          }
        >
          <NavItem label="Home" />
        </NavSection>
      </Sidebar>,
    );
    return {
      ...result,
      section: screen.getByTestId('section'),
      toggle: screen.getByRole('button', { name: /Workspace/ }),
      add: screen.getByRole('button', { name: 'Add' }),
    };
  }

  // React logs a nesting warning only once per tag pair in a test file, so
  // this test comes before any other that renders a collapsible section with
  // an action.
  it('logs no warning about a button inside a button', () => {
    const error = vi.spyOn(console, 'error');
    renderSection();
    const nesting = error.mock.calls.filter((args) =>
      args.map(String).join(' ').includes('cannot be a descendant'),
    );
    expect(nesting).toEqual([]);
  });

  it('renders the action beside the toggle, not inside it', () => {
    const { section, toggle, add } = renderSection();
    expect(toggle.contains(add)).toBe(false);
    expect(section).toContainElement(toggle);
    expect(section).toContainElement(add);
    expect(toggle).toHaveAccessibleName('Workspace');
  });

  it("extends the toggle's click area into the row's padding", () => {
    const { toggle } = renderSection();
    expect(toggle).toHaveClass('-ms-2', '-mt-2', 'ps-2', 'pt-2');
  });

  it('calls its own handler on a click and leaves the section open', async () => {
    const onAdd = vi.fn();
    const onOpenChange = vi.fn();
    const { toggle, add } = renderSection({ onAdd, onOpenChange });
    await userEvent.click(add);
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('calls its own handler on Enter and leaves the section open', async () => {
    const onAdd = vi.fn();
    const onOpenChange = vi.fn();
    const { toggle, add } = renderSection({ onAdd, onOpenChange });
    await userEvent.tab();
    expect(toggle).toHaveFocus();
    await userEvent.tab();
    expect(add).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
  });

  it('still toggles the section from its label', async () => {
    const onOpenChange = vi.fn();
    const { toggle } = renderSection({ onOpenChange });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(screen.getByText('Workspace'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Home' })).not.toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = renderSection();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('NavItem under a LinkProvider', () => {
  it('renders an internal href through the provider component', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Home" href="/home" active />
        </Sidebar>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Home' });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/home');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('renders an external href as a plain anchor', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Docs" href="https://example.com/docs" />
        </Sidebar>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Docs' });
    expect(link).not.toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', 'https://example.com/docs');
  });

  it('marks a disabled href item with aria-disabled', () => {
    render(
      <LinkProvider component={Stub}>
        <Sidebar>
          <NavItem label="Billing" href="/billing" disabled />
        </Sidebar>
      </LinkProvider>,
    );
    expect(screen.getByRole('link', { name: 'Billing' })).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('a NavItem link', () => {
  beforeEach(() => navigate.mockReset());

  function renderLink(props: { disabled?: boolean; onClick: () => void }) {
    render(
      <LinkProvider component={NavigatingStub}>
        <Sidebar>
          <NavItem label="Billing" href="/x" {...props} />
        </Sidebar>
      </LinkProvider>,
    );
    return screen.getByRole('link', { name: 'Billing' });
  }

  it('does not navigate or call onClick when it is disabled and clicked', async () => {
    const onClick = vi.fn();
    const link = renderLink({ disabled: true, onClick });
    expect(link).toHaveAttribute('href', '/x');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(link);
    expect(navigate).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not navigate or call onClick when it is disabled and Enter is pressed', async () => {
    const onClick = vi.fn();
    const link = renderLink({ disabled: true, onClick });
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(navigate).not.toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('navigates and calls onClick once when it is enabled and clicked', async () => {
    const onClick = vi.fn();
    const link = renderLink({ onClick });
    expect(link).not.toHaveAttribute('aria-disabled');
    await userEvent.click(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/x');
  });

  it('navigates and calls onClick once when it is enabled and Enter is pressed', async () => {
    const onClick = vi.fn();
    const link = renderLink({ onClick });
    await userEvent.tab();
    expect(link).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/x');
  });
});

describe('NavItem focus outline', () => {
  // Forced colours drop the box-shadow ring; the transparent outline is
  // repainted there. It is drawn inside the item so a rail that scrolls with
  // no padding does not clip it.
  it('draws a focus outline inside a button item', () => {
    render(<NavItem label="Home" />);
    expect(screen.getByRole('button', { name: 'Home' })).toHaveClass(
      'focus-visible:outline-hidden',
      'focus-visible:-outline-offset-2',
    );
  });

  it('draws a focus outline inside a link item', () => {
    render(<NavItem label="Home" href="/home" />);
    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass(
      'focus-visible:outline-hidden',
      'focus-visible:-outline-offset-2',
    );
  });
});

const COLLAPSED: NavRailState = { collapsed: true, inDrawer: false };
const EXPANDED: NavRailState = { collapsed: false, inDrawer: false };

// The application shell supplies the rail's state and the tooltips' provider.
function inRail(ui: ReactNode, state: NavRailState = COLLAPSED) {
  return (
    <TooltipProvider delayDuration={0}>
      <NavRailProvider value={state}>{ui}</NavRailProvider>
    </TooltipProvider>
  );
}

// Lets the timer behind a tooltip's open delay run.
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

function expectVisuallyHidden(element: HTMLElement) {
  expect(element).toHaveStyle({ position: 'absolute', width: '1px', height: '1px' });
}

describe('NavItem badgeLabel', () => {
  it('names the badge with badgeLabel and hides the visible count', () => {
    render(<NavItem label="Inbox" badge={3} badgeLabel="3 unread" />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Inbox, 3 unread');
    expect(screen.getByText('3')).toHaveAttribute('aria-hidden', 'true');
  });

  it('names a link item with badgeLabel', () => {
    render(<NavItem label="Inbox" href="/inbox" badge={3} badgeLabel="3 unread" />);
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox, 3 unread');
  });

  it('reads the badge as it is shown without badgeLabel', () => {
    render(<NavItem label="Inbox" badge={3} />);
    // The name the item had before badgeLabel existed: jsdom joins the inline
    // spans with no space.
    expect(screen.getByRole('button')).toHaveAccessibleName('Inbox3');
    expect(screen.getByText('3')).not.toHaveAttribute('aria-hidden');
  });
});

describe('NavItem with an empty badge', () => {
  it.each([
    ['false', false],
    ['an empty string', ''],
  ])('draws no pill and says no badgeLabel words for %s', (_name, badge) => {
    render(<NavItem label="Inbox" badge={badge} badgeLabel="0 unread" />);
    const item = screen.getByRole('button');
    expect(item).toHaveAccessibleName('Inbox');
    expect(item.querySelector('.font-mono')).toBeNull();
  });

  it('draws 0 and says its badgeLabel words', () => {
    render(<NavItem label="Inbox" badge={0} badgeLabel="0 unread" />);
    expect(screen.getByText('0')).toHaveClass('font-mono');
    expect(screen.getByRole('button')).toHaveAccessibleName('Inbox, 0 unread');
  });
});

describe('NavItem icon slot', () => {
  it('grows with its icon and does not shrink', () => {
    render(<NavItem icon="⌂" label="Home" />);
    const slot = screen.getByText('⌂');
    expect(slot).toHaveClass('min-w-[14px]', 'shrink-0');
    expect(slot).not.toHaveClass('w-[14px]');
  });
});

describe('NavItem in a collapsed rail', () => {
  beforeEach(() => navigate.mockReset());
  afterEach(() => vi.restoreAllMocks());

  it('keeps its label as its name and hides it visually', () => {
    render(inRail(<NavItem icon="⌂" label="Home" href="/home" />));
    expect(screen.getByRole('link')).toHaveAccessibleName('Home');
    expectVisuallyHidden(screen.getByText('Home'));
  });

  it('shows its label outside an application shell', () => {
    render(<NavItem icon="⌂" label="Home" href="/home" />);
    expect(screen.getByText('Home')).not.toHaveStyle({ position: 'absolute' });
  });

  it('centres its mark, and holds its badge dot, only in a collapsed rail', () => {
    const { rerender } = render(inRail(<NavItem icon="⌂" label="Home" href="/home" />));
    expect(screen.getByRole('link')).toHaveClass('justify-center', 'relative');
    rerender(inRail(<NavItem icon="⌂" label="Home" href="/home" />, EXPANDED));
    expect(screen.getByRole('link')).not.toHaveClass('justify-center');
    expect(screen.getByRole('link')).not.toHaveClass('relative');
  });

  it('shows the first letter of a text label when it has no icon', () => {
    render(inRail(<NavItem label="Billing" href="/billing" />));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('Billing');
    expect(within(link).getByText('B')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows no mark for an element label without an icon', () => {
    render(inRail(<NavItem label={<b>Billing</b>} href="/billing" />));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('Billing');
    expect(within(link).queryByText('B')).not.toBeInTheDocument();
    expect(link.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('draws a badge as a dot and keeps its count in the name', () => {
    render(inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={3} />));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('Inbox, 3');
    expect(within(link).queryByText('3')).not.toBeInTheDocument();
    expect(link.querySelector('.rounded-full')).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps badgeLabel as the words of a collapsed badge', () => {
    render(
      inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={3} badgeLabel="3 unread" />),
    );
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox, 3 unread');
  });

  it('draws no dot for a badge of 0 but keeps its words', () => {
    render(inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={0} />));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('Inbox, 0');
    expect(link.querySelector('.rounded-full')).toBeNull();
  });

  it('shows its label in a tooltip on hover', async () => {
    render(inRail(<NavItem icon="$" label="Billing" href="/billing" />));
    await userEvent.hover(screen.getByRole('link'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Billing');
  });

  it('shows its label in a tooltip on focus', async () => {
    render(inRail(<NavItem icon="$" label="Billing" href="/billing" />));
    await userEvent.tab();
    expect(screen.getByRole('link')).toHaveFocus();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Billing');
  });

  it('still follows its href through the app link component', async () => {
    render(
      <LinkProvider component={NavigatingStub}>
        {inRail(<NavItem icon="$" label="Billing" href="/billing" />)}
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'Billing' });
    await userEvent.hover(link);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Billing');
    await userEvent.click(link);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/billing');
  });

  it('keeps the same link, and warns nothing, when the rail toggles', () => {
    const warn = vi.spyOn(console, 'warn');
    const error = vi.spyOn(console, 'error');
    const rail = (state: NavRailState) =>
      inRail(
        <NavSection label="Workspace">
          <NavItem icon="⌂" label="Home" href="/home" />
        </NavSection>,
        state,
      );
    const { rerender } = render(rail(COLLAPSED));
    const link = screen.getByRole('link', { name: 'Home' });
    rerender(rail(EXPANDED));
    expect(screen.getByRole('link', { name: 'Home' })).toBe(link);
    rerender(rail(COLLAPSED));
    expect(screen.getByRole('link', { name: 'Home' })).toBe(link);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it('opens no tooltip on collapse for an item hovered while the rail was expanded', async () => {
    const item = <NavItem icon="⌂" label="Home" href="/home" />;
    const { rerender } = render(inRail(item, EXPANDED));
    await userEvent.hover(screen.getByRole('link'));
    await settle();
    await userEvent.unhover(screen.getByRole('link'));
    rerender(inRail(item, COLLAPSED));
    await settle();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('opens no tooltip on collapse for an item whose tooltip was open when the rail expanded', async () => {
    const item = <NavItem icon="⌂" label="Home" href="/home" />;
    const { rerender } = render(inRail(item, COLLAPSED));
    await userEvent.hover(screen.getByRole('link'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Home');
    rerender(inRail(item, EXPANDED));
    await userEvent.unhover(screen.getByRole('link'));
    await settle();
    rerender(inRail(item, COLLAPSED));
    await settle();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('renders its icon, hidden from assistive technology, inside the link', () => {
    render(inRail(<NavItem icon={<span data-testid="glyph">⌂</span>} label="Home" href="/home" />));
    const link = screen.getByRole('link');
    const slot = within(link).getByTestId('glyph').closest('[aria-hidden="true"]');
    expect(slot).not.toBeNull();
    expect(link).toContainElement(slot as HTMLElement);
    expect(link).toHaveAccessibleName('Home');
  });

  it('upper-cases the first letter of a text label', () => {
    render(inRail(<NavItem label="billing" href="/billing" />));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('billing');
    expect(within(link).getByText('B')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws no dot and says no words for an empty badge', () => {
    const item = (badge: ReactNode) =>
      inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={badge} />);
    const { rerender } = render(item(false));
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox');
    expect(screen.getByRole('link').querySelector('.rounded-full')).toBeNull();

    rerender(item(''));
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox');
    expect(screen.getByRole('link').querySelector('.rounded-full')).toBeNull();

    rerender(item(3));
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox, 3');
    expect(screen.getByRole('link').querySelector('.rounded-full')).not.toBeNull();
  });

  it('draws no dot for a badge of the string "0" but keeps its words', () => {
    const item = (badge: string) =>
      inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={badge} />);
    const { rerender } = render(item('0'));
    expect(screen.getByRole('link')).toHaveAccessibleName('Inbox, 0');
    expect(screen.getByRole('link').querySelector('.rounded-full')).toBeNull();

    rerender(item('3'));
    expect(screen.getByRole('link').querySelector('.rounded-full')).not.toBeNull();
  });

  it('keeps its badge dot in forced colours', () => {
    render(inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={3} />));
    expect(screen.getByRole('link').querySelector('.rounded-full')).toHaveClass(
      'forced-colors:bg-[CanvasText]',
    );
  });

  it('shows its label and the words of its badge in its tooltip', async () => {
    render(
      inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={3} badgeLabel="3 unread" />),
    );
    await userEvent.hover(screen.getByRole('link'));
    expect((await screen.findByRole('tooltip')).textContent).toBe('Inbox, 3 unread');
  });

  it('shows its label and the badge itself in its tooltip without badgeLabel', async () => {
    render(inRail(<NavItem icon="✉" label="Inbox" href="/inbox" badge={3} />));
    await userEvent.hover(screen.getByRole('link'));
    expect((await screen.findByRole('tooltip')).textContent).toBe('Inbox, 3');
  });

  it('shows only its label in its tooltip without a badge', async () => {
    render(inRail(<NavItem icon="✉" label="Inbox" href="/inbox" />));
    await userEvent.hover(screen.getByRole('link'));
    expect((await screen.findByRole('tooltip')).textContent).toBe('Inbox');
  });
});

describe('NavItem and the tooltips of the page', () => {
  // Radix dispatches this on `document` when a tooltip opens, and every other
  // open tooltip in the page closes on it.
  const onTooltipOpen = vi.fn();
  beforeEach(() => {
    onTooltipOpen.mockReset();
    document.addEventListener('tooltip.open', onTooltipOpen);
  });
  afterEach(() => {
    document.removeEventListener('tooltip.open', onTooltipOpen);
    vi.restoreAllMocks();
  });

  it('reports no hover or focus while the rail is expanded', async () => {
    render(inRail(<NavItem icon="⌂" label="Home" href="/home" />, EXPANDED));
    const link = screen.getByRole('link');
    await userEvent.hover(link);
    await settle();
    await userEvent.tab();
    expect(link).toHaveFocus();
    await settle();
    expect(onTooltipOpen).not.toHaveBeenCalled();
  });

  it('reports a hover while the rail is collapsed', async () => {
    render(inRail(<NavItem icon="⌂" label="Home" href="/home" />, COLLAPSED));
    await userEvent.hover(screen.getByRole('link'));
    await settle();
    expect(onTooltipOpen).toHaveBeenCalled();
  });

  it('reports a focus while the rail is collapsed', async () => {
    render(inRail(<NavItem icon="⌂" label="Home" href="/home" />, COLLAPSED));
    await userEvent.tab();
    expect(screen.getByRole('link')).toHaveFocus();
    await settle();
    expect(onTooltipOpen).toHaveBeenCalled();
  });

  it("still runs the caller's onFocus and onPointerMove while the rail is expanded", async () => {
    const onFocus = vi.fn();
    const onPointerMove = vi.fn();
    render(
      inRail(
        <NavItem
          icon="⌂"
          label="Home"
          href="/home"
          onFocus={onFocus}
          onPointerMove={onPointerMove}
        />,
        EXPANDED,
      ),
    );
    await userEvent.hover(screen.getByRole('link'));
    await userEvent.tab();
    expect(onPointerMove).toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});

describe('NavItem expanded inside an application shell', () => {
  it('shows its label and opens no tooltip on hover', async () => {
    render(inRail(<NavItem icon="⌂" label="Home" href="/home" />, EXPANDED));
    const link = screen.getByRole('link');
    expect(link).toHaveAccessibleName('Home');
    expect(screen.getByText('Home')).not.toHaveStyle({ position: 'absolute' });
    await userEvent.hover(link);
    await settle();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows its label in the drawer', () => {
    render(
      inRail(<NavItem icon="⌂" label="Home" href="/home" />, { collapsed: false, inDrawer: true }),
    );
    expect(screen.getByText('Home')).not.toHaveStyle({ position: 'absolute' });
  });
});

describe('NavSection in a collapsed rail', () => {
  function section(state: NavRailState, onOpenChange: (open: boolean) => void) {
    return inRail(
      <NavSection
        label="Workspace"
        icon={<span data-testid="glyph">⌂</span>}
        collapsible
        open={false}
        onOpenChange={onOpenChange}
        action={<button type="button">Add</button>}
      >
        <NavItem icon="⌂" label="Home" href="/home" />
      </NavSection>,
      state,
    );
  }

  it('renders no toggle, action or icon and shows its items although it is stored as closed', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(section(COLLAPSED, onOpenChange));
    expect(screen.queryByRole('button', { name: /Workspace/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    expect(screen.queryByTestId('glyph')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expectVisuallyHidden(screen.getByText('Workspace'));
    expect(onOpenChange).not.toHaveBeenCalled();

    rerender(section(EXPANDED, onOpenChange));
    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Workspace/ })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    expect(screen.getByTestId('glyph')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('hides the eyebrow of a static section and renders no icon or action', () => {
    const rail = (state: NavRailState) =>
      inRail(
        <NavSection
          label="Workspace"
          icon={<span data-testid="glyph">⌂</span>}
          action={<button type="button">Add</button>}
        >
          <NavItem icon="⌂" label="Home" href="/home" />
        </NavSection>,
        state,
      );
    const { rerender } = render(rail(COLLAPSED));
    expectVisuallyHidden(screen.getByText('Workspace'));
    expect(screen.queryByTestId('glyph')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();

    rerender(rail(EXPANDED));
    expect(screen.getByText('Workspace')).not.toHaveStyle({ position: 'absolute' });
    expect(screen.getByTestId('glyph')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('drops its indent and rail and draws a divider above itself', () => {
    const rail = (state: NavRailState) =>
      inRail(
        <NavSection label="Workspace" indent={12}>
          <NavItem icon="⌂" label="Home" href="/home" />
        </NavSection>,
        state,
      );
    const { rerender } = render(rail(COLLAPSED));
    const body = () => screen.getByRole('link', { name: 'Home' }).parentElement;
    const root = body()?.parentElement;
    expect(body()?.style.paddingInlineStart).toBe('');
    expect(body()).not.toHaveClass('ms-2');
    expect(body()).not.toHaveClass('border-s');
    expect(root?.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(root?.firstElementChild).toHaveClass('border-t');

    rerender(rail(EXPANDED));
    expect(body()?.style.paddingInlineStart).toBe('12px');
    expect(body()).toHaveClass('ms-2', 'border-s');
    expect(root?.querySelector('.border-t')).toBeNull();
  });
});

describe('the sidebar and the reading direction', () => {
  it('draws the border of the column on its end edge', () => {
    render(<Sidebar aria-label="Workspace" />);
    const column = screen.getByRole('complementary', { name: 'Workspace' });
    expect(column).toHaveClass('border-e');
    expect(column).not.toHaveClass('border-r');
  });

  it('aligns the text of a button item to the start, whichever side that is', () => {
    render(<NavItem label="Search" />);
    const item = screen.getByRole('button', { name: 'Search' });
    expect(item).toHaveClass('text-start');
    expect(item).not.toHaveClass('text-left');
  });

  it('aligns the toggle of a collapsible section to the start, and mirrors its marker in right-to-left', async () => {
    render(
      <NavSection label="Workspace" collapsible>
        <NavItem label="Home" />
      </NavSection>,
    );
    const toggle = screen.getByRole('button', { name: 'Workspace' });
    for (const element of [toggle, screen.getByText('Workspace')]) {
      expect(element).toHaveClass('text-start');
      expect(element).not.toHaveClass('text-left');
    }
    // A transform does not apply to a plain inline box: the marker is an item
    // of the toggle's flex row.
    expect(toggle).toHaveClass('flex');
    expect(within(toggle).getByText('▾')).toHaveClass(FLIP_IN_RTL);
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(within(toggle).getByText('▸')).toHaveClass(FLIP_IN_RTL);
  });

  // Radix writes the side the tooltip was placed on, on the element around
  // the one with the tooltip role.
  async function tooltipSide() {
    await userEvent.hover(screen.getByRole('link'));
    const tooltip = await screen.findByRole('tooltip');
    return tooltip.closest('[data-side]')?.getAttribute('data-side');
  }

  it('opens the tooltip of a collapsed rail on the right without a provider', async () => {
    render(inRail(<NavItem icon="$" label="Billing" href="/billing" />));
    expect(await tooltipSide()).toBe('right');
  });

  it('opens the tooltip of a collapsed rail on the left under a right-to-left DirectionProvider', async () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          {inRail(<NavItem icon="$" label="Billing" href="/billing" />)}
        </DirectionProvider>
      </div>,
    );
    expect(await tooltipSide()).toBe('left');
  });
});

describe('useNavRail', () => {
  function Probe() {
    return <span data-testid="rail">{JSON.stringify(useNavRail())}</span>;
  }

  it('reads the rail inside an application shell', () => {
    render(
      <NavRailProvider value={COLLAPSED}>
        <Probe />
      </NavRailProvider>,
    );
    expect(JSON.parse(screen.getByTestId('rail').textContent ?? '')).toEqual({
      collapsed: true,
      inDrawer: false,
    });
  });

  it('reads an expanded rail outside one', () => {
    render(<Probe />);
    expect(JSON.parse(screen.getByTestId('rail').textContent ?? '')).toEqual({
      collapsed: false,
      inDrawer: false,
    });
  });
});

describe('a collapsed rail', () => {
  it('has no a11y violations', async () => {
    const { container } = render(
      inRail(
        <Sidebar>
          <NavSection label="Workspace">
            <NavItem icon="⌂" label="Home" href="/home" active />
            <NavItem icon="✉" label="Inbox" href="/inbox" badge={3} badgeLabel="3 unread" />
            <NavItem label="Billing" href="/billing" />
          </NavSection>
        </Sidebar>,
      ),
    );
    expect(await axe(container)).toHaveNoViolations();
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Home');
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

describe('the sidebar at touch density', () => {
  it('gives a NavItem the minimum height, as a link and as a button', () => {
    render(
      <>
        <NavItem label="Home" href="/home" />
        <NavItem label="Search" />
      </>,
    );
    expect(screen.getByRole('link', { name: 'Home' })).toHaveClass('min-h-[var(--tap-min)]');
    expect(screen.getByRole('button', { name: 'Search' })).toHaveClass('min-h-[var(--tap-min)]');
  });

  it('gives the toggle of a collapsible NavSection the minimum height', () => {
    render(
      <NavSection label="Workspace" collapsible>
        <NavItem label="Home" href="/home" />
      </NavSection>,
    );
    expect(screen.getByRole('button', { name: 'Workspace' })).toHaveClass('min-h-[var(--tap-min)]');
  });
});
