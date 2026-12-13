import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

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

  it('names an item by its label alone and describes it by its shortcut', async () => {
    render(<DecoratedSample />);
    await openMenu();
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    expect(item).toHaveAccessibleName('Copy');
    expect(item).toHaveAccessibleDescription('⌘C');
    expect(screen.getByText('⧉').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('⌘C')).toHaveAttribute('aria-hidden', 'true');
  });

  it('reaches an item with an icon by the first letter of its label', async () => {
    render(<DecoratedSample />);
    await openMenu();
    await userEvent.keyboard('c');
    const item = screen.getByRole('menuitem', { name: 'Copy' });
    await waitFor(() => expect(item).toHaveFocus());
  });
});
