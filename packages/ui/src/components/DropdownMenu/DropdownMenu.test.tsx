import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  MenuCheckboxItem,
  MenuItem,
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
