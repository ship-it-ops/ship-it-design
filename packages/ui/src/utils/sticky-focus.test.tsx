import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DialogContent, DialogRoot, DialogTitle, DialogTrigger } from '../components/Dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  MenuItem,
} from '../components/DropdownMenu';
import { Popover, PopoverContent, PopoverTrigger } from '../components/Popover';
import { DatePicker } from '../patterns/DatePicker';
import { DateRangePicker } from '../patterns/DateRangePicker';
import { Menubar, MenubarContent, MenubarMenu, MenubarTrigger } from '../patterns/Menubar';

/** Each overlay whose Radix trigger takes focus back, with that trigger the first button. */
const overlays: [name: string, overlay: ReactNode][] = [
  [
    'DialogContent',
    <DialogRoot key="dialog">
      <DialogTrigger>Open</DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Edit</DialogTitle>
      </DialogContent>
    </DialogRoot>,
  ],
  [
    'PopoverContent',
    <Popover key="popover">
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent>Text</PopoverContent>
    </Popover>,
  ],
  [
    'DropdownMenuContent',
    <DropdownMenu key="menu">
      <DropdownMenuTrigger>Open</DropdownMenuTrigger>
      <DropdownMenuContent>
        <MenuItem>One</MenuItem>
      </DropdownMenuContent>
    </DropdownMenu>,
  ],
  [
    'MenubarContent',
    <Menubar key="menubar">
      <MenubarMenu>
        <MenubarTrigger>Open</MenubarTrigger>
        <MenubarContent>Text</MenubarContent>
      </MenubarMenu>
    </Menubar>,
  ],
  ['DatePicker', <DatePicker key="date" />],
  ['DateRangePicker', <DateRangePicker key="range" />],
];

describe.each(overlays)('the page when %s gives focus back', (_name, overlay) => {
  // jsdom scrolls nothing, so this pins the call that ends the browser's scroll.
  const scrollTo = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('scrollTo', scrollTo);
    vi.stubGlobal('scrollY', 1500);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    scrollTo.mockReset();
  });

  async function openAndClose(position: 'sticky' | 'static') {
    render(<header style={{ position }}>{overlay}</header>);
    const trigger = screen.queryAllByRole('button')[0] ?? screen.getByRole('menuitem');
    await userEvent.click(trigger);
    expect(trigger).not.toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  }

  it('stays where it is for a trigger in a sticky box', async () => {
    await openAndClose('sticky');
    expect(scrollTo).toHaveBeenCalledWith({ left: 0, top: 1500, behavior: 'instant' });
  });

  it('is left to scroll to a trigger elsewhere', async () => {
    await openAndClose('static');
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
