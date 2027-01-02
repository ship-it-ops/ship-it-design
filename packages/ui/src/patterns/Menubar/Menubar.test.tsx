import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../../components/DirectionProvider';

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

  it("keeps the caller's aria-describedby beside the shortcut's", async () => {
    render(
      <>
        <span id="save-help">Saves the open file</span>
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem trailing="⌘S" aria-describedby="save-help">
                Save
              </MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </>,
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    const item = await screen.findByRole('menuitem', { name: 'Save' });
    const shortcut = screen.getByText('⌘S');
    expect(shortcut.id).not.toBe('');
    expect(item).toHaveAttribute('aria-describedby', `save-help ${shortcut.id}`);
    expect(item).toHaveAccessibleDescription('Saves the open file ⌘S');
  });

  // Forced colours drop the highlighted item's background; an outline shows.
  it('in forced colours, draws an outline inside an item when highlighted', async () => {
    render(<Sample />);
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    expect(await screen.findByRole('menuitem', { name: 'New' })).toHaveClass(
      'data-[highlighted]:outline-hidden',
      'data-[highlighted]:-outline-offset-2',
    );
  });

  // The highlighted item's background is too faint to see alone; a ring shows it.
  it('draws a ring in the focus colour inside an item when highlighted', async () => {
    render(<Sample />);
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }));
    expect(await screen.findByRole('menuitem', { name: 'New' })).toHaveClass(
      'data-[highlighted]:ring-2',
      'data-[highlighted]:ring-inset',
      'data-[highlighted]:ring-focus-ring',
    );
  });

  // Radix writes no `dir` on a menubar, so the arrow keys show the direction it
  // was given. The keys wrap around, so there are three menus: with two, either
  // arrow reaches the other one.
  it('moves from the first menu to the second on ArrowLeft inside a right-to-left DirectionProvider', async () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <Menubar>
            {['File', 'Edit', 'View'].map((name) => (
              <MenubarMenu key={name}>
                <MenubarTrigger>{name}</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem>{name} item</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
            ))}
          </Menubar>
        </DirectionProvider>
      </div>,
    );
    await userEvent.tab();
    expect(screen.getByRole('menuitem', { name: 'File' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus());
  });

  // Three menus again: were the provider to win, ArrowRight would wrap around
  // from the first to the third.
  it("keeps the caller's own dir inside a provider: ArrowRight moves from the first menu to the second", async () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <Menubar dir="ltr">
            {['File', 'Edit', 'View'].map((name) => (
              <MenubarMenu key={name}>
                <MenubarTrigger>{name}</MenubarTrigger>
                <MenubarContent>
                  <MenubarItem>{name} item</MenubarItem>
                </MenubarContent>
              </MenubarMenu>
            ))}
          </Menubar>
        </DirectionProvider>
      </div>,
    );
    await userEvent.tab();
    expect(screen.getByRole('menuitem', { name: 'File' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus());
  });

  it('has no a11y violations (closed)', async () => {
    const { container } = render(<Sample />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
