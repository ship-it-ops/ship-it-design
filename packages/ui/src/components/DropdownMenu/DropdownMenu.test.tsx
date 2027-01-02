import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, type ReactNode, type Ref } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';
import { LinkProvider, type LinkComponentProps } from '../LinkProvider';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuTrigger,
  MenuCheckboxItem,
  MenuItem,
  MenuLinkItem,
  MenuRadioItem,
  MenuSeparator,
} from './DropdownMenu';

const Sample = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
    <DropdownMenuContent>
      <MenuItem>Open</MenuItem>
      <MenuSeparator />
      <MenuItem destructive>Delete</MenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

/** A menu whose items carry an icon, a shortcut hint and a tick. */
const DecoratedSample = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
    <DropdownMenuContent>
      <MenuItem icon={<span>★</span>} trailing="⌘C">
        Copy
      </MenuItem>
      <MenuItem>Open</MenuItem>
      <MenuCheckboxItem checked>Owner</MenuCheckboxItem>
      <MenuCheckboxItem checked={false}>Team</MenuCheckboxItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

/** A menu for type-ahead: each item is reached by a different first letter. */
const TypeAheadSample = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
    <DropdownMenuContent>
      <MenuItem icon={<span>★</span>}>Archive</MenuItem>
      <MenuItem>Copy</MenuItem>
      <MenuCheckboxItem checked>Owner</MenuCheckboxItem>
      <MenuItem>
        <b>Delete</b>
      </MenuItem>
      <MenuItem textValue="zzz">Rename</MenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

async function openMenu() {
  await userEvent.click(screen.getByRole('button', { name: 'Actions' }));
  expect(await screen.findByRole('menu')).toBeInTheDocument();
}

/** Records each address the stub link below navigates to. */
const navigate = vi.fn<(href: string) => void>();

/**
 * Stands in for an app's router link: it leaves a click whose default is
 * prevented alone, leaves a modified click to the browser, and otherwise
 * records the address instead of leaving the page.
 */
const StubLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function StubLink(
  { href, onClick, children, ...props },
  ref,
) {
  return (
    <a
      data-router=""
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

/** An account menu whose items are given by the test, inside a router. */
function LinkSample({ children }: { children: ReactNode }) {
  return (
    <LinkProvider component={StubLink}>
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          {children}
          <MenuItem>Sign out</MenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </LinkProvider>
  );
}

describe('DropdownMenu', () => {
  it('opens on trigger click', async () => {
    render(<Sample />);
    expect(screen.queryByText('Open')).not.toBeInTheDocument();
    await userEvent.click(screen.getByText('Actions'));
    expect(await screen.findByText('Open')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Sample />);
    expect(await axe(container)).toHaveNoViolations();
  });

  // Radix writes the direction it was given on the open menu.
  describe('reading direction', () => {
    it('follows the DirectionProvider around it', async () => {
      render(
        <div dir="rtl">
          <DirectionProvider dir="rtl">
            <Sample />
          </DirectionProvider>
        </div>,
      );
      await openMenu();
      expect(screen.getByRole('menu')).toHaveAttribute('dir', 'rtl');
    });

    it("keeps the caller's own dir inside a provider", async () => {
      render(
        <div dir="rtl">
          <DirectionProvider dir="rtl">
            <DropdownMenu dir="ltr">
              <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
              <DropdownMenuContent>
                <MenuItem>Open</MenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </DirectionProvider>
        </div>,
      );
      await openMenu();
      expect(screen.getByRole('menu')).toHaveAttribute('dir', 'ltr');
    });

    it('is left-to-right with no provider', async () => {
      render(<Sample />);
      await openMenu();
      expect(screen.getByRole('menu')).toHaveAttribute('dir', 'ltr');
    });
  });

  describe('MenuItem', () => {
    it('is named by its label alone and described by its shortcut', async () => {
      render(<DecoratedSample />);
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Copy' });
      expect(item).toHaveAccessibleName('Copy');
      expect(item).toHaveAccessibleDescription('⌘C');
    });

    it('hides its icon and its shortcut hint from assistive technology', async () => {
      render(<DecoratedSample />);
      await openMenu();
      expect(screen.getByText('★').parentElement).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getByText('⌘C')).toHaveAttribute('aria-hidden', 'true');
    });

    it("keeps the caller's aria-describedby beside the shortcut's", async () => {
      render(
        <>
          <span id="copy-help">Copies the entity ID</span>
          <DropdownMenu>
            <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuItem trailing="⌘C" aria-describedby="copy-help">
                Copy
              </MenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Copy' });
      const shortcut = screen.getByText('⌘C');
      expect(shortcut.id).not.toBe('');
      expect(item).toHaveAttribute('aria-describedby', `copy-help ${shortcut.id}`);
      expect(item).toHaveAccessibleDescription('Copies the entity ID ⌘C');
    });

    it("passes the caller's aria-describedby through when it has no shortcut", async () => {
      render(
        <>
          <span id="open-help">Opens the entity</span>
          <DropdownMenu>
            <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuItem aria-describedby="open-help">Open</MenuItem>
              <MenuItem>Copy</MenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>,
      );
      await openMenu();
      expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveAttribute(
        'aria-describedby',
        'open-help',
      );
      expect(screen.getByRole('menuitem', { name: 'Copy' })).not.toHaveAttribute(
        'aria-describedby',
      );
    });

    // Forced colours drop the highlighted item's background; an outline shows.
    it('in forced colours, draws an outline inside itself when highlighted', async () => {
      render(<DecoratedSample />);
      await openMenu();
      expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveClass(
        'data-[highlighted]:outline-hidden',
        'data-[highlighted]:-outline-offset-2',
      );
    });

    // The highlighted item's background is too faint to see alone; a ring shows it.
    it('draws a ring in the focus colour inside itself when highlighted', async () => {
      render(<DecoratedSample />);
      await openMenu();
      expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveClass(
        'data-[highlighted]:ring-2',
        'data-[highlighted]:ring-inset',
        'data-[highlighted]:ring-focus-ring',
      );
    });
  });

  describe('MenuLinkItem', () => {
    beforeEach(() => navigate.mockClear());
    afterEach(() => vi.restoreAllMocks());

    it("is a menu item that is a link to its href, rendered by the app's link", async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      expect(item.tagName).toBe('A');
      expect(item).toHaveAttribute('href', '/profile');
      expect(item).toHaveAttribute('data-router');
    });

    it('forwards its ref to the link', async () => {
      const ref = createRef<HTMLAnchorElement>();
      render(
        <LinkSample>
          <MenuLinkItem ref={ref} href="/profile">
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      expect(ref.current).toBe(screen.getByRole('menuitem', { name: 'Profile' }));
    });

    it('follows the link once and closes the menu on Enter', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      act(() => item.focus());
      await waitFor(() => expect(item).toHaveFocus());
      await userEvent.keyboard('{Enter}');
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith('/profile');
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    });

    it('follows the link once and closes the menu on a click', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      await userEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith('/profile');
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    });

    it('does not follow the link on a click while disabled', async () => {
      const onClick = vi.fn();
      render(
        <LinkSample>
          <MenuLinkItem href="/profile" disabled onClick={onClick}>
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      expect(item).toHaveAttribute('href', '/profile');
      expect(item).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(item);
      expect(navigate).not.toHaveBeenCalled();
      expect(onClick).not.toHaveBeenCalled();
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    it("calls the caller's onClick when it can act", async () => {
      const onClick = vi.fn();
      render(
        <LinkSample>
          <MenuLinkItem href="/profile" onClick={onClick}>
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      await userEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('leaves a click with Control held to the browser and closes the menu', async () => {
      const user = userEvent.setup();
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      // Read whether the click's default was prevented once every handler has
      // run, then cancel it so jsdom does not try to load the page.
      const prevented: boolean[] = [];
      const onWindowClick = (event: MouseEvent) => {
        prevented.push(event.defaultPrevented);
        event.preventDefault();
      };
      window.addEventListener('click', onWindowClick);
      try {
        await user.keyboard('{Control>}');
        await user.click(item);
        await user.keyboard('{/Control}');
      } finally {
        window.removeEventListener('click', onWindowClick);
      }
      expect(prevented).toEqual([false]);
      expect(navigate).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    });

    it("merges the caller's className over the item's own padding", async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
          <MenuLinkItem href="/settings" className="px-4">
            Settings
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveClass('px-[10px]');
      const item = screen.getByRole('menuitem', { name: 'Settings' });
      expect(item).toHaveClass('px-4');
      expect(item).not.toHaveClass('px-[10px]');
    });

    it('styles a destructive item in the error text colour', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile">Profile</MenuLinkItem>
          <MenuLinkItem href="/account/delete" destructive>
            Delete account
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveClass('text-text');
      const item = screen.getByRole('menuitem', { name: 'Delete account' });
      expect(item).toHaveClass('text-err-text');
      expect(item).not.toHaveClass('text-text');
    });

    it('calls onSelect when chosen, and stays open when it prevents the default', async () => {
      const onSelect = vi.fn((event: Event) => event.preventDefault());
      render(
        <LinkSample>
          <MenuLinkItem href="/profile" onSelect={onSelect}>
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      await userEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith('/profile');
      expect(screen.getByRole('menu')).toBeInTheDocument();
    });

    // Radix joins the keys typed within one second into one search, so each
    // key gets its own freshly opened menu.
    it('is reached by the first letter of its label, even with an icon', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/archive">Archive</MenuLinkItem>
          <MenuLinkItem href="/profile" icon={<span>★</span>}>
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      await userEvent.keyboard('p');
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      await waitFor(() => expect(item).toHaveFocus());
    });

    it("uses the caller's own textValue", async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/archive">Archive</MenuLinkItem>
          <MenuLinkItem href="/profile" textValue="zzz">
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      await userEvent.keyboard('z');
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      await waitFor(() => expect(item).toHaveFocus());
    });

    it('is named by its label alone and described by its shortcut', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile" icon={<span>★</span>} trailing="⌘P">
            Profile
          </MenuLinkItem>
        </LinkSample>,
      );
      await openMenu();
      const item = screen.getByRole('menuitem', { name: 'Profile' });
      expect(item).toHaveAccessibleName('Profile');
      expect(item).toHaveAccessibleDescription('⌘P');
      expect(screen.getByText('★').parentElement).toHaveAttribute('aria-hidden', 'true');
    });

    it('has no a11y violations while open', async () => {
      render(
        <LinkSample>
          <MenuLinkItem href="/profile" icon={<span>★</span>} trailing="⌘P">
            Profile
          </MenuLinkItem>
          <MenuLinkItem href="/settings" disabled>
            Settings
          </MenuLinkItem>
          <MenuSeparator />
        </LinkSample>,
      );
      await openMenu();
      expect(
        await axe(document.body, { rules: { region: { enabled: false } } }),
      ).toHaveNoViolations();
    });
  });

  describe('MenuCheckboxItem', () => {
    it('is named by its label alone when checked, and draws its tick as an icon', async () => {
      render(<DecoratedSample />);
      await openMenu();
      const item = screen.getByRole('menuitemcheckbox', { name: 'Owner' });
      expect(item).toHaveAttribute('aria-checked', 'true');
      expect(item.querySelector('svg')).toBeInTheDocument();
      expect(item.textContent).toBe('Owner');
    });

    it('shows no tick when unchecked', async () => {
      render(<DecoratedSample />);
      await openMenu();
      const item = screen.getByRole('menuitemcheckbox', { name: 'Team' });
      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(item.querySelector('svg')).not.toBeInTheDocument();
    });

    // jsdom has no layout, so the classes that place the tick are asserted.
    it('keeps room for its tick on the start side, and draws the tick there', async () => {
      render(<DecoratedSample />);
      await openMenu();
      const item = screen.getByRole('menuitemcheckbox', { name: 'Owner' });
      expect(item).toHaveClass('ps-[26px]');
      expect(item).not.toHaveClass('pl-[26px]');
      const tick = item.querySelector('svg')?.parentElement;
      expect(tick).toHaveClass('absolute', 'start-2');
      expect(tick).not.toHaveClass('left-2');
    });

    it('in forced colours, draws an outline inside itself when highlighted', async () => {
      render(<DecoratedSample />);
      await openMenu();
      expect(screen.getByRole('menuitemcheckbox', { name: 'Owner' })).toHaveClass(
        'data-[highlighted]:outline-hidden',
        'data-[highlighted]:-outline-offset-2',
      );
    });

    it('draws a ring in the focus colour inside itself when highlighted', async () => {
      render(<DecoratedSample />);
      await openMenu();
      expect(screen.getByRole('menuitemcheckbox', { name: 'Owner' })).toHaveClass(
        'data-[highlighted]:ring-2',
        'data-[highlighted]:ring-inset',
        'data-[highlighted]:ring-focus-ring',
      );
    });
  });

  describe('MenuRadioItem', () => {
    /** A menu with a radio group whose value is `b`. */
    function RadioSample({
      onValueChange,
      betaRef,
    }: {
      onValueChange?: (value: string) => void;
      betaRef?: Ref<HTMLDivElement>;
    }) {
      return (
        <DropdownMenu>
          <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuRadioGroup value="b" onValueChange={onValueChange}>
              <MenuRadioItem value="a">Alpha</MenuRadioItem>
              <MenuRadioItem ref={betaRef} value="b">
                Beta
              </MenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    it("is a menuitemradio, checked with a tick when its value is the group's", async () => {
      render(<RadioSample />);
      await openMenu();
      const alpha = screen.getByRole('menuitemradio', { name: 'Alpha' });
      const beta = screen.getByRole('menuitemradio', { name: 'Beta' });
      expect(beta).toHaveAttribute('aria-checked', 'true');
      expect(beta.querySelector('svg')).toBeInTheDocument();
      expect(beta.textContent).toBe('Beta');
      expect(alpha).not.toHaveAttribute('aria-checked', 'true');
      expect(alpha.querySelector('svg')).not.toBeInTheDocument();
    });

    it('calls onValueChange with its value when chosen', async () => {
      const onValueChange = vi.fn();
      render(<RadioSample onValueChange={onValueChange} />);
      await openMenu();
      await userEvent.click(screen.getByRole('menuitemradio', { name: 'Alpha' }));
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenCalledWith('a');
    });

    it('forwards its ref to the item', async () => {
      const ref = createRef<HTMLDivElement>();
      render(<RadioSample betaRef={ref} />);
      await openMenu();
      expect(ref.current).toBe(screen.getByRole('menuitemradio', { name: 'Beta' }));
    });

    it('in forced colours, draws an outline inside itself when highlighted', async () => {
      render(<RadioSample />);
      await openMenu();
      expect(screen.getByRole('menuitemradio', { name: 'Alpha' })).toHaveClass(
        'data-[highlighted]:outline-hidden',
        'data-[highlighted]:-outline-offset-2',
      );
    });

    it('draws a ring in the focus colour inside itself when highlighted', async () => {
      render(<RadioSample />);
      await openMenu();
      expect(screen.getByRole('menuitemradio', { name: 'Alpha' })).toHaveClass(
        'data-[highlighted]:ring-2',
        'data-[highlighted]:ring-inset',
        'data-[highlighted]:ring-focus-ring',
      );
    });

    it('has no a11y violations while open', async () => {
      render(<RadioSample />);
      await openMenu();
      expect(
        await axe(document.body, { rules: { region: { enabled: false } } }),
      ).toHaveNoViolations();
    });
  });

  // Radix joins the keys typed within one second into one search, so each key
  // gets its own freshly opened menu.
  describe('type-ahead', () => {
    it('reaches an item with an icon by the first letter of its label', async () => {
      render(<TypeAheadSample />);
      await openMenu();
      await userEvent.keyboard('a');
      const item = screen.getByRole('menuitem', { name: 'Archive' });
      await waitFor(() => expect(item).toHaveFocus());
    });

    it('reaches a checked checkbox item by the first letter of its label', async () => {
      render(<TypeAheadSample />);
      await openMenu();
      await userEvent.keyboard('o');
      // The menu's only checkbox item, "Owner"; found by role alone so this
      // test turns on its type-ahead text, not on its name.
      const item = screen.getByRole('menuitemcheckbox');
      await waitFor(() => expect(item).toHaveFocus());
    });

    it('reaches an item whose label is an element by its text', async () => {
      render(<TypeAheadSample />);
      await openMenu();
      await userEvent.keyboard('d');
      const item = screen.getByRole('menuitem', { name: 'Delete' });
      await waitFor(() => expect(item).toHaveFocus());
    });

    it('reaches an item whose label is text with a value in it by its first letter', async () => {
      const name = 'ID';
      render(
        <DropdownMenu>
          <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
          <DropdownMenuContent>
            <MenuItem>Archive</MenuItem>
            {/* JSX passes `Copy {name}` as two parts, and the icon's character
                comes first in the item's text. */}
            <MenuItem icon={<span>⧉</span>}>Copy {name}</MenuItem>
            <MenuItem>Open</MenuItem>
          </DropdownMenuContent>
        </DropdownMenu>,
      );
      await openMenu();
      await userEvent.keyboard('c');
      const item = screen.getByRole('menuitem', { name: 'Copy ID' });
      await waitFor(() => expect(item).toHaveFocus());
    });

    it("uses the caller's own textValue", async () => {
      render(<TypeAheadSample />);
      await openMenu();
      await userEvent.keyboard('z');
      const item = screen.getByRole('menuitem', { name: 'Rename' });
      await waitFor(() => expect(item).toHaveFocus());
    });
  });

  it('has no a11y violations while open', async () => {
    render(<DecoratedSample />);
    await openMenu();
    // The content is portalled out of the container, so scan the body. The
    // `region` rule judges whether a page puts its content in landmarks; that
    // is the page's job, not a component's.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});
