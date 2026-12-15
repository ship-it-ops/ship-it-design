import { DndContext } from '@dnd-kit/core';
import { SortableContext, useSortable } from '@dnd-kit/sortable';
import { Drawer } from '@ship-it-ui/ui';
import {
  act,
  cleanup,
  configure,
  fireEvent,
  getConfig,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { MENU_ITEM_FOCUS } from './MoveHandle';
import { SortableList, type SortableListProps } from './SortableList';
import {
  dragTo,
  drop,
  moveTo,
  pressAndRelease,
  pressEscape,
  settleDrag,
  startDrag,
  stubRects,
  type Point,
} from './test/drag';
import type { SortableMove } from './types';

interface Task {
  id: string;
  label: string;
}

const IDS = ['A', 'B', 'C', 'D', 'E'] as const;

/** A fresh copy of the tasks with these ids, each labelled with its id. */
function tasks(ids: readonly string[]): Task[] {
  return ids.map((id) => ({ id, label: id }));
}

type ListProps = Partial<SortableListProps<Task>>;

/** The list of the tasks with these ids, as a parent with no state of its own renders it. */
function list(ids: readonly string[], props: ListProps = {}) {
  return (
    <SortableList<Task>
      aria-label="Tasks"
      items={tasks(ids)}
      getId={(task) => task.id}
      getLabel={(task) => task.label}
      renderItem={(task) => <span>Task {task.label}</span>}
      onReorder={() => undefined}
      {...props}
    />
  );
}

/** What the parent does with a move: `apply` renders the order it is given. */
type Answer = (ids: string[], move: SortableMove, apply: (ids: string[]) => void) => void | false;

const applyAtOnce: Answer = (ids, _move, apply) => apply(ids);

/** A parent that holds the order in state and answers each move with `answer`. */
function Parent({ answer = applyAtOnce, onReorder, ...props }: ListProps & { answer?: Answer }) {
  const [order, setOrder] = useState<readonly string[]>(IDS);
  return list(order, {
    ...props,
    onReorder: (ids, move) => {
      onReorder?.(ids, move);
      return answer(ids, move, setOrder);
    },
  });
}

/** Applies each move 800ms after it is reported, as a parent that saves first would. */
const applyAfter800: Answer = (ids, _move, apply) => {
  setTimeout(() => apply(ids), 800);
};

/** The list's own status region; dnd-kit renders a `role="status"` region of its own. */
function region(): HTMLElement {
  const found = document.querySelector<HTMLElement>('[data-sortable-status]');
  if (!found) throw new Error('No status region');
  return found;
}

/** The labels of the rows, in the order on screen. */
function order(): string[] {
  return Array.from(document.querySelectorAll('li'), (row) =>
    (row.textContent ?? '').replace('Task ', ''),
  );
}

function handle(label: string): HTMLElement {
  return screen.getByRole('button', { name: `Move ${label}` });
}

function menuItem(name: string): HTMLElement {
  return screen.getByRole('menuitem', { name });
}

/** Opens the menu of the row with this label and chooses "Move to…": the dialog it opens. */
async function openMoveDialog(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
): Promise<HTMLElement> {
  await user.click(handle(label));
  await user.click(menuItem('Move to…'));
  return screen.getByRole('dialog', { name: `Move ${label}` });
}

/** The open dialog's position field. */
function positionField(): HTMLElement {
  return screen.getByRole('spinbutton', { name: 'Position' });
}

/** Moves fake time on by `ms` and lets React apply what the timers set. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const ROW = 50;

/** Each row 50px below the last, 44px tall and 400px wide, and the list around them. */
function stubListRects() {
  return stubRects((element) => {
    if (element.tagName === 'LI' && element.parentElement) {
      const index = Array.from(element.parentElement.children).indexOf(element);
      return { top: index * ROW, left: 0, width: 400, height: 44 };
    }
    if (element.tagName === 'UL') {
      return { top: 0, left: 0, width: 400, height: element.children.length * ROW };
    }
    return null;
  });
}

/** A point inside the row at `index`, by its handle. */
function rowAt(index: number): Point {
  return { x: 20, y: index * ROW + 22 };
}

/** Makes `prefers-reduced-motion: reduce` match. jsdom has no `matchMedia`. */
function stubReducedMotion() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

beforeAll(() => {
  // Radix places its menu with floating-ui, which watches sizes with a ResizeObserver; jsdom
  // has none.
  if (!('ResizeObserver' in globalThis)) {
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    });
  }
});

afterEach(async () => {
  // While fake timers are still on, so dnd-kit's click-swallowing listener is removed.
  await settleDrag();
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('SortableList: rendering', () => {
  it('renders the rows in order, each with one handle named after its label', () => {
    render(<Parent />);
    const rows = within(screen.getByRole('list', { name: 'Tasks' })).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    rows.forEach((row, index) => {
      const label = IDS[index];
      const buttons = within(row).getAllByRole('button');
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAccessibleName(`Move ${label}`);
      expect(buttons[0]).toHaveAttribute('aria-haspopup', 'menu');
      expect(buttons[0]).toHaveAttribute('aria-expanded', 'false');
      expect(within(row).getByText(`Task ${label}`)).toBeInTheDocument();
    });
  });

  it('has no menu in the page until one is opened', async () => {
    const user = userEvent.setup();
    const { container } = render(<Parent />);
    expect(container.querySelector('[role="menu"]')).toBeNull();
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    await user.click(handle('B'));
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
  });

  it('renders rows without handles when readOnly', () => {
    render(list(IDS, { readOnly: true }));
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByText('Task C')).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Move / })).toEqual([]);
  });

  it('shows `empty` in place of the list when there are no items, and not otherwise', () => {
    const { rerender } = render(list([], { empty: <p>No tasks yet</p> }));
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toEqual([]);
    rerender(list(IDS, { empty: <p>No tasks yet</p> }));
    expect(screen.queryByText('No tasks yet')).toBeNull();
    expect(screen.getAllByRole('listitem')).toHaveLength(5);
  });

  it('has no accessibility violations with the menu closed', async () => {
    const { container } = render(<Parent />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations with the menu open', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    await user.click(handle('B'));
    expect(await screen.findByRole('menu', { name: 'Move B' })).toBeInTheDocument();
    // The menu is portalled out of the container, so scan the body. The `region` rule judges
    // whether a page puts its content in landmarks; that is the page's job.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

describe('SortableList: opening the menu', () => {
  it('opens a menu named "Move B" on a click, with the four moves, and focus on the menu', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    const b = handle('B');
    await user.click(b);
    const menu = screen.getByRole('menu', { name: 'Move B' });
    expect(b).toHaveAttribute('aria-expanded', 'true');
    expect(b).toHaveAttribute('aria-controls', menu.id);
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Move up', 'Move down', 'Move to top', 'Move to bottom', 'Move to…']);
    // A pointer opens it without choosing an item for the person.
    expect(menu).toHaveFocus();
  });

  it.each(['{Enter}', ' ', '{ArrowDown}'])(
    'opens it for %j on the focused handle, with focus on its first enabled item',
    async (key) => {
      const user = userEvent.setup();
      render(<Parent />);
      act(() => handle('A').focus());
      await user.keyboard(key);
      const menu = screen.getByRole('menu', { name: 'Move A' });
      // "Move up" is the first item, and is disabled on the first row.
      expect(within(menu).getByRole('menuitem', { name: 'Move down' })).toHaveFocus();
    },
  );

  it('closes on Escape with focus back on the handle, and calls nothing', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    const b = handle('B');
    await user.click(b);
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    await waitFor(() => expect(b).toHaveFocus());
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('closes on a click outside, and calls nothing', async () => {
    const onReorder = vi.fn();
    // A modal menu sets `pointer-events: none` on the body; the click is meant to land outside.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <>
        <p>Outside</p>
        <Parent onReorder={onReorder} />
      </>,
    );
    await user.click(handle('B'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    // Radix starts listening for a press outside one tick after the menu opens.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    await user.click(screen.getByText('Outside'));
    await waitFor(() => expect(document.body.querySelector('[role="menu"]')).toBeNull());
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('gives its menu the data-theme of the scope the list is in, and none outside a scope', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <div data-theme="dark">
        <Parent />
      </div>,
    );
    await user.click(handle('B'));
    expect(screen.getByRole('menu')).toHaveAttribute('data-theme', 'dark');
    unmount();

    render(<Parent />);
    await user.click(handle('B'));
    expect(screen.getByRole('menu')).not.toHaveAttribute('data-theme');
  });
});

describe('SortableList: moves from the menu', () => {
  it.each<[string, string, string[], SortableMove]>([
    [
      'B',
      'Move down',
      ['A', 'C', 'B', 'D', 'E'],
      { id: 'B', from: 1, to: 2, afterId: 'C', beforeId: 'D' },
    ],
    [
      'B',
      'Move up',
      ['B', 'A', 'C', 'D', 'E'],
      { id: 'B', from: 1, to: 0, afterId: null, beforeId: 'A' },
    ],
    [
      'C',
      'Move to top',
      ['C', 'A', 'B', 'D', 'E'],
      { id: 'C', from: 2, to: 0, afterId: null, beforeId: 'A' },
    ],
    [
      'B',
      'Move to bottom',
      ['A', 'C', 'D', 'E', 'B'],
      { id: 'B', from: 1, to: 4, afterId: 'E', beforeId: null },
    ],
  ])(
    'on %s, "%s" calls onReorder once with the new order and the move',
    async (label, name, ids, move) => {
      const onReorder = vi.fn();
      const user = userEvent.setup();
      render(<Parent onReorder={onReorder} />);
      await user.click(handle(label));
      await user.click(menuItem(name));
      expect(onReorder).toHaveBeenCalledTimes(1);
      expect(onReorder).toHaveBeenCalledWith(ids, move);
      expect(order()).toEqual(ids);
    },
  );

  it.each([
    ['A', ['Move up', 'Move to top'], ['Move down', 'Move to bottom']],
    ['E', ['Move down', 'Move to bottom'], ['Move up', 'Move to top']],
  ])('on %s, disables %j and leaves %j enabled', async (label, disabled, enabled) => {
    const user = userEvent.setup();
    render(<Parent />);
    await user.click(handle(label));
    for (const name of disabled) expect(menuItem(name)).toHaveAttribute('aria-disabled', 'true');
    for (const name of enabled) expect(menuItem(name)).not.toHaveAttribute('aria-disabled');
  });

  it('gives every menu item the outline of a highlighted item in forced colours', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    await user.click(handle('B'));
    const items = screen.getAllByRole('menuitem');
    expect(items).toHaveLength(5);
    for (const item of items) expect(item).toHaveClass(...MENU_ITEM_FOCUS.split(' '));
  });
});

describe('SortableList: "Move to…" and its dialog', () => {
  it('ends the menu with "Move to…", which opens one dialog named "Move B" with focus on its position', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    expect(screen.queryByRole('dialog')).toBeNull();
    const b = handle('B');
    await user.click(b);
    const menu = screen.getByRole('menu', { name: 'Move B' });
    const moveTo = menuItem('Move to…');
    const items = within(menu).getAllByRole('menuitem');
    expect(items[items.length - 1]).toBe(moveTo);
    expect(moveTo.previousElementSibling).toHaveAttribute('role', 'separator');
    expect(moveTo).toHaveClass(...MENU_ITEM_FOCUS.split(' '));

    const focused = vi.fn();
    b.addEventListener('focus', focused);
    await user.click(moveTo);
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    const dialog = screen.getByRole('dialog', { name: 'Move B' });
    const position = within(dialog).getByRole('spinbutton', { name: 'Position' });
    expect(position).toHaveFocus();
    expect(position).toHaveValue(2);
    expect(position).toHaveAttribute('aria-valuemin', '1');
    expect(position).toHaveAttribute('aria-valuemax', '5');
    expect(position).toHaveAccessibleDescription('1 to 5');
    // Radix returns focus from a closed menu in a timer: the handle behind the dialog must not
    // take it.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    expect(focused).not.toHaveBeenCalled();
    expect(position).toHaveFocus();

    // Once the dialog closes, the handle takes focus.
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(focused).toHaveBeenCalled());
  });

  it('"Move" calls onReorder once with the order and the move, closes the dialog and focuses the handle', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    const dialog = await openMoveDialog(user, 'B');
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(positionField()).toHaveValue(4);
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    await waitFor(() => expect(handle('B')).toHaveFocus());
  });

  it('Enter in the position field does what "Move" does', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    await openMoveDialog(user, 'B');
    await user.keyboard('{ArrowUp}{ArrowUp}{Enter}');
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(handle('B')).toHaveFocus());
  });

  it('"Move" with the position unchanged calls nothing, closes the dialog and focuses the handle', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    const dialog = await openMoveDialog(user, 'B');
    expect(positionField()).toHaveValue(2);
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(order()).toEqual([...IDS]);
    await waitFor(() => expect(handle('B')).toHaveFocus());
  });

  it('keeps a typed position in 1 to 5: 0 shows 1, and 9 shows 5 and moves B last', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    const dialog = await openMoveDialog(user, 'B');
    fireEvent.change(positionField(), { target: { value: '0' } });
    expect(positionField()).toHaveValue(1);
    fireEvent.change(positionField(), { target: { value: '9' } });
    expect(positionField()).toHaveValue(5);
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'E', 'B'], {
      id: 'B',
      from: 1,
      to: 4,
      afterId: 'E',
      beforeId: null,
    });
  });

  it('rounds a typed 3.6 to position 4', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(<Parent onReorder={onReorder} />);
    const dialog = await openMoveDialog(user, 'B');
    fireEvent.change(positionField(), { target: { value: '3.6' } });
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
  });

  it.each(['Cancel', 'Escape'])(
    '%s calls nothing, closes the dialog and focuses the handle',
    async (how) => {
      const onReorder = vi.fn();
      const user = userEvent.setup();
      render(<Parent onReorder={onReorder} />);
      const dialog = await openMoveDialog(user, 'B');
      await user.keyboard('{ArrowUp}');
      if (how === 'Cancel') {
        await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      } else {
        await user.keyboard('{Escape}');
      }
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onReorder).not.toHaveBeenCalled();
      expect(order()).toEqual([...IDS]);
      await waitFor(() => expect(handle('B')).toHaveFocus());
    },
  );

  it('offers position 1 only in a list of one item, where "Move" calls nothing', async () => {
    const onReorder = vi.fn();
    const user = userEvent.setup();
    render(list(['A'], { onReorder }));
    const dialog = await openMoveDialog(user, 'A');
    expect(positionField()).toHaveValue(1);
    expect(positionField()).toHaveAttribute('aria-valuemax', '1');
    expect(positionField()).toHaveAccessibleDescription('1 to 1');
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('gives its dialog the data-theme of the scope the list is in, and none outside a scope', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <div data-theme="dark">
        <Parent />
      </div>,
    );
    expect(await openMoveDialog(user, 'B')).toHaveAttribute('data-theme', 'dark');
    unmount();

    render(<Parent />);
    expect(await openMoveDialog(user, 'B')).not.toHaveAttribute('data-theme');
  });

  it('gives "Move" and "Cancel" an outline for focus in forced colours', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    const dialog = await openMoveDialog(user, 'B');
    for (const name of ['Move', 'Cancel']) {
      expect(within(dialog).getByRole('button', { name })).toHaveClass(
        'focus-visible:outline-hidden',
      );
    }
  });

  it('has no accessibility violations with the dialog open', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    await openMoveDialog(user, 'B');
    // The dialog is portalled out of the container, so scan the body.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

describe('SortableList: what is announced, and focus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // After each userEvent call, React Testing Library waits for a 0ms timer, which it moves
    // fake time past only under Jest; under Vitest's fake timers it would wait forever, and
    // moving time on there would also run the list's own 0ms timer before a test can look.
    // Here each call simply runs, and `advance` alone moves time on.
    const { asyncWrapper } = getConfig();
    configure({ asyncWrapper: (run) => run() });
    onTestFinished(() => configure({ asyncWrapper }));
  });

  /** No waits between actions, so a test can look at the page straight after one. */
  const setupUser = () => userEvent.setup({ delay: null });

  it('leaves the region empty on the first render, and while nothing has moved', () => {
    render(<Parent />);
    expect(region().textContent).toBe('');
    advance(1000);
    expect(region().textContent).toBe('');
  });

  it('announces nothing when a move is reported, and that it moved once the parent renders it', async () => {
    const user = setupUser();
    const onAnnounce = vi.fn();
    const onReorder = vi.fn();
    render(
      <Parent
        onReorder={onReorder}
        onAnnounce={onAnnounce}
        answer={(ids, _move, apply) => {
          setTimeout(() => apply(ids), 500);
        }}
      />,
    );
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(region().textContent).toBe('');
    expect(onAnnounce).not.toHaveBeenCalled();
    expect(handle('B')).toHaveFocus();

    advance(500);
    expect(order()).toEqual(['A', 'C', 'B', 'D', 'E']);
    expect(region()).toHaveTextContent('Moved B to position 3 of 5.');
    expect(onAnnounce).toHaveBeenCalledTimes(1);
    expect(onAnnounce).toHaveBeenCalledWith('Moved B to position 3 of 5.');
    expect(handle('B')).toHaveFocus();
  });

  it('with a parent that applies the move at once, announces it after the menu has gone, and focuses the handle', async () => {
    const user = setupUser();
    let hiddenWhenAnnounced: boolean | null = null;
    const onAnnounce = vi.fn(() => {
      hiddenWhenAnnounced = region().closest('[aria-hidden="true"]') !== null;
    });
    render(<Parent onAnnounce={onAnnounce} />);
    advance(100);
    await user.click(handle('B'));
    // While the menu is open, Radix hides the rest of the page, the region included.
    expect(region().closest('[aria-hidden="true"]')).not.toBeNull();
    await user.click(menuItem('Move down'));
    advance(1);
    expect(region()).toHaveTextContent('Moved B to position 3 of 5.');
    expect(onAnnounce).toHaveBeenCalledTimes(1);
    expect(hiddenWhenAnnounced).toBe(false);
    expect(handle('B')).toHaveFocus();
  });

  it('focuses the moved handle when the data arrives with focus on the page, and leaves another control focused', async () => {
    const user = setupUser();
    const later: Answer = (ids, _move, apply) => {
      setTimeout(() => apply(ids), 500);
    };
    const { unmount } = render(<Parent answer={later} />);
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    // A browser drops focus to the page when it moves the focused row.
    act(() => handle('B').blur());
    expect(document.body).toHaveFocus();
    advance(500);
    expect(order()).toEqual(['A', 'C', 'B', 'D', 'E']);
    expect(handle('B')).toHaveFocus();
    unmount();

    render(
      <>
        <input aria-label="Note" />
        <Parent answer={later} />
      </>,
    );
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    act(() => screen.getByRole('textbox', { name: 'Note' }).focus());
    advance(500);
    expect(order()).toEqual(['A', 'C', 'B', 'D', 'E']);
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus();
  });

  it('says at once that a refused menu move was not moved', async () => {
    const user = setupUser();
    const onAnnounce = vi.fn();
    render(<Parent onAnnounce={onAnnounce} answer={() => false} />);
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
    expect(order()).toEqual([...IDS]);
    expect(onAnnounce.mock.calls).toEqual([['B was not moved. It is at position 2 of 5.']]);
    expect(handle('B')).toHaveFocus();
  });

  it('after a refused drag of B onto D, says it was not moved and shows B second at once', () => {
    stubListRects();
    render(<Parent answer={() => false} />);
    advance(100);
    dragTo(handle('B'), rowAt(1), rowAt(3));
    expect(order()).toEqual([...IDS]);
    advance(1);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
  });

  it('says it again for a second refusal of the same item, with the region empty in between', async () => {
    const user = setupUser();
    render(<Parent answer={() => false} />);
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');

    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    expect(region().textContent).toBe('');
    advance(1);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
  });

  it('says B was not moved when the parent renders some other change instead', async () => {
    const user = setupUser();
    const { rerender } = render(list(IDS));
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    expect(region().textContent).toBe('');
    rerender(list(['A', 'B', 'C', 'E', 'D']));
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
  });

  it('says B was put back when a later render returns it to where it came from', async () => {
    const user = setupUser();
    const { rerender } = render(list(IDS));
    advance(100);
    await user.click(handle('B'));
    await user.click(menuItem('Move down'));
    advance(1);
    rerender(list(['A', 'C', 'B', 'D', 'E']));
    expect(region()).toHaveTextContent('Moved B to position 3 of 5.');
    rerender(list(IDS));
    expect(region()).toHaveTextContent('B was put back at position 2 of 5.');
  });

  it('after 10 seconds with no answer, says B was not moved and shows it back; an answer at 11 seconds says nothing more', () => {
    stubListRects();
    const onAnnounce = vi.fn();
    const { rerender } = render(list(IDS, { onAnnounce }));
    advance(100);
    dragTo(handle('B'), rowAt(1), rowAt(3));
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    advance(9_999);
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    expect(region().textContent).toBe('');
    advance(1);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
    expect(order()).toEqual([...IDS]);

    advance(1_000);
    rerender(list(['A', 'C', 'D', 'B', 'E'], { onAnnounce }));
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
    expect(onAnnounce.mock.calls).toEqual([['B was not moved. It is at position 2 of 5.']]);
  });

  it('when a drop goes unanswered while a later drop waits, shows the order from before the first drop', () => {
    stubListRects();
    const onReorder = vi.fn();
    render(list(IDS, { onReorder }));
    advance(100);
    dragTo(handle('A'), rowAt(0), rowAt(1));
    expect(order()).toEqual(['B', 'A', 'C', 'D', 'E']);
    advance(1_000);
    dragTo(handle('B'), rowAt(0), rowAt(3));
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    advance(1_000);
    // A second drop of A starts its ten seconds again, so B's run out first.
    dragTo(handle('A'), rowAt(0), rowAt(1));
    expect(order()).toEqual(['C', 'A', 'D', 'B', 'E']);
    expect(onReorder).toHaveBeenCalledTimes(3);

    advance(9_000);
    expect(region()).toHaveTextContent('B was not moved. It is at position 2 of 5.');
    // B is back where it was before its drop; A's move still waits.
    expect(order()).toEqual(['B', 'A', 'C', 'D', 'E']);

    advance(2_000);
    expect(region()).toHaveTextContent('A was not moved. It is at position 1 of 5.');
    expect(order()).toEqual([...IDS]);
  });

  it('with a parent that applies each move 800ms later, announces two quick drags as moved, the second holding the first', () => {
    stubListRects();
    const onReorder = vi.fn();
    const onAnnounce = vi.fn();
    render(<Parent onReorder={onReorder} onAnnounce={onAnnounce} answer={applyAfter800} />);
    advance(100);
    const seen: string[] = [];
    const look = () => seen.push(region().textContent ?? '');

    dragTo(handle('B'), rowAt(1), rowAt(3));
    look();
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    advance(100);
    look();
    dragTo(handle('A'), rowAt(0), rowAt(1));
    look();
    expect(onReorder).toHaveBeenCalledTimes(2);
    expect(onReorder).toHaveBeenNthCalledWith(2, ['C', 'A', 'D', 'B', 'E'], {
      id: 'A',
      from: 0,
      to: 1,
      afterId: 'C',
      beforeId: 'D',
    });
    expect(order()).toEqual(['C', 'A', 'D', 'B', 'E']);

    advance(700);
    look();
    expect(region()).toHaveTextContent('Moved B to position 4 of 5.');
    expect(order()).toEqual(['C', 'A', 'D', 'B', 'E']);
    advance(100);
    look();
    expect(region()).toHaveTextContent('Moved A to position 2 of 5.');
    advance(10_000);
    look();

    expect(seen.filter((text) => text.includes('was not moved'))).toEqual([]);
    expect(onAnnounce.mock.calls).toEqual([
      ['Moved B to position 4 of 5.'],
      ['Moved A to position 2 of 5.'],
    ]);
  });

  it('keeps an earlier drop in place when a later drop is refused, and the next move still holds it', () => {
    stubListRects();
    const onReorder = vi.fn();
    render(
      <Parent
        onReorder={onReorder}
        answer={(ids, move, apply) => (move.id === 'E' ? false : applyAfter800(ids, move, apply))}
      />,
    );
    advance(100);
    dragTo(handle('B'), rowAt(1), rowAt(3));
    advance(50);
    dragTo(handle('E'), rowAt(4), rowAt(0));
    advance(1);
    expect(region()).toHaveTextContent('E was not moved. It is at position 5 of 5.');
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);

    advance(50);
    dragTo(handle('A'), rowAt(0), rowAt(1));
    expect(onReorder).toHaveBeenLastCalledWith(['C', 'A', 'D', 'B', 'E'], {
      id: 'A',
      from: 0,
      to: 1,
      afterId: 'C',
      beforeId: 'D',
    });
  });

  it('announces a move from the "Move to…" dialog as a menu move, and focuses the handle', async () => {
    const user = setupUser();
    const onReorder = vi.fn();
    render(<Parent onReorder={onReorder} />);
    advance(100);
    const dialog = await openMoveDialog(user, 'B');
    await user.keyboard('{ArrowUp}{ArrowUp}');
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    advance(1);
    expect(handle('B')).toHaveFocus();
    expect(region()).toHaveTextContent('Moved B to position 4 of 5.');
  });

  it('shows a move from the dialog once the parent applies it, as it does a menu move', async () => {
    const user = setupUser();
    render(
      <Parent
        answer={(ids, _move, apply) => {
          setTimeout(() => apply(ids), 500);
        }}
      />,
    );
    advance(100);
    const dialog = await openMoveDialog(user, 'B');
    await user.keyboard('{ArrowUp}{ArrowUp}');
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    advance(1);
    expect(order()).toEqual([...IDS]);
    expect(region().textContent).toBe('');
    expect(handle('B')).toHaveFocus();

    advance(500);
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
    expect(region()).toHaveTextContent('Moved B to position 4 of 5.');
    expect(handle('B')).toHaveFocus();
  });
});

describe('SortableList: dragging', () => {
  it('calls onReorder once with the new order and the move for a drag of B onto D', () => {
    stubListRects();
    const onReorder = vi.fn();
    render(<Parent onReorder={onReorder} />);
    dragTo(handle('B'), rowAt(1), rowAt(3));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
    expect(order()).toEqual(['A', 'C', 'D', 'B', 'E']);
  });

  it('opens no menu for a click straight after a drop', () => {
    stubListRects();
    render(<Parent />);
    const b = handle('B');
    dragTo(b, rowAt(1), rowAt(3));
    fireEvent.click(b);
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
  });

  it('opens the menu for a click after a press and release without movement', () => {
    stubListRects();
    const onReorder = vi.fn();
    render(<Parent onReorder={onReorder} />);
    const b = handle('B');
    pressAndRelease(b, rowAt(1));
    fireEvent.click(b);
    expect(screen.getByRole('menu', { name: 'Move B' })).toBeInTheDocument();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('keeps a drag going when the list re-renders with an equal copy of its items', () => {
    stubListRects();
    const onReorder = vi.fn();
    const { rerender } = render(list(IDS, { onReorder }));
    startDrag(handle('B'), rowAt(1));
    rerender(list(IDS, { onReorder }));
    drop(rowAt(3));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(['A', 'C', 'D', 'B', 'E'], {
      id: 'B',
      from: 1,
      to: 3,
      afterId: 'D',
      beforeId: 'E',
    });
  });

  it('calls nothing for a drop on the row the drag started on', () => {
    stubListRects();
    const onReorder = vi.fn();
    render(<Parent onReorder={onReorder} />);
    dragTo(handle('B'), rowAt(1), rowAt(1));
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('calls nothing for a drop with the pointer above the list, and moves B for a drop on A', async () => {
    stubListRects();
    const onReorder = vi.fn();
    render(<Parent onReorder={onReorder} />);
    dragTo(handle('B'), rowAt(1), { x: 20, y: -100 });
    expect(onReorder).not.toHaveBeenCalled();
    expect(order()).toEqual([...IDS]);

    await settleDrag();
    dragTo(handle('B'), rowAt(1), rowAt(0));
    expect(onReorder).toHaveBeenCalledWith(['B', 'A', 'C', 'D', 'E'], {
      id: 'B',
      from: 1,
      to: 0,
      afterId: null,
      beforeId: 'A',
    });
  });

  it('marks the dragged row with data-dragging="true" during a drag, and only then', () => {
    stubListRects();
    render(<Parent />);
    const rowB = handle('B').closest('li');
    expect(rowB).not.toHaveAttribute('data-dragging');
    startDrag(handle('B'), rowAt(1));
    expect(rowB).toHaveAttribute('data-dragging', 'true');
    expect(handle('A').closest('li')).not.toHaveAttribute('data-dragging');
    drop(rowAt(1));
    expect(rowB).not.toHaveAttribute('data-dragging');
  });

  it('cancels a drag on Escape, calling nothing and leaving a Drawer around the list open', () => {
    stubListRects();
    const onOpenChange = vi.fn();
    const onReorder = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange} title="Tasks" description="Put them in order.">
        <Parent onReorder={onReorder} />
      </Drawer>,
    );
    startDrag(handle('B'), rowAt(1));
    moveTo(rowAt(3));
    pressEscape();
    drop(rowAt(3));
    expect(onReorder).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(order()).toEqual([...IDS]);

    // With no drag under way, Escape is the drawer's.
    pressEscape();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('animates the rows a drag moves aside', () => {
    stubListRects();
    render(<Parent />);
    startDrag(handle('B'), rowAt(1));
    moveTo(rowAt(3));
    expect(handle('C').closest('li')?.style.transition).toContain('transform');
    drop(rowAt(3));
  });

  it('does not animate them when prefers-reduced-motion matches', () => {
    stubReducedMotion();
    stubListRects();
    render(<Parent />);
    startDrag(handle('B'), rowAt(1));
    moveTo(rowAt(3));
    expect(handle('C').closest('li')?.style.transition).toBe('');
    drop(rowAt(3));
  });
});

describe("SortableList: dnd-kit's own words are switched off", () => {
  const WORDS = /draggable item|press the space bar/i;

  it('puts no "draggable item" or "press the space bar" in the page, at rest or in a drag', () => {
    stubListRects();
    render(<Parent />);
    const b = handle('B');
    expect(document.body.textContent).not.toMatch(WORDS);
    expect(b).not.toHaveAttribute('aria-describedby');
    expect(b).not.toHaveAttribute('aria-roledescription');
    startDrag(b, rowAt(1));
    moveTo(rowAt(3));
    expect(document.body.textContent).not.toMatch(WORDS);
    drop(rowAt(3));
    expect(document.body.textContent).not.toMatch(WORDS);
  });

  it("finds them where dnd-kit's defaults are left on, so the check above can fail", () => {
    function Probe() {
      const { attributes, listeners, setNodeRef } = useSortable({ id: 'x' });
      return (
        <button type="button" ref={setNodeRef} {...attributes} {...listeners}>
          X
        </button>
      );
    }
    render(
      <DndContext>
        <SortableContext items={['x']}>
          <Probe />
        </SortableContext>
      </DndContext>,
    );
    expect(document.body.textContent).toMatch(WORDS);
    expect(screen.getByRole('button', { name: 'X' })).toHaveAttribute('aria-describedby');
  });
});
