import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from './Menubar';

function Sample() {
  return (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>New</MenubarItem>
          <MenubarItem trailing="⌘S">Save</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}

describe('Menubar', () => {
  it('renders triggers', () => {
    render(<Sample />);
    expect(screen.getByRole('menuitem', { name: 'File' })).toBeInTheDocument();
  });

  it('opens content when activated', async () => {
    render(<Sample />);
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    expect(await screen.findByText('Save')).toBeInTheDocument();
  });

  it('names an item by its label alone and describes it by its shortcut', async () => {
    render(<Sample />);
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    const item = await screen.findByRole('menuitem', { name: 'Save' });
    expect(item).toHaveAccessibleName('Save');
    expect(item).toHaveAccessibleDescription('⌘S');
    expect(screen.getByText('⌘S')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has no a11y violations (closed)', async () => {
    const { container } = render(<Sample />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
