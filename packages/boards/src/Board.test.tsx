import { DndContext } from '@dnd-kit/core';
import { SortableContext, useSortable } from '@dnd-kit/sortable';
import { Drawer } from '@ship-it-ui/ui';
import {
  act,
  cleanup,
  configure,
  getConfig,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useImperativeHandle, useState, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Board, type BoardColumn, type BoardProps } from './Board';
import { useHandleMap } from './dnd';
import {
  boardPoint,
  boardRect,
  dragTo,
  drop,
  moveTo,
  pressEscape,
  scrolled,
  settleDrag,
  startDrag,
  stubOffsetSize,
  stubRects,
  stubScroll,
  type Point,
} from './test/drag';
import type { BoardMove } from './types';

// From the package's entry, as a consumer imports them.
import type { BoardCardState, CardPosition } from './index';

// The column field of the "Move to…" dialog is a Radix Select, which scrolls its options into
// view and captures the pointer; jsdom has none of these.
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.hasPointerCapture) {
  HTMLElement.prototype.hasPointerCapture = vi.fn();
}
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.releasePointerCapture) {
  HTMLElement.prototype.releasePointerCapture = vi.fn();
}

interface Card {
  id: string;
  title: string;
}

type Columns = BoardColumn<Card>[];

/**
 * Each card's title. None is its id, so a handle name, an announcement or a dialog title built
 * from the id instead of the label fails.
 */
const TITLES: Readonly<Record<string, string>> = {
  T1: 'Rotate the keys',
  T2: 'Write docs',
  T3: 'Fix the build',
  D1: 'Review code',
  D2: 'Update the deps',
  B1: 'Remove the old flag',
};

/** Cards with these ids, each with its title. */
function cards(ids: readonly string[]): Card[] {
  return ids.map((id) => ({ id, title: TITLES[id] ?? `Card ${id}` }));
}

/** To do, Doing and Done and, with `blocked`, Blocked: closed to cards from other columns. */
function makeColumns({ blocked = false }: { blocked?: boolean } = {}): Columns {
  const columns: Columns = [
    { id: 'todo', title: 'To do', items: cards(['T1', 'T2', 'T3']) },
    { id: 'doing', title: 'Doing', items: cards(['D1', 'D2']) },
    { id: 'done', title: 'Done', items: [], empty: 'No cards' },
  ];
  if (!blocked) return columns;
  return [
    ...columns,
    { id: 'blocked', title: 'Blocked', items: cards(['B1']), acceptsDrop: false },
  ];
}

/** The columns with the move applied: the card taken out, and put at `index` of `toColumn`. */
function applyMove(columns: Columns, move: BoardMove): Columns {
  const card = columns.flatMap((column) => column.items).find((item) => item.id === move.id);
  if (!card) return columns;
  return columns.map((column) => {
    const items = column.items.filter((item) => item.id !== move.id);
    if (column.id === move.toColumn) items.splice(move.index, 0, card);
    return { ...column, items };
  });
}

function renderCard(card: Card, { handle, dragging }: BoardCardState) {
  return (
    <div data-testid={`card-${card.id}`} data-state={dragging ? 'dragging' : 'idle'}>
      <span>{card.title}</span>
      {handle}
    </div>
  );
}

type TestProps = Partial<BoardProps<Card>> & { ref?: Ref<HTMLElement> };

/** The board of these columns, as a parent with no state of its own renders it. */
function board(columns: Columns, props: TestProps = {}) {
  return (
    <Board<Card>
      aria-label="Sprint board"
      columns={columns}
      getId={(card) => card.id}
      getLabel={(card) => card.title}
      renderCard={renderCard}
      onMove={() => undefined}
      {...props}
    />
  );
}

type Update = (columns: Columns) => Columns;

/** What the parent does with a move: `apply` changes the columns it renders. */
type Answer = (move: BoardMove, apply: (update: Update) => void) => void | false;

const applyAtOnce: Answer = (move, apply) => apply((columns) => applyMove(columns, move));

/** Applies each move 800ms after it is reported, as a parent that saves first would. */
const applyAfter800: Answer = (move, apply) => {
  setTimeout(() => apply((columns) => applyMove(columns, move)), 800);
};

/** Neither applies nor refuses a move. */
const ignore: Answer = () => undefined;

/** Lets a test change what the parent renders. */
interface Control {
  set: (update: Update) => void;
}

/** A parent that holds the columns in state and answers each move with `answer`. */
function Parent({
  answer = applyAtOnce,
  initial,
  control,
  onMove,
  ...props
}: TestProps & { answer?: Answer; initial?: Columns; control?: Ref<Control> }) {
  const [columns, setColumns] = useState<Columns>(() => initial ?? makeColumns());
  useImperativeHandle(control, () => ({ set: setColumns }), []);
  return board(columns, {
    ...props,
    onMove: (move) => {
      onMove?.(move);
      return answer(move, setColumns);
    },
  });
}

/** The board's own status region; dnd-kit renders a `role="status"` region of its own. */
function region(): HTMLElement {
  const found = document.querySelector<HTMLElement>('[data-sortable-status]');
  if (!found) throw new Error('No status region');
  return found;
}

/** The list of the column with this title. */
function list(title: string): HTMLElement {
  return screen.getByRole('list', { name: title });
}

/** The ids of the cards in the list of the column with this title, in the order on screen. */
function cardsIn(title: string): string[] {
  return Array.from(
    list(title).querySelectorAll('[data-board-card]'),
    (card) => card.getAttribute('data-board-card') ?? '',
  );
}

function handle(label: string): HTMLElement {
  return screen.getByRole('button', { name: `Move ${label}` });
}

function menuItem(name: string): HTMLElement {
  return screen.getByRole('menuitem', { name });
}

type User = ReturnType<typeof userEvent.setup>;

/** Opens the menu of the card with this label and chooses "Move to…": the dialog it opens. */
async function openMoveDialog(user: User, label: string): Promise<HTMLElement> {
  await user.click(handle(label));
  await user.click(menuItem('Move to…'));
  return screen.getByRole('dialog', { name: `Move ${label}` });
}

/** The open dialog's column field. */
function columnField(): HTMLElement {
  return screen.getByRole('combobox', { name: 'Column' });
}

/** The open dialog's position field. */
function positionField(): HTMLElement {
  return screen.getByRole('spinbutton', { name: 'Position' });
}

/** The names of the options of the open column field. */
function columnOptions(): (string | null)[] {
  return screen.getAllByRole('option').map((option) => option.textContent);
}

/** Chooses the column with this title in the open dialog's column field. */
async function chooseColumn(user: User, title: string) {
  await user.click(columnField());
  await user.click(screen.getByRole('option', { name: title }));
}

/** The `li` of the card with this id. */
function cardRow(id: string): HTMLElement | null {
  return screen.getByTestId(`card-${id}`).closest('li');
}

/** Moves fake time on by `ms` and lets React apply what the timers set. */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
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

/**
 * Fake timers, and userEvent calls that simply run: after each call, React Testing Library waits
 * for a 0ms timer that Vitest's fake timers would never run. `advance` alone moves time on.
 */
function useFakeClock() {
  vi.useFakeTimers();
  const { asyncWrapper } = getConfig();
  configure({ asyncWrapper: (run) => run() });
  onTestFinished(() => configure({ asyncWrapper }));
}

/** No waits between actions, so a test can look at the page straight after one. */
const setupUser = () => userEvent.setup({ delay: null });

/** The classes that mark the highlighted menu item: a ring, and an outline forced colours keep. */
const HIGHLIGHTED_ITEM = [
  'data-[highlighted]:ring-2',
  'data-[highlighted]:ring-inset',
  'data-[highlighted]:ring-focus-ring',
  'data-[highlighted]:outline-hidden',
  'data-[highlighted]:-outline-offset-2',
];

const T1_INTO_DOING: BoardMove = {
  id: 'T1',
  fromColumn: 'todo',
  toColumn: 'doing',
  index: 1,
  afterId: 'D1',
  beforeId: 'D2',
};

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

describe('Board: structure', () => {
  it('is a section named by aria-label, with the className and the ref', () => {
    const ref = createRef<HTMLElement>();
    render(board(makeColumns(), { className: 'custom-board', ref }));
    const section = screen.getByRole('region', { name: 'Sprint board' });
    expect(section.tagName).toBe('SECTION');
    expect(section).toHaveClass('custom-board', 'flex');
    expect(ref.current).toBe(section);
  });

  it('sizes each column from the board, not the screen, and scrolls the board sideways only', () => {
    render(board(makeColumns()));
    const section = screen.getByRole('region', { name: 'Sprint board' });
    // `relative` keeps a hidden label inside it from widening the page.
    expect(section).toHaveClass('overflow-x-auto', 'overflow-y-hidden', 'relative');
    for (const title of ['To do', 'Doing', 'Done']) {
      const column = list(title).parentElement;
      expect(column).toHaveClass('basis-[85%]', 'shrink-0', 'md:flex-1');
      expect(column?.className).not.toMatch(/vw\]/);
    }
  });

  it('heads each column with an h3, or the level of columnHeadingAs', () => {
    const { unmount } = render(board(makeColumns()));
    for (const title of ['To do', 'Doing', 'Done']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toBeInTheDocument();
    }
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);
    unmount();

    render(board(makeColumns(), { columnHeadingAs: 'h2' }));
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'To do',
      'Doing',
      'Done',
    ]);
    expect(screen.queryAllByRole('heading', { level: 3 })).toEqual([]);
  });

  it("names each column's list by its heading, and lists its cards in order", () => {
    render(board(makeColumns()));
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(within(list('To do')).getAllByRole('listitem')).toHaveLength(3);
    expect(cardsIn('Doing')).toEqual(['D1', 'D2']);
    expect(cardsIn('Done')).toEqual([]);
  });

  it('puts header, lead and footer in their column, and empty in the list of a column with no cards', () => {
    const columns = makeColumns();
    columns[0] = {
      ...columns[0],
      header: <span>3 cards</span>,
      lead: <p>Not started</p>,
      footer: <button type="button">Add card</button>,
    } as BoardColumn<Card>;
    render(board(columns));
    const todo = list('To do');
    const todoColumn = todo.parentElement;
    const doingColumn = list('Doing').parentElement;
    const lead = screen.getByText('Not started');
    const footer = screen.getByRole('button', { name: 'Add card' });
    for (const slot of [screen.getByText('3 cards'), lead, footer]) {
      expect(todoColumn).toContainElement(slot);
      expect(doingColumn).not.toContainElement(slot);
      expect(todo).not.toContainElement(slot);
    }
    // The lead comes before the cards, the footer after them.
    expect(lead.compareDocumentPosition(todo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(footer.compareDocumentPosition(todo) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();

    expect(within(list('Done')).getByRole('listitem')).toHaveTextContent('No cards');
    expect(within(todo).queryByText('No cards')).toBeNull();
  });

  it('puts the handle where renderCard puts it: one per card, and no menu until one is opened', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    const t1 = handle('Rotate the keys');
    expect(screen.getByTestId('card-T1')).toContainElement(t1);
    expect(t1).toHaveAttribute('aria-haspopup', 'menu');
    for (const id of ['T1', 'T2', 'T3', 'D1', 'D2']) {
      const buttons = within(screen.getByTestId(`card-${id}`)).getAllByRole('button');
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAccessibleName(`Move ${TITLES[id]}`);
    }
    expect(screen.getAllByRole('button', { name: /^Move / })).toHaveLength(5);
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    await user.click(t1);
    expect(document.body.querySelector('[role="menu"]')).not.toBeNull();
  });

  it('renders the cards without handles when readOnly, and renderCard is given handle: null', () => {
    const spy = vi.fn(renderCard);
    render(board(makeColumns(), { readOnly: true, renderCard: spy }));
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(screen.getByTestId('card-D2')).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^Move / })).toEqual([]);
    expect(spy).toHaveBeenCalledWith(
      { id: 'T1', title: 'Rotate the keys' },
      { handle: null, dragging: false },
    );
    for (const [, state] of spy.mock.calls) expect(state.handle).toBeNull();
  });

  it('has no accessibility violations with the menu closed', async () => {
    const { container } = render(<Parent initial={makeColumns({ blocked: true })} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations with the menu open', async () => {
    const user = userEvent.setup();
    render(<Parent />);
    await user.click(handle('Write docs'));
    expect(await screen.findByRole('menu', { name: 'Move Write docs' })).toBeInTheDocument();
    // The menu is portalled out of the container, so scan the body. The `region` rule judges
    // whether a page puts its content in landmarks; that is the page's job.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

describe('Board: the menu', () => {
  it('offers "Move to the top of" each other column that takes cards, and not a closed one', async () => {
    const user = userEvent.setup();
    render(<Parent initial={makeColumns({ blocked: true })} />);
    await user.click(handle('Write docs'));
    const group = screen.getByRole('group', { name: 'Move to the top of' });
    const items = within(group).getAllByRole('menuitem');
    expect(items).toEqual([
      menuItem('Move to the top of Doing'),
      menuItem('Move to the top of Done'),
    ]);
    expect(items.map((item) => item.textContent)).toEqual(['Doing', 'Done']);
    for (const item of items) expect(item).toHaveClass(...HIGHLIGHTED_ITEM);
    expect(screen.queryByRole('menuitem', { name: /To do|Blocked/ })).toBeNull();
    // The four moves come first.
    expect(
      within(screen.getByRole('menu', { name: 'Move Write docs' }))
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Move up',
      'Move down',
      'Move to top',
      'Move to bottom',
      'Doing',
      'Done',
      'Move to…',
    ]);
  });

  it('offers every open column from a card in a closed one', async () => {
    const user = userEvent.setup();
    render(<Parent initial={makeColumns({ blocked: true })} />);
    await user.click(handle('Remove the old flag'));
    const group = screen.getByRole('group', { name: 'Move to the top of' });
    expect(
      within(group)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['To do', 'Doing', 'Done']);
  });

  it('has no such group when no other column takes cards', async () => {
    const user = userEvent.setup();
    const [todo] = makeColumns();
    const blocked = makeColumns({ blocked: true })[3];
    render(<Parent initial={[todo, blocked] as Columns} />);
    await user.click(handle('Rotate the keys'));
    const menu = screen.getByRole('menu', { name: 'Move Rotate the keys' });
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Move up', 'Move down', 'Move to top', 'Move to bottom', 'Move to…']);
    expect(within(menu).queryByRole('group')).toBeNull();
    const separators = within(menu).getAllByRole('separator');
    expect(separators).toHaveLength(1);
    expect(separators[0]?.nextElementSibling).toBe(menuItem('Move to…'));
  });

  it('moves a card to the top of another column: onMove once, then focus on its handle there', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T2',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 0,
      afterId: null,
      beforeId: 'D1',
    });
    expect(document.body.querySelector('[role="menu"]')).toBeNull();
    expect(cardsIn('Doing')).toEqual(['T2', 'D1', 'D2']);
    await waitFor(() =>
      expect(within(list('Doing')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus(),
    );
  });

  it('closes the menu before the move, so a card the parent moves at once does not mount with its menu open', async () => {
    const user = userEvent.setup();
    const menusWhenApplied: number[] = [];
    render(
      <Parent
        answer={(move, apply) => {
          // A parent that renders the move before returning.
          flushSync(() => apply((columns) => applyMove(columns, move)));
          menusWhenApplied.push(document.querySelectorAll('[role="menu"]').length);
        }}
      />,
    );
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    expect(cardsIn('Doing')).toEqual(['T2', 'D1', 'D2']);
    expect(menusWhenApplied).toEqual([0]);
  });

  it.each<[string, BoardMove]>([
    [
      'Move up',
      { id: 'T2', fromColumn: 'todo', toColumn: 'todo', index: 0, afterId: null, beforeId: 'T1' },
    ],
    [
      'Move down',
      { id: 'T2', fromColumn: 'todo', toColumn: 'todo', index: 2, afterId: 'T3', beforeId: null },
    ],
    [
      'Move to top',
      { id: 'T2', fromColumn: 'todo', toColumn: 'todo', index: 0, afterId: null, beforeId: 'T1' },
    ],
    [
      'Move to bottom',
      { id: 'T2', fromColumn: 'todo', toColumn: 'todo', index: 2, afterId: 'T3', beforeId: null },
    ],
  ])('on T2, "%s" calls onMove once with the move within its column', async (name, move) => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    await user.click(handle('Write docs'));
    await user.click(menuItem(name));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(move);
  });

  it('gives its menu the data-theme of the scope the board is in, and none outside a scope', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <div data-theme="dark">
        <Parent />
      </div>,
    );
    await user.click(handle('Write docs'));
    expect(screen.getByRole('menu')).toHaveAttribute('data-theme', 'dark');
    unmount();

    render(<Parent />);
    await user.click(handle('Write docs'));
    expect(screen.getByRole('menu')).not.toHaveAttribute('data-theme');
  });
});

describe('Board: "Move to…" and its dialog', () => {
  it("offers in its column field the card's own column, then each other column that takes cards", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Parent initial={makeColumns({ blocked: true })} />);
    await openMoveDialog(user, 'Write docs');
    // Focus starts on the first field.
    expect(columnField()).toHaveFocus();
    expect(columnField()).toHaveTextContent('To do');
    expect(columnField()).toHaveClass('focus-visible:outline-hidden');
    await user.click(columnField());
    expect(columnOptions()).toEqual(['To do', 'Doing', 'Done']);
    expect(screen.queryByRole('option', { name: 'Blocked' })).toBeNull();
    unmount();

    // A card in a closed column can stay there, or go to any open one.
    render(<Parent initial={makeColumns({ blocked: true })} />);
    await openMoveDialog(user, 'Remove the old flag');
    expect(columnField()).toHaveTextContent('Blocked');
    await user.click(columnField());
    expect(columnOptions()).toEqual(['Blocked', 'To do', 'Doing', 'Done']);
  });

  it("sets the position to 1 in another column and back to the card's own in its own, with that column's range", async () => {
    const user = userEvent.setup();
    render(<Parent initial={makeColumns({ blocked: true })} />);
    await openMoveDialog(user, 'Write docs');
    expect(positionField()).toHaveValue(2);
    expect(positionField()).toHaveAttribute('aria-valuemax', '3');

    await chooseColumn(user, 'Doing');
    expect(positionField()).toHaveValue(1);
    expect(positionField()).toHaveAttribute('aria-valuemax', '3');
    expect(positionField()).toHaveAccessibleDescription('1 to 3');

    await chooseColumn(user, 'Done');
    expect(positionField()).toHaveValue(1);
    expect(positionField()).toHaveAttribute('aria-valuemax', '1');
    expect(positionField()).toHaveAccessibleDescription('1 to 1');

    await chooseColumn(user, 'To do');
    expect(positionField()).toHaveValue(2);
    expect(positionField()).toHaveAttribute('aria-valuemax', '3');
    expect(positionField()).toHaveAccessibleDescription('1 to 3');
  });

  it.each(['Cancel', 'Escape'])(
    "%s calls nothing, and focuses the card's handle in To do",
    async (how) => {
      const onMove = vi.fn();
      const user = userEvent.setup();
      render(<Parent initial={makeColumns({ blocked: true })} onMove={onMove} />);
      const dialog = await openMoveDialog(user, 'Write docs');
      await chooseColumn(user, 'Doing');
      if (how === 'Cancel') {
        await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      } else {
        await user.keyboard('{Escape}');
      }
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onMove).not.toHaveBeenCalled();
      expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
      await waitFor(() =>
        expect(
          within(list('To do')).getByRole('button', { name: 'Move Write docs' }),
        ).toHaveFocus(),
      );
    },
  );

  it('has no accessibility violations with the dialog open', async () => {
    const user = userEvent.setup();
    render(<Parent initial={makeColumns({ blocked: true })} />);
    await openMoveDialog(user, 'Write docs');
    // The dialog is portalled out of the container, so scan the body.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

/** The text of each item of the open menu, in order. */
function menuTexts(): (string | null)[] {
  return within(screen.getByRole('menu'))
    .getAllByRole('menuitem')
    .map((item) => item.textContent);
}

/** The columns, with the order of the cards in To do kept. */
function fixedTodo(): Columns {
  return makeColumns().map((column) =>
    column.id === 'todo' ? { ...column, reorderable: false } : column,
  );
}

const FOUR_MOVES = ['Move up', 'Move down', 'Move to top', 'Move to bottom'];

describe('Board: canMove and reorderable', () => {
  it('names a column canMove refuses in neither the menu nor the dialog of that card, and offers it to others', async () => {
    const user = userEvent.setup();
    const canMove = (card: Card, column: string) => !(card.id === 'T2' && column === 'done');
    render(<Parent canMove={canMove} />);
    await user.click(handle('Write docs'));
    expect(menuTexts()).toEqual([...FOUR_MOVES, 'Doing', 'Move to…']);
    await user.click(menuItem('Move to…'));
    await user.click(columnField());
    expect(columnOptions()).toEqual(['To do', 'Doing']);
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await user.click(handle('Rotate the keys'));
    expect(menuTexts()).toEqual([...FOUR_MOVES, 'Doing', 'Done', 'Move to…']);
    await user.click(menuItem('Move to…'));
    await user.click(columnField());
    expect(columnOptions()).toEqual(['To do', 'Doing', 'Done']);
  });

  it.each<[string, () => TestProps & { initial?: Columns }]>([
    ['a column with reorderable: false', () => ({ initial: fixedTodo() })],
    ["a canMove that refuses the card's own column", () => ({ canMove: (_, to) => to !== 'todo' })],
  ])(
    'with %s, leaves out the four moves, and starts the dialog on the first other column',
    async (_name, props) => {
      const user = userEvent.setup();
      const onMove = vi.fn();
      render(<Parent {...props()} onMove={onMove} />);
      await user.click(handle('Write docs'));
      expect(menuTexts()).toEqual(['Doing', 'Done', 'Move to…']);
      // One separator, above "Move to…": none above the group, which now comes first.
      const separators = within(screen.getByRole('menu')).getAllByRole('separator');
      expect(separators).toHaveLength(1);
      expect(separators[0]?.nextElementSibling).toBe(menuItem('Move to…'));

      await user.click(menuItem('Move to…'));
      expect(columnField()).toHaveTextContent('Doing');
      expect(positionField()).toHaveValue(1);
      expect(positionField()).toHaveAttribute('aria-valuemax', '3');
      await user.click(columnField());
      expect(columnOptions()).toEqual(['Doing', 'Done']);
      await user.keyboard('{Escape}');
      await user.click(screen.getByRole('button', { name: 'Move' }));
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith({
        id: 'T2',
        fromColumn: 'todo',
        toColumn: 'doing',
        index: 0,
        afterId: null,
        beforeId: 'D1',
      });
    },
  );

  it('shows a card that may go nowhere the four moves, disabled, and nothing else', async () => {
    const user = userEvent.setup();
    render(<Parent canMove={() => false} />);
    await user.click(handle('Write docs'));
    expect(menuTexts()).toEqual(FOUR_MOVES);
    for (const name of FOUR_MOVES) expect(menuItem(name)).toHaveAttribute('aria-disabled', 'true');
    expect(within(screen.getByRole('menu')).queryByRole('separator')).toBeNull();
    expect(within(screen.getByRole('menu')).queryByRole('group')).toBeNull();
  });

  it('keeps a closed column closed, and a fixed order fixed, when canMove says yes', async () => {
    const user = userEvent.setup();
    const blocked = makeColumns({ blocked: true })[3] as BoardColumn<Card>;
    render(<Parent initial={[...fixedTodo(), blocked]} canMove={() => true} />);
    await user.click(handle('Write docs'));
    expect(menuTexts()).toEqual(['Doing', 'Done', 'Move to…']);
  });

  it.each(['Move to the top of Doing', 'Move up'])(
    'makes no move when canMove refuses "%s" between the menu opening and the click',
    async (name) => {
      const user = userEvent.setup();
      const onMove = vi.fn();
      let allowed = true;
      render(<Parent canMove={() => allowed} onMove={onMove} />);
      await user.click(handle('Write docs'));
      const item = menuItem(name);
      allowed = false;
      await user.click(item);
      expect(onMove).not.toHaveBeenCalled();
      expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    },
  );

  it('asks canMove nothing while no menu or dialog is open, then only about the card whose menu is', async () => {
    const user = userEvent.setup();
    const canMove = vi.fn((_card: Card, _column: string) => true);
    const { rerender } = render(<Parent canMove={canMove} />);
    rerender(<Parent canMove={canMove} className="again" />);
    expect(canMove).not.toHaveBeenCalled();
    await user.click(handle('Write docs'));
    expect(new Set(canMove.mock.calls.map(([card]) => card.id))).toEqual(new Set(['T2']));
    expect(new Set(canMove.mock.calls.map(([, column]) => column))).toEqual(
      new Set(['todo', 'doing', 'done']),
    );
  });

  it('puts the open dialog on its first column at position 1 when the column chosen is refused', async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    const { rerender } = render(<Parent initial={fixedTodo()} onMove={onMove} />);
    await openMoveDialog(user, 'Write docs');
    await user.click(screen.getByRole('button', { name: 'Increment' }));
    expect(positionField()).toHaveValue(2);

    rerender(<Parent onMove={onMove} canMove={(_, column) => column !== 'doing'} />);
    expect(columnField()).toHaveTextContent('Done');
    expect(positionField()).toHaveValue(1);
    expect(positionField()).toHaveAttribute('aria-valuemax', '1');
    await user.click(screen.getByRole('button', { name: 'Move' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0]?.[0]).toMatchObject({ id: 'T2', toColumn: 'done', index: 0 });
  });

  it("puts the open dialog back on the card's own place when the column chosen is refused", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    const { rerender } = render(<Parent onMove={onMove} />);
    await openMoveDialog(user, 'Write docs');
    await chooseColumn(user, 'Doing');
    expect(positionField()).toHaveValue(1);

    rerender(<Parent onMove={onMove} canMove={(_, column) => column !== 'doing'} />);
    expect(columnField()).toHaveTextContent('To do');
    expect(positionField()).toHaveValue(2);
    await user.click(screen.getByRole('button', { name: 'Move' }));
    expect(onMove).not.toHaveBeenCalled();
  });

  it('closes the open dialog for good when no column is left, and focuses the handle', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Parent />);
    await openMoveDialog(user, 'Write docs');
    rerender(<Parent canMove={() => false} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(handle('Write docs')).toHaveFocus());
    rerender(<Parent />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it.each<[string, TestProps, Partial<BoardColumn<Card>>]>([
    ['canMove refuses', { canMove: (_, column) => column !== 'doing' }, {}],
    ['with acceptsDrop: false', {}, { acceptsDrop: false }],
  ])('gives a card dropped on a column %s to the nearest open column', (_, props, doing) => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const initial = makeColumns().map((column) =>
      column.id === 'doing' ? { ...column, ...doing } : column,
    );
    render(<Parent initial={initial} onMove={onMove} {...props} />);
    // Beside Doing's second card, the nearest target is the second card of To do.
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'todo',
      index: 1,
      afterId: 'T2',
      beforeId: 'T3',
    });
    expect(cardsIn('To do')).toEqual(['T2', 'T1', 'T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'D2']);
  });

  it('calls nothing for a drop canMove refuses only since the drag began, and shows the card back', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    let refuses = false;
    render(<Parent canMove={() => !refuses} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    refuses = true;
    drop(boardPoint(1, 1));
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'D2']);
  });

  it('calls nothing for a drag within a column with reorderable: false', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent initial={fixedTodo()} onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(0, 2));
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
  });

  it('takes a card from another column where it is dropped in a column with reorderable: false', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const initial = makeColumns().map((column) => ({ ...column, reorderable: false }));
    render(<Parent initial={initial} onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(T1_INTO_DOING);
  });
});

describe('Board: the map of handles focus follows', () => {
  it("keeps a card's new handle when the old one goes after it registered, and forgets a handle that has left the page", async () => {
    const { result } = renderHook(() => useHandleMap());
    const old = document.createElement('button');
    const moved = document.createElement('button');
    document.body.append(old, moved);
    result.current.registerHandle('T2', old);
    // A card moved to another column: its new handle registers before the old one goes.
    result.current.registerHandle('T2', moved);
    old.remove();
    result.current.registerHandle('T2', null);
    await act(() => Promise.resolve());
    act(() => result.current.focusHandle('T2'));
    expect(moved).toHaveFocus();
    expect(result.current.isOwnHandle(moved)).toBe(true);

    moved.remove();
    result.current.registerHandle('T2', null);
    await act(() => Promise.resolve());
    expect(result.current.isOwnHandle(moved)).toBe(false);
  });

  /** A handle in the first of two rows of a list in the page, registered for T2, with focus. */
  function focusedHandle(map: ReturnType<typeof useHandleMap>) {
    const list = document.createElement('ul');
    const row = document.createElement('li');
    const button = document.createElement('button');
    row.append(button);
    list.append(row, document.createElement('li'));
    document.body.append(list);
    onTestFinished(() => list.remove());
    map.registerHandle('T2', button);
    act(() => button.focus());
    expect(map.hadFocus('T2')).toBe(true);
    return { list, row, button };
  }

  it('forgets that a handle had focus once it loses focus and stays in the page', async () => {
    const { result } = renderHook(() => useHandleMap());
    const { button } = focusedHandle(result.current);
    // As a click on plain text does: focus goes to the page itself.
    act(() => button.blur());
    await act(() => Promise.resolve());
    expect(document.body).toHaveFocus();
    expect(result.current.hadFocus('T2')).toBe(false);
  });

  // Chrome takes focus from an element it is about to take out of the page, and fires its
  // focusout, while the element is still in place: `blur()` and then the removal, in one task,
  // do the same here.
  it.each([
    ['leaves the page, with no event, as jsdom and Firefox do it', false],
    ['leaves the page, losing focus with a focusout just before, as Chrome does it', true],
  ])('remembers that a handle had focus when it %s', async (_name, focusoutFirst) => {
    const { result } = renderHook(() => useHandleMap());
    const { row, button } = focusedHandle(result.current);
    if (focusoutFirst) button.blur();
    row.remove();
    await act(() => Promise.resolve());
    expect(result.current.hadFocus('T2')).toBe(true);
  });

  it('remembers that a handle had focus when its row moves, losing focus with a focusout just before', async () => {
    const { result } = renderHook(() => useHandleMap());
    const { list, row, button } = focusedHandle(result.current);
    // The row is taken out, to go after the other row.
    button.blur();
    list.append(row);
    await act(() => Promise.resolve());
    expect(document.body).toHaveFocus();
    expect(result.current.hadFocus('T2')).toBe(true);
  });

  it('remembers that a handle had focus when it loses focus and takes it back at once', async () => {
    const { result } = renderHook(() => useHandleMap());
    const { button } = focusedHandle(result.current);
    act(() => {
      button.blur();
      button.focus();
    });
    await act(() => Promise.resolve());
    expect(result.current.hadFocus('T2')).toBe(true);
  });

  it('forgets that a handle had focus once another element takes focus, after the handle left the page', async () => {
    const { result } = renderHook(() => useHandleMap());
    const { row } = focusedHandle(result.current);
    const field = document.createElement('input');
    document.body.append(field);
    onTestFinished(() => field.remove());
    row.remove();
    await act(() => Promise.resolve());
    expect(result.current.hadFocus('T2')).toBe(true);
    act(() => field.focus());
    expect(result.current.hadFocus('T2')).toBe(false);
  });
});

describe('Board: dragging', () => {
  it.each<[string, Point, Point, BoardMove, string, string[]]>([
    [
      'Rotate the keys',
      boardPoint(0, 0),
      boardPoint(1, 1),
      T1_INTO_DOING,
      'Doing',
      ['D1', 'T1', 'D2'],
    ],
    [
      'Write docs',
      boardPoint(0, 1),
      boardPoint(2, 1),
      { id: 'T2', fromColumn: 'todo', toColumn: 'done', index: 0, afterId: null, beforeId: null },
      'Done',
      ['T2'],
    ],
    [
      'Review code',
      boardPoint(1, 0),
      boardPoint(1, 1),
      { id: 'D1', fromColumn: 'doing', toColumn: 'doing', index: 1, afterId: 'D2', beforeId: null },
      'Doing',
      ['D2', 'D1'],
    ],
  ])('a drag of %s calls onMove once with the whole move', (label, from, to, move, column, ids) => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    dragTo(handle(label), from, to);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(move);
    expect(cardsIn(column)).toEqual(ids);
  });

  it('shows the card in the column it is over during a drag, and marks it and the board as dragging', () => {
    stubRects(boardRect);
    render(<Parent />);
    const section = screen.getByRole('region', { name: 'Sprint board' });
    expect(section).not.toHaveAttribute('data-dragging');
    expect(cardRow('T1')).not.toHaveAttribute('data-dragging');
    expect(screen.getByTestId('card-T1')).toHaveAttribute('data-state', 'idle');

    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(cardsIn('To do')).toEqual(['T2', 'T3']);
    expect(screen.getByTestId('card-T1')).toHaveAttribute('data-state', 'dragging');
    expect(cardRow('T1')).toHaveAttribute('data-dragging', 'true');
    expect(section).toHaveAttribute('data-dragging', 'true');
    expect(cardRow('D1')).not.toHaveAttribute('data-dragging');

    drop(boardPoint(1, 1));
    expect(section).not.toHaveAttribute('data-dragging');
    expect(cardRow('T1')).not.toHaveAttribute('data-dragging');
  });

  it('never makes a closed column the target of a drag from another column', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent initial={makeColumns({ blocked: true })} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(3, 0));
    // Asserted while the pointer is over Blocked: after the drop, the move is refused anyway.
    expect(cardsIn('Blocked')).toEqual(['B1']);
    expect(cardsIn('Done')).toEqual(['T1']);
    drop(boardPoint(3, 0));
    expect(onMove.mock.calls.filter(([move]) => move.toColumn === 'blocked')).toEqual([]);
  });

  it('lets a card dragged out of a closed column come back to it in the same drag', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent initial={makeColumns({ blocked: true })} onMove={onMove} />);
    startDrag(handle('Remove the old flag'), boardPoint(3, 0));
    moveTo(boardPoint(0, 0));
    expect(cardsIn('To do')).toContain('B1');
    expect(cardsIn('Blocked')).toEqual([]);
    moveTo(boardPoint(3, 0));
    expect(cardsIn('Blocked')).toEqual(['B1']);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    drop(boardPoint(3, 0));
    expect(onMove).not.toHaveBeenCalled();
  });

  it('moves no other card aside while a card is held over one of its own column with reorderable: false', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent initial={fixedTodo()} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(0, 1));
    // The dragged card follows the pointer; the others stay where they are.
    expect(cardRow('T1')?.style.transform).not.toBe('');
    expect(cardRow('T2')?.style.transform).toBe('');
    expect(cardRow('T3')?.style.transform).toBe('');
    drop(boardPoint(0, 1));
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
  });

  it('puts a card dragged out of a column with reorderable: false and back at the place it started from', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent initial={fixedTodo()} onMove={onMove} />);
    startDrag(handle('Write docs'), boardPoint(0, 1));
    moveTo(boardPoint(1, 0));
    expect(cardsIn('To do')).toEqual(['T1', 'T3']);
    expect(cardsIn('Doing')).toContain('T2');
    // Back over the upper half of the first card, which would put it first.
    moveTo({ x: boardPoint(0, 0).x, y: boardPoint(0, 0).y - 10 });
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'D2']);
    drop({ x: boardPoint(0, 0).x, y: boardPoint(0, 0).y - 10 });
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
  });

  it('makes room for a card from another column in one with reorderable: false, and puts it where it is dropped', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const initial = makeColumns().map((column) => ({ ...column, reorderable: false }));
    render(<Parent initial={initial} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    moveTo(boardPoint(1, 0));
    expect(cardRow('D1')?.style.transform).not.toBe('');
    drop(boardPoint(1, 0));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 0,
      afterId: null,
      beforeId: 'D1',
    });
    expect(cardsIn('Doing')).toEqual(['T1', 'D1', 'D2']);
  });

  it('never makes a column canMove refuses the target of a drag of that card, and does for another card', async () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const canMove = (card: Card, column: string) => !(card.id === 'T1' && column === 'done');
    render(<Parent canMove={canMove} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(2, 0));
    expect(cardsIn('Done')).toEqual([]);
    expect(cardsIn('Doing')).toContain('T1');
    drop(boardPoint(2, 0));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ id: 'T1', toColumn: 'doing' }));

    await settleDrag();
    dragTo(handle('Write docs'), boardPoint(0, 0), boardPoint(2, 0));
    expect(cardsIn('Done')).toEqual(['T2']);
  });

  it('lets a card come back in the same drag to its own column when canMove refuses it there, at its place', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent canMove={(_, column) => column !== 'todo'} onMove={onMove} />);
    startDrag(handle('Write docs'), boardPoint(0, 1));
    moveTo(boardPoint(1, 0));
    expect(cardsIn('Doing')).toContain('T2');
    moveTo(boardPoint(0, 2));
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(cardRow('T3')?.style.transform).toBe('');
    drop(boardPoint(0, 2));
    expect(onMove).not.toHaveBeenCalled();
  });

  it('keeps a drag going when the parent renders equal columns again', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const control = createRef<Control>();
    render(<Parent control={control} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    const row = within(list('Doing')).getByTestId('card-T1').closest('li');
    expect(row).not.toBeNull();

    act(() => control.current?.set((columns) => structuredClone(columns)));
    act(() => control.current?.set((columns) => structuredClone(columns)));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(within(list('Doing')).getByTestId('card-T1').closest('li')).toBe(row);

    drop(boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(T1_INTO_DOING);
  });

  it('calls nothing for a drop with the pointer outside the board, and moves T1 for a drop on Doing', async () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), { x: 140, y: 900 });
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);

    // Below Doing, the nearest target is Doing's list: without the check, T1 would move there.
    await settleDrag();
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo({ x: 440, y: 900 });
    expect(cardsIn('Doing')).toContain('T1');
    drop({ x: 440, y: 900 });
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);

    await settleDrag();
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(T1_INTO_DOING);
  });

  it('shows a change of the data during a drag at once, and computes the drop against it', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const control = createRef<Control>();
    render(<Parent control={control} onMove={onMove} />);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    act(() =>
      control.current?.set((columns) =>
        columns.map((column) => ({
          ...column,
          items: column.items.filter((card) => card.id !== 'D2'),
        })),
      ),
    );
    expect(screen.queryByTestId('card-D2')).toBeNull();
    expect(cardsIn('Doing')).toEqual(['D1', 'T1']);
    drop(boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 1,
      afterId: 'D1',
      beforeId: null,
    });
  });

  it('cancels a drag on Escape, calling nothing and leaving a Drawer around the board open', () => {
    stubRects(boardRect);
    const onOpenChange = vi.fn();
    const onMove = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange} title="Board">
        <Parent onMove={onMove} />
      </Drawer>,
    );
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(cardsIn('Doing')).toContain('T1');
    pressEscape();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    drop(boardPoint(1, 1));
    expect(onMove).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);

    // With no drag under way, Escape is the drawer's.
    pressEscape();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('reports the move of a drag during which the container the board is in scrolls', () => {
    const onMove = vi.fn();
    render(
      <div data-testid="scroller" style={{ overflow: 'auto' }}>
        <Parent onMove={onMove} />
      </div>,
    );
    // The container has 600px of room to scroll when the drag begins.
    const container = stubScroll(screen.getByTestId('scroller'), {
      scrollHeight: 1000,
      clientHeight: 400,
    });
    stubRects((element) => scrolled(boardRect(element), container.offset));
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    // The page scrolls the board up by 300px under the pointer, which stays still: it is now
    // over Doing's list, below its cards.
    container.scrollTo({ top: 300 });
    drop(boardPoint(1, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 2,
      afterId: 'D2',
      beforeId: null,
    });
    expect(cardsIn('Doing')).toEqual(['D1', 'D2', 'T1']);
  });

  it('holds the board and each element around it to the scroll they had room for when the drag began, until Escape, the drop or unmount', async () => {
    stubRects(boardRect);
    function Page({ showBoard = true }: { showBoard?: boolean }) {
      return (
        <div data-testid="page" style={{ overflow: 'auto' }}>
          {showBoard && <Parent />}
        </div>
      );
    }
    const { rerender } = render(<Page />);
    // The page can scroll 300px down. The board, 752px of columns in 610px, can scroll 142px
    // sideways and not at all up and down.
    const page = stubScroll(screen.getByTestId('page'), { scrollHeight: 1000, clientHeight: 700 });
    const section = screen.getByRole('region', { name: 'Sprint board' });
    const board = stubScroll(section, {
      scrollHeight: 650,
      clientHeight: 650,
      scrollWidth: 752,
      clientWidth: 610,
    });
    const box = { height: 650, width: 610 };
    stubOffsetSize(section, box);

    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    // Past its room in both directions: held at it, and in a right-to-left page below 0.
    board.scrollTo({ top: 500, left: 1154 });
    expect(board.offset).toEqual({ top: 0, left: 142 });
    board.scrollTo({ left: -1154 });
    expect(board.offset.left).toBe(-142);
    // Within its room, and back: left alone.
    board.scrollTo({ left: 100 });
    expect(board.offset.left).toBe(100);
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(300);
    // The card makes Doing the tallest column, and the board 50px taller: the page gains 50px
    // of room, the board itself none.
    box.height = 700;
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(350);
    board.scrollTo({ top: 50 });
    expect(board.offset.top).toBe(0);

    // After Escape, nothing is held.
    pressEscape();
    board.scrollTo({ top: 500, left: 1154 });
    expect(board.offset).toEqual({ top: 500, left: 1154 });

    // Nor after the drop.
    await settleDrag();
    board.scrollTo({ top: 0, left: 0 });
    page.scrollTo({ top: 0 });
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(300);
    drop(boardPoint(0, 0));
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(2000);

    // Nor once the board has gone during a drag.
    await settleDrag();
    page.scrollTo({ top: 0 });
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(300);
    rerender(<Page showBoard={false} />);
    page.scrollTo({ top: 2000 });
    expect(page.offset.top).toBe(2000);
  });

  it('calls nothing for a drop with the pointer to the left or to the right of the board', async () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), { x: -100, y: boardPoint(0, 1).y });
    expect(onMove).not.toHaveBeenCalled();
    await settleDrag();
    // Right of Done, the nearest target is Done's list: without the check, the card would move.
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), { x: 1000, y: boardPoint(2, 1).y });
    expect(onMove).not.toHaveBeenCalled();
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);

    await settleDrag();
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(2, 1));
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("puts a card released on the blank area below another column's cards at the end of that column", () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), { x: boardPoint(1, 0).x, y: 500 });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 2,
      afterId: 'D2',
      beforeId: null,
    });
    expect(cardsIn('Doing')).toEqual(['D1', 'D2', 'T1']);
  });

  it('puts a card held over the lower half of a card in another column after it, judged by its centre', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    // Review code is 44px tall from y 50: the pointer, at the centre of the dragged card, is at
    // 90% of its height. The dragged card's top edge is still above Review code's middle.
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), {
      x: boardPoint(1, 0).x,
      y: 50 + 44 * 0.9,
    });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(T1_INTO_DOING);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
  });

  it('puts a card held over the upper half of a card in another column before it', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(<Parent onMove={onMove} />);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), {
      x: boardPoint(1, 0).x,
      y: 50 + 44 * 0.1,
    });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T1',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 0,
      afterId: null,
      beforeId: 'D1',
    });
  });

  it('leaves focus where it was after a drag', () => {
    stubRects(boardRect);
    render(<Parent />);
    act(() => handle('Update the deps').focus());
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(handle('Update the deps')).toHaveFocus();
  });

  it('animates the cards a drag moves aside', () => {
    stubRects(boardRect);
    render(<Parent />);
    startDrag(handle('Review code'), boardPoint(1, 0));
    moveTo(boardPoint(1, 1));
    expect(cardRow('D2')?.style.transition).toContain('transform');
    drop(boardPoint(1, 1));
  });

  it('does not animate them when prefers-reduced-motion matches', () => {
    stubReducedMotion();
    stubRects(boardRect);
    render(<Parent />);
    startDrag(handle('Review code'), boardPoint(1, 0));
    moveTo(boardPoint(1, 1));
    expect(cardRow('D2')?.style.transition).toBe('');
    drop(boardPoint(1, 1));
  });
});

describe("Board: dnd-kit's own words are switched off", () => {
  const WORDS = /draggable item|press the space bar/i;

  it('puts no "draggable item" or "press the space bar" in the page, at rest or in a drag', () => {
    stubRects(boardRect);
    render(<Parent />);
    const t1 = handle('Rotate the keys');
    expect(document.body.textContent).not.toMatch(WORDS);
    expect(t1).not.toHaveAttribute('aria-describedby');
    expect(t1).not.toHaveAttribute('aria-roledescription');
    startDrag(t1, boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    expect(document.body.textContent).not.toMatch(WORDS);
    drop(boardPoint(1, 1));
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

describe('Board: labels', () => {
  it('puts a labels override in the handle name, a menu item, an announcement and the dialog', async () => {
    const onAnnounce = vi.fn();
    const user = userEvent.setup();
    const labels = {
      handle: (label: string) => `Reorder ${label}`,
      moveToTopOf: (column: string) => `First in ${column}`,
      movedTo: ({ label, column, position, total }: CardPosition) =>
        `${label} is now ${position} of ${total} in ${column}.`,
      moveTo: 'Choose a place…',
      dialogTitle: (label: string) => `Place ${label}`,
    };
    render(<Parent labels={labels} onAnnounce={onAnnounce} />);
    expect(screen.queryByRole('button', { name: 'Move Write docs' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Reorder Write docs' }));
    expect(screen.getByRole('menu', { name: 'Reorder Write docs' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Move to the top of Doing' })).toBeNull();
    await user.click(menuItem('First in Doing'));
    expect(onAnnounce).toHaveBeenCalledWith('Write docs is now 1 of 3 in Doing.');
    // The region takes its first message 100ms after it mounts.
    await waitFor(() => expect(region()).toHaveTextContent('Write docs is now 1 of 3 in Doing.'));

    await user.click(screen.getByRole('button', { name: 'Reorder Write docs' }));
    await user.click(menuItem('Choose a place…'));
    expect(screen.getByRole('dialog', { name: 'Place Write docs' })).toBeInTheDocument();
  });
});

describe('Board: what is announced, and the layout after a drop', () => {
  beforeEach(() => {
    useFakeClock();
  });

  it('leaves the region empty on the first render, and while nothing has moved', () => {
    render(<Parent />);
    expect(region().textContent).toBe('');
    advance(1000);
    expect(region().textContent).toBe('');
  });

  it('announces a menu move once the parent applies it, with the column, and passes it to onAnnounce', async () => {
    const user = setupUser();
    const onAnnounce = vi.fn();
    render(<Parent onAnnounce={onAnnounce} />);
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    advance(1);
    expect(region()).toHaveTextContent('Moved Write docs to Doing, position 1 of 3.');
    expect(onAnnounce.mock.calls).toEqual([['Moved Write docs to Doing, position 1 of 3.']]);
    expect(within(list('Doing')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus();
  });

  it('announces nothing while the parent has not answered, and "not moved" when the data changes without the move', async () => {
    const user = setupUser();
    const control = createRef<Control>();
    render(<Parent answer={ignore} control={control} />);
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    advance(1);
    expect(region().textContent).toBe('');
    act(() =>
      control.current?.set((columns) =>
        columns.map((column) =>
          column.id === 'doing' ? { ...column, items: [...column.items].reverse() } : column,
        ),
      ),
    );
    expect(cardsIn('Doing')).toEqual(['D2', 'D1']);
    expect(region()).toHaveTextContent(
      'Write docs was not moved. It is in To do, position 2 of 3.',
    );
  });

  it('says a card was put back when a later render returns it to where it came from', () => {
    stubRects(boardRect);
    render(
      <Parent
        answer={(move, apply) => {
          apply((columns) => applyMove(columns, move));
          setTimeout(() => apply(() => makeColumns()), 500);
        }}
      />,
    );
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(region()).toHaveTextContent('Moved Rotate the keys to Doing, position 2 of 3.');
    advance(500);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent('Rotate the keys was put back in To do, position 1 of 3.');
  });

  it('does not call a card put back when the user moves the card now above it down past it', async () => {
    const user = setupUser();
    const onAnnounce = vi.fn();
    render(<Parent onAnnounce={onAnnounce} />);
    advance(100);
    await user.click(handle('Rotate the keys'));
    await user.click(menuItem('Move down'));
    advance(1);
    expect(cardsIn('To do')).toEqual(['T2', 'T1', 'T3']);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move down'));
    advance(1);
    // Rotate the keys is first again, between nothing and Write docs, but nobody put it back.
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region().textContent).toBe('Moved Write docs to To do, position 2 of 3.');
    expect(onAnnounce.mock.calls).toEqual([
      ['Moved Rotate the keys to To do, position 2 of 3.'],
      ['Moved Write docs to To do, position 2 of 3.'],
    ]);
  });

  it('keeps focus on a card put back into its column after a menu move to another, and never takes it from another control', async () => {
    const user = setupUser();
    // Applies each move at once; 600ms later the save fails and every card goes back.
    const putBackLater: Answer = (move, apply) => {
      apply((columns) => applyMove(columns, move));
      setTimeout(() => apply(() => makeColumns()), 600);
    };
    const { unmount } = render(<Parent answer={putBackLater} />);
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Done'));
    advance(1);
    expect(within(list('Done')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus();
    advance(600);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent('Write docs was put back in To do, position 2 of 3.');
    expect(within(list('To do')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus();
    unmount();

    render(
      <>
        <input aria-label="Note" />
        <Parent answer={putBackLater} />
      </>,
    );
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Done'));
    advance(1);
    act(() => screen.getByRole('textbox', { name: 'Note' }).focus());
    advance(600);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus();
  });

  it('leaves focus on the page after a put-back once the person clicked away from the handle', async () => {
    const user = setupUser();
    render(
      <>
        <p>Plain text</p>
        <Parent
          answer={(move, apply) => {
            apply((columns) => applyMove(columns, move));
            setTimeout(() => apply(() => makeColumns()), 600);
          }}
        />
      </>,
    );
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Done'));
    advance(1);
    expect(within(list('Done')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus();
    await user.click(screen.getByText('Plain text'));
    expect(document.body).toHaveFocus();
    advance(600);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent('Write docs was put back in To do, position 2 of 3.');
    expect(document.body).toHaveFocus();
  });

  it('puts focus back on the handle of a card whose drag into another column is refused', () => {
    stubRects(boardRect);
    render(<Parent answer={() => false} />);
    advance(100);
    act(() => handle('Rotate the keys').focus());
    // The card is shown in Doing during the drag: its handle in To do leaves the page.
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    advance(1);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in To do, position 1 of 3.',
    );
    expect(
      within(list('To do')).getByRole('button', { name: 'Move Rotate the keys' }),
    ).toHaveFocus();
  });

  it('puts focus back on the handle of a card whose drag into another column goes unanswered', () => {
    stubRects(boardRect);
    render(<Parent answer={ignore} />);
    advance(100);
    act(() => handle('Rotate the keys').focus());
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(document.body).toHaveFocus();
    advance(10_000);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in To do, position 1 of 3.',
    );
    expect(
      within(list('To do')).getByRole('button', { name: 'Move Rotate the keys' }),
    ).toHaveFocus();
  });

  it('keeps showing a dropped card in its new column until the parent applies the move', () => {
    stubRects(boardRect);
    render(
      <Parent
        answer={(move, apply) => {
          setTimeout(() => apply((columns) => applyMove(columns, move)), 500);
        }}
      />,
    );
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    advance(499);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(region().textContent).toBe('');
    advance(1);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(region()).toHaveTextContent('Moved Rotate the keys to Doing, position 2 of 3.');
  });

  it('after 10 seconds with no answer, says the card was not moved and shows it back', () => {
    stubRects(boardRect);
    const onAnnounce = vi.fn();
    render(<Parent answer={ignore} onAnnounce={onAnnounce} />);
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    advance(9_999);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(region().textContent).toBe('');
    advance(1);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in To do, position 1 of 3.',
    );
    expect(onAnnounce.mock.calls).toEqual([
      ['Rotate the keys was not moved. It is in To do, position 1 of 3.'],
    ]);
  });

  it('puts a refused drag back at once and says it was not moved', () => {
    stubRects(boardRect);
    render(<Parent answer={() => false} />);
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'D2']);
    advance(1);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in To do, position 1 of 3.',
    );
  });

  it('says a card was not moved when canMove refuses its drop only since the drag began', () => {
    stubRects(boardRect);
    let allowed = true;
    render(<Parent canMove={() => allowed} />);
    advance(100);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    allowed = false;
    drop(boardPoint(1, 1));
    advance(1);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in To do, position 1 of 3.',
    );
  });

  it('says a card was not moved when canMove refuses it only since the menu opened, and gives its handle focus', async () => {
    const user = setupUser();
    let allowed = true;
    render(<Parent canMove={() => allowed} />);
    advance(100);
    await user.click(handle('Write docs'));
    const item = menuItem('Move to the top of Doing');
    allowed = false;
    await user.click(item);
    advance(1);
    expect(region()).toHaveTextContent(
      'Write docs was not moved. It is in To do, position 2 of 3.',
    );
    expect(handle('Write docs')).toHaveFocus();
  });

  it('keeps a drop that is being saved, and says nothing, when canMove refuses the next move of that card as it is made', async () => {
    stubRects(boardRect);
    const user = setupUser();
    let allowed = true;
    render(<Parent canMove={() => allowed} answer={applyAfter800} />);
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    await settleDrag();
    await user.click(handle('Rotate the keys'));
    const item = menuItem('Move up');
    allowed = false;
    await user.click(item);
    advance(1);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(region().textContent).toBe('');
    advance(800);
    expect(region()).toHaveTextContent('Moved Rotate the keys to Doing, position 2 of 3.');
  });

  it('says nothing for a card dropped at the place the data gave it during the drag', () => {
    stubRects(boardRect);
    const control = createRef<Control>();
    render(<Parent control={control} />);
    advance(100);
    startDrag(handle('Write docs'), boardPoint(0, 1));
    moveTo(boardPoint(0, 0));
    act(() =>
      control.current?.set((columns) =>
        columns.map((column) => ({
          ...column,
          items: column.items.filter((item) => item.id !== 'T1'),
        })),
      ),
    );
    drop(boardPoint(0, 0));
    advance(1);
    expect(region().textContent).toBe('');
  });

  it('says nothing when a card canMove keeps at its place comes back to its column in the same drag', () => {
    stubRects(boardRect);
    render(<Parent canMove={(_, column) => column !== 'todo'} />);
    advance(100);
    startDrag(handle('Rotate the keys'), boardPoint(0, 0));
    moveTo(boardPoint(1, 1));
    moveTo(boardPoint(0, 2));
    drop(boardPoint(0, 2));
    advance(1);
    expect(cardsIn('To do')).toEqual(['T1', 'T2', 'T3']);
    expect(region().textContent).toBe('');
  });

  it('says it again for a second refused menu move in a row, with the region empty in between', async () => {
    const user = setupUser();
    render(<Parent answer={() => false} />);
    advance(100);
    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    advance(1);
    expect(region()).toHaveTextContent(
      'Write docs was not moved. It is in To do, position 2 of 3.',
    );

    await user.click(handle('Write docs'));
    await user.click(menuItem('Move to the top of Doing'));
    expect(region().textContent).toBe('');
    advance(1);
    expect(region()).toHaveTextContent(
      'Write docs was not moved. It is in To do, position 2 of 3.',
    );
  });

  it('with a parent that applies each move 800ms later, announces two quick drags as moved, the second placed after the first', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    const onAnnounce = vi.fn();
    render(<Parent onMove={onMove} onAnnounce={onAnnounce} answer={applyAfter800} />);
    advance(100);
    const seen: string[] = [];
    const look = () => seen.push(region().textContent ?? '');

    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    look();
    advance(100);
    look();
    // T2 is now first in To do on screen.
    startDrag(handle('Write docs'), boardPoint(0, 0));
    moveTo(boardPoint(1, 2));
    expect(cardsIn('Doing')).toContain('T1');
    drop(boardPoint(1, 2));
    look();
    expect(onMove).toHaveBeenCalledTimes(2);
    expect(onMove).toHaveBeenNthCalledWith(2, {
      id: 'T2',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 2,
      afterId: 'T1',
      beforeId: 'D2',
    });
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'T2', 'D2']);

    advance(700);
    look();
    expect(region()).toHaveTextContent('Moved Rotate the keys to Doing, position 2 of 3.');
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'T2', 'D2']);
    advance(100);
    look();
    expect(region()).toHaveTextContent('Moved Write docs to Doing, position 3 of 4.');
    advance(10_000);
    look();

    expect(seen.filter((text) => text.includes('was not moved'))).toEqual([]);
    expect(onAnnounce.mock.calls).toEqual([
      ['Moved Rotate the keys to Doing, position 2 of 3.'],
      ['Moved Write docs to Doing, position 3 of 4.'],
    ]);
  });

  it('keeps an earlier drop in its new column when a later drop is refused, and the next move still holds it', () => {
    stubRects(boardRect);
    const onMove = vi.fn();
    render(
      <Parent
        onMove={onMove}
        answer={(move, apply) => (move.id === 'T3' ? false : applyAfter800(move, apply))}
      />,
    );
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    advance(50);
    // T3 is second in To do on screen.
    dragTo(handle('Fix the build'), boardPoint(0, 1), boardPoint(2, 1));
    advance(1);
    expect(region()).toHaveTextContent(
      'Fix the build was not moved. It is in To do, position 3 of 3.',
    );
    expect(cardsIn('To do')).toEqual(['T2', 'T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);

    advance(50);
    dragTo(handle('Write docs'), boardPoint(0, 0), boardPoint(1, 2));
    expect(onMove).toHaveBeenLastCalledWith({
      id: 'T2',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 2,
      afterId: 'T1',
      beforeId: 'D2',
    });
  });

  it('keeps a waiting drop in its new column when a menu move of a card whose own drop into another column was applied earlier goes unanswered', async () => {
    stubRects(boardRect);
    const user = setupUser();
    render(
      <Parent
        // Applies the drop of T1 into Doing, and answers no move after it.
        answer={(move, apply) =>
          move.id === 'T1' && move.toColumn === 'doing' ? applyAtOnce(move, apply) : undefined
        }
      />,
    );
    advance(100);
    dragTo(handle('Rotate the keys'), boardPoint(0, 0), boardPoint(1, 1));
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'D2']);
    expect(region()).toHaveTextContent('Moved Rotate the keys to Doing, position 2 of 3.');

    advance(60_000);
    await user.click(handle('Rotate the keys'));
    await user.click(menuItem('Move to the top of Done'));
    advance(5_000);
    // T2 is now first in To do.
    dragTo(handle('Write docs'), boardPoint(0, 0), boardPoint(1, 2));
    expect(cardsIn('To do')).toEqual(['T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'T2', 'D2']);

    // T1's ten seconds run out: its menu move changed nothing on screen, and its drop was
    // applied long ago.
    advance(5_000);
    expect(region()).toHaveTextContent(
      'Rotate the keys was not moved. It is in Doing, position 2 of 3.',
    );
    expect(cardsIn('To do')).toEqual(['T3']);
    expect(cardsIn('Doing')).toEqual(['D1', 'T1', 'T2', 'D2']);
    expect(cardsIn('Done')).toEqual([]);
  });

  it('moves a card to the column and position chosen in its "Move to…" dialog, and announces it as a menu move', async () => {
    const user = setupUser();
    const onMove = vi.fn();
    render(<Parent initial={makeColumns({ blocked: true })} onMove={onMove} />);
    advance(100);
    const dialog = await openMoveDialog(user, 'Write docs');
    await chooseColumn(user, 'Doing');
    // Radix returns focus to the column field in a timer once its options close.
    advance(1);
    await user.click(positionField());
    await user.keyboard('{ArrowUp}');
    expect(positionField()).toHaveValue(2);
    await user.click(within(dialog).getByRole('button', { name: 'Move' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith({
      id: 'T2',
      fromColumn: 'todo',
      toColumn: 'doing',
      index: 1,
      afterId: 'D1',
      beforeId: 'D2',
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    advance(1);
    expect(cardsIn('Doing')).toEqual(['D1', 'T2', 'D2']);
    expect(within(list('Doing')).getByRole('button', { name: 'Move Write docs' })).toHaveFocus();
    expect(region()).toHaveTextContent('Moved Write docs to Doing, position 2 of 3.');
  });
});
