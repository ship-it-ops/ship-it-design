import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from './ContextMenu';

/** A context menu whose items carry a character icon and a shortcut hint. */
const DecoratedSample = () => (
  <ContextMenu>
    <ContextMenuTrigger>
      <div>target</div>
    </ContextMenuTrigger>
    <ContextMenuContent>
      <ContextMenuItem>Open</ContextMenuItem>
      <ContextMenuItem icon={<span>⧉</span>} trailing="⌘C">
        Copy
      </ContextMenuItem>
      <ContextMenuItem>Delete</ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
);

/**
 * A context menu for type-ahead: each item is reached by a different first
 * letter, and no label but "Copy ID" starts with "c".
 */
const TypeAheadSample = () => {
  const name = 'ID';
  return (
    <ContextMenu>
      <ContextMenuTrigger>
        <div>target</div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem>Open</ContextMenuItem>
        {/* JSX passes `Copy {name}` as two parts, and the icon's character
            comes first in the item's text. */}
        <ContextMenuItem icon={<span>⧉</span>}>Copy {name}</ContextMenuItem>
        <ContextMenuItem textValue="zzz">Rename</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};

async function openMenu() {
  await userEvent.pointer({ keys: '[MouseRight]', target: screen.getByText('target') });
  expect(await screen.findByRole('menu')).toBeInTheDocument();
}

describe('ContextMenu', () => {
  it('renders the trigger child', () => {
    render(
      <ContextMenu>
        <ContextMenuTrigger>
          <div>target</div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Open</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    expect(screen.getByText('target')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <ContextMenu>
        <ContextMenuTrigger>
          <div>x</div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Open</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  // Radix writes the direction it was given on the open menu.
  it('follows the DirectionProvider around it', async () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <DecoratedSample />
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
          <ContextMenu dir="ltr">
            <ContextMenuTrigger>
              <div>target</div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem>Open</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        </DirectionProvider>
      </div>,
    );
    await openMenu();
    expect(screen.getByRole('menu')).toHaveAttribute('dir', 'ltr');
  });

  it('names an item by its label alone and describes it by its shortcut', async () => {
    render(<DecoratedSample />);
    await openMenu();
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    expect(item).toHaveAccessibleName('Copy');
    expect(item).toHaveAccessibleDescription('⌘C');
    expect(screen.getByText('⧉').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('⌘C')).toHaveAttribute('aria-hidden', 'true');
  });

  it("keeps the caller's aria-describedby beside the shortcut's", async () => {
    render(
      <>
        <span id="copy-help">Copies the entity ID</span>
        <ContextMenu>
          <ContextMenuTrigger>
            <div>target</div>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem trailing="⌘C" aria-describedby="copy-help">
              Copy
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </>,
    );
    await openMenu();
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    const shortcut = screen.getByText('⌘C');
    expect(shortcut.id).not.toBe('');
    expect(item).toHaveAttribute('aria-describedby', `copy-help ${shortcut.id}`);
    expect(item).toHaveAccessibleDescription('Copies the entity ID ⌘C');
  });

  // Forced colours drop the highlighted item's background; an outline shows.
  it('in forced colours, draws an outline inside an item when highlighted', async () => {
    render(<DecoratedSample />);
    await openMenu();
    expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveClass(
      'data-[highlighted]:outline-hidden',
      'data-[highlighted]:-outline-offset-2',
    );
  });

  // The highlighted item's background is too faint to see alone; a ring shows it.
  it('draws a ring in the focus colour inside an item when highlighted', async () => {
    render(<DecoratedSample />);
    await openMenu();
    expect(screen.getByRole('menuitem', { name: 'Open' })).toHaveClass(
      'data-[highlighted]:ring-2',
      'data-[highlighted]:ring-inset',
      'data-[highlighted]:ring-focus-ring',
    );
  });

  // Radix joins the keys typed within one second into one search, so each key
  // gets its own freshly opened menu.
  it('reaches an item with an icon by the first letter of its label', async () => {
    render(<DecoratedSample />);
    await openMenu();
    await userEvent.keyboard('c');
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    await waitFor(() => expect(item).toHaveFocus());
  });

  it('reaches an item whose label is text with a value in it by its first letter', async () => {
    render(<TypeAheadSample />);
    await openMenu();
    await userEvent.keyboard('c');
    const item = screen.getByRole('menuitem', { name: 'Copy ID' });
    await waitFor(() => expect(item).toHaveFocus());
  });

  it("uses the caller's own textValue over the label for type-ahead", async () => {
    render(<TypeAheadSample />);
    await openMenu();
    await userEvent.keyboard('z');
    const item = screen.getByRole('menuitem', { name: 'Rename' });
    await waitFor(() => expect(item).toHaveFocus());
  });
});
