import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

afterEach(() => vi.restoreAllMocks());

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
  it.each([
    ['is not scrolled for a trigger in a sticky box', 'sticky', true],
    ['is left to scroll to a trigger elsewhere', 'static', undefined],
  ] as const)('%s', async (_title, position, preventScroll) => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    render(<header style={{ position }}>{overlay}</header>);
    const trigger = screen.queryAllByRole('button')[0] ?? screen.getByRole('menuitem');
    await userEvent.click(trigger);
    expect(trigger).not.toHaveFocus();
    focus.mockClear();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());

    const calls = focus.mock.calls.filter((_call, i) => focus.mock.contexts[i] === trigger);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.[0]?.preventScroll).toBe(preventScroll);
    // It would end a scroll that the application has started.
    expect(scrollTo).not.toHaveBeenCalled();
    expect(Object.hasOwn(trigger, 'focus')).toBe(false);
  });
});
