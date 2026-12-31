import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactNode } from 'react';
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

import { withStickyTriggerFocus } from './sticky-focus';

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
    // user-event has put its own function here by now.
    const { focus: focusBefore } = HTMLElement.prototype;
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());

    const calls = focus.mock.calls.filter((_call, i) => focus.mock.contexts[i] === trigger);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.[0]?.preventScroll).toBe(preventScroll);
    // It would end a scroll that the application has started.
    expect(scrollTo).not.toHaveBeenCalled();
    expect(HTMLElement.prototype.focus).toBe(focusBefore);
  });
});

/** The options of each focus call that `element` got. */
function focusOptions(focus: ReturnType<typeof spyOnFocus>, element: HTMLElement) {
  return focus.mock.calls
    .filter((_call, i) => focus.mock.contexts[i] === element)
    .map(([options]) => options);
}

function spyOnFocus() {
  return vi.spyOn(HTMLElement.prototype, 'focus');
}

/** A popover whose button is another element from the moment `Replace` is pressed. */
function ReplacedTrigger() {
  const [key, setKey] = useState('first');
  return (
    <Popover>
      <PopoverTrigger key={key}>Open</PopoverTrigger>
      <PopoverContent>
        <button type="button" onClick={() => setKey('second')}>
          Replace
        </button>
      </PopoverContent>
    </Popover>
  );
}

describe('the trigger in a sticky box that takes focus back without a scroll', () => {
  it.each([
    [
      'PopoverContent',
      <Popover key="popover">
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent id="mine">Text</PopoverContent>
      </Popover>,
    ],
    [
      'DropdownMenuContent',
      <DropdownMenu key="menu">
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent id="mine">
          <MenuItem>One</MenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    ],
  ])('is found when %s has an id of its own', async (_name, overlay) => {
    const focus = spyOnFocus();
    render(<header style={{ position: 'sticky' }}>{overlay}</header>);
    const trigger = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(trigger);
    focus.mockClear();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(focusOptions(focus, trigger)).toEqual([{ preventScroll: true }]);
  });

  it('is the one Radix picks among the two of one root', async () => {
    const focus = spyOnFocus();
    render(
      <header style={{ position: 'sticky' }}>
        <DialogRoot>
          <DialogTrigger>First</DialogTrigger>
          <DialogTrigger>Second</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Edit</DialogTitle>
          </DialogContent>
        </DialogRoot>
      </header>,
    );
    const second = screen.getByRole('button', { name: 'Second' });
    await userEvent.click(second);
    focus.mockClear();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(second).toHaveFocus());
    expect(focusOptions(focus, second)).toEqual([{ preventScroll: true }]);
  });

  it('is the new one when it was replaced while the content was open', async () => {
    const focus = spyOnFocus();
    render(
      <header style={{ position: 'sticky' }}>
        <ReplacedTrigger />
      </header>,
    );
    const first = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(first);
    await userEvent.click(screen.getByRole('button', { name: 'Replace' }));
    focus.mockClear();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus());
    const second = screen.getByRole('button', { name: 'Open' });
    expect(second).not.toBe(first);
    expect(focusOptions(focus, second)).toEqual([{ preventScroll: true }]);
  });
});

describe('withStickyTriggerFocus', () => {
  it('changes one focus call at most, and none after the current task', async () => {
    const focus = spyOnFocus();
    render(
      <header style={{ position: 'sticky' }}>
        <button type="button">In the header</button>
      </header>,
    );
    const button = screen.getByRole('button');
    const close = withStickyTriggerFocus();

    close(new Event('close'));
    close(new Event('close'));
    button.focus();
    button.focus();
    expect(focusOptions(focus, button)).toEqual([{ preventScroll: true }, undefined]);

    close(new Event('close'));
    await Promise.resolve();
    expect(HTMLElement.prototype.focus).toBe(focus);
  });

  it('changes no focus call when the caller prevents the default', () => {
    const focus = spyOnFocus();
    const event = new Event('close', { cancelable: true });
    withStickyTriggerFocus((closing) => closing.preventDefault())(event);
    expect(HTMLElement.prototype.focus).toBe(focus);
  });
});

it('content with a trigger still hands its element to the ref it is given', async () => {
  const ref = createRef<HTMLDivElement>();
  render(
    <Popover defaultOpen>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent ref={ref}>Text</PopoverContent>
    </Popover>,
  );
  expect(ref.current).toBe(await screen.findByRole('dialog'));
});
