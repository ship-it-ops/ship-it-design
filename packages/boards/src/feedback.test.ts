import { describe, expect, it } from 'vitest';

import {
  dataChanged,
  expired,
  idle,
  refused,
  reported,
  type FeedbackEvent,
  type FeedbackResult,
  type FeedbackState,
  type PendingMove,
} from './feedback';
import type { ColumnIds } from './move';

type Source = PendingMove['source'];

/** A list: a board of one column. */
const list = (...ids: string[]): ColumnIds[] => [{ id: 'list', ids, acceptsDrop: true }];

/** A board of two columns. */
const board = (todo: string[], done: string[]): ColumnIds[] => [
  { id: 'todo', ids: todo, acceptsDrop: true },
  { id: 'done', ids: done, acceptsDrop: true },
];

/** `around`: the items on either side of it at `from`, before the move. */
function move(
  id: string,
  from: [string, number],
  to: [string, number],
  afterId: string | null,
  beforeId: string | null,
  source: Source,
  around: [string | null, string | null],
): PendingMove {
  return {
    id,
    from: { column: from[0], index: from[1] },
    to: { column: to[0], index: to[1] },
    afterId,
    beforeId,
    fromAfterId: around[0],
    fromBeforeId: around[1],
    source,
  };
}

function event(
  kind: FeedbackEvent['kind'],
  id: string,
  column: string,
  index: number,
  focus: boolean,
): FeedbackEvent {
  return { kind, id, place: { column, index }, focus };
}

function state(pending: PendingMove[], settled: PendingMove[] = []): FeedbackState {
  return {
    pending: new Map(pending.map((m) => [m.id, m])),
    settled: new Map(settled.map((m) => [m.id, m])),
  };
}

/** A deep copy of a state's entries, to show the state passed in did not change. */
function snapshot(s: FeedbackState) {
  return structuredClone({ pending: [...s.pending.entries()], settled: [...s.settled.entries()] });
}

/** Calls `fn` with `start`, and checks `start` is the same afterwards. */
function run(start: FeedbackState, fn: (s: FeedbackState) => FeedbackResult): FeedbackResult {
  const before = snapshot(start);
  const result = fn(start);
  expect(snapshot(start)).toEqual(before);
  return result;
}

// The list starts as A B C D E.
const START = list('A', 'B', 'C', 'D', 'E');

/** B, from second (between A and C) to fourth: A C D B E. */
const bDown = (source: Source) => move('B', ['list', 1], ['list', 3], 'D', 'E', source, ['A', 'C']);
/** A, reported after B's move, to the end: C D B E A. */
const A_END = move('A', ['list', 0], ['list', 4], 'E', null, 'drag', [null, 'C']);
/** E, reported after B's move, to the top: E A C D B. */
const E_TOP = move('E', ['list', 4], ['list', 0], null, 'A', 'drag', ['B', null]);
/** B again, from fourth to the top: B A C D E. */
const B_UP = move('B', ['list', 3], ['list', 0], null, 'A', 'drag', ['D', 'E']);

/** On the board todo A B C and done D E, B into done between D and E. */
const bAcross = (source: Source) =>
  move('B', ['todo', 1], ['done', 1], 'D', 'E', source, ['A', 'C']);

/** A, from first (before B) to second: B A C D E. */
const A_DOWN = move('A', ['list', 0], ['list', 1], 'B', 'C', 'menu', [null, 'B']);

describe('idle', () => {
  it('has nothing pending or settled', () => {
    expect(idle.pending.size).toBe(0);
    expect(idle.settled.size).toBe(0);
  });
});

describe('reported', () => {
  it.each<[string, FeedbackState, PendingMove, PendingMove[], PendingMove[]]>([
    ['a move into an empty state', idle, bDown('drag'), [bDown('drag')], []],
    ['a move after another item’s', state([bDown('menu')]), A_END, [bDown('menu'), A_END], []],
    ['a second move of the same item', state([bDown('menu')]), B_UP, [B_UP], []],
    [
      'a second move of an item reported before another',
      state([bDown('menu'), A_END]),
      B_UP,
      [A_END, B_UP],
      [],
    ],
    ['a new move of an item whose move was settled', state([], [bDown('menu')]), B_UP, [B_UP], []],
    [
      // B left the place after A: A's settled move is no longer watched.
      'a move of an item from beside one whose move is settled, and stops watching that one',
      state([], [A_END]),
      bDown('drag'),
      [bDown('drag')],
      [],
    ],
    [
      // In B A C D E, E from last to fourth, between C and D: A is not beside it.
      'a move of an item while another’s move, away from it, is settled',
      state([], [A_DOWN]),
      move('E', ['list', 4], ['list', 3], 'C', 'D', 'drag', ['D', null]),
      [move('E', ['list', 4], ['list', 3], 'C', 'D', 'drag', ['D', null])],
      [A_DOWN],
    ],
  ])('keeps %s', (_name, start, pendingMove, pending, settled) => {
    const before = snapshot(start);
    const next = reported(start, pendingMove);
    expect(snapshot(start)).toEqual(before);
    expect([...next.pending.values()]).toEqual(pending);
    expect([...next.pending.keys()]).toEqual(pending.map((m) => m.id));
    expect([...next.settled.values()]).toEqual(settled);
  });

  // A's move is settled: the data shows B A C D E. Each move here takes an item from beside A
  // or puts one there: the kind of move that can bring A back between the items it left
  // without A itself being moved.
  it.each<[string, PendingMove]>([
    [
      'the item it follows, B, moves away: A C B D E',
      move('B', ['list', 0], ['list', 2], 'C', 'D', 'drag', [null, 'A']),
    ],
    [
      'the item that follows it, C, moves away: B A D E C',
      move('C', ['list', 2], ['list', 4], 'E', null, 'drag', ['A', 'D']),
    ],
    [
      'an item, E, moves in before it: B E A C D',
      move('E', ['list', 4], ['list', 1], 'B', 'A', 'drag', ['D', null]),
    ],
    [
      'an item, D, moves in after it: B A D C E',
      move('D', ['list', 3], ['list', 2], 'A', 'C', 'drag', ['C', 'E']),
    ],
  ])('stops watching a settled move when %s', (_name, next) => {
    const start = state([], [A_DOWN]);
    const before = snapshot(start);
    const result = reported(start, next);
    expect(snapshot(start)).toEqual(before);
    expect([...result.pending.values()]).toEqual([next]);
    expect(result.settled.size).toBe(0);
  });
});

describe.each([
  ['refused', refused],
  ['expired', expired],
] as const)('%s', (_label, answer) => {
  it.each<[string, FeedbackState, string, ColumnIds[], FeedbackEvent[], PendingMove[]]>([
    [
      'a drag: not moved at its place, without focus',
      state([bDown('drag')]),
      'B',
      START,
      [event('notMoved', 'B', 'list', 1, false)],
      [],
    ],
    [
      'a menu move: not moved at its place, with focus',
      state([bDown('menu')]),
      'B',
      START,
      [event('notMoved', 'B', 'list', 1, true)],
      [],
    ],
    [
      'a move whose item is elsewhere now: not moved at its place in the columns given',
      state([bDown('menu')]),
      'B',
      list('Z', 'A', 'B', 'C', 'D', 'E'),
      [event('notMoved', 'B', 'list', 2, true)],
      [],
    ],
    [
      'a move whose item is no longer in the data: no event',
      state([bDown('menu')]),
      'B',
      list('A', 'C', 'D', 'E'),
      [],
      [],
    ],
    [
      'one of two moves: the other stays pending',
      state([bDown('menu'), A_END]),
      'B',
      START,
      [event('notMoved', 'B', 'list', 1, true)],
      [A_END],
    ],
    [
      'the later of two moves: the earlier stays pending',
      state([bDown('menu'), A_END]),
      'A',
      START,
      [event('notMoved', 'A', 'list', 0, false)],
      [bDown('menu')],
    ],
    [
      'a card’s move on a board: not moved in its column',
      state([bAcross('menu')]),
      'B',
      board(['A', 'B', 'C'], ['D', 'E']),
      [event('notMoved', 'B', 'todo', 1, true)],
      [],
    ],
  ])('answers %s', (_name, start, id, columns, events, pending) => {
    const result = run(start, (s) => answer(s, id, columns));
    expect(result.events).toEqual(events);
    expect([...result.state.pending.values()]).toEqual(pending);
    expect(result.state.settled.size).toBe(0);
  });

  it.each<[string, FeedbackState, string]>([
    ['an item with nothing pending', state([A_END]), 'B'],
    ['an item whose move was settled', state([], [bDown('menu')]), 'B'],
    ['an item in the idle state', idle, 'B'],
  ])('changes nothing for %s', (_name, start, id) => {
    const result = run(start, (s) => answer(s, id, START));
    expect(result.events).toEqual([]);
    expect(result.state).toBe(start);
  });
});

describe('dataChanged', () => {
  it.each<[string, FeedbackState, ColumnIds[], FeedbackEvent[], PendingMove[], PendingMove[]]>([
    // A move shown at its place.
    [
      'a drag shown at its index: moved, without focus',
      state([bDown('drag')]),
      list('A', 'C', 'D', 'B', 'E'),
      [event('moved', 'B', 'list', 3, false)],
      [],
      [bDown('drag')],
    ],
    [
      'a menu move shown at its index: moved, with focus',
      state([bDown('menu')]),
      list('A', 'C', 'D', 'B', 'E'),
      [event('moved', 'B', 'list', 3, true)],
      [],
      [bDown('menu')],
    ],
    [
      'a move shown between its neighbours after an item was added above: moved',
      state([bDown('menu')]),
      list('Z', 'A', 'C', 'D', 'B', 'E'),
      [event('moved', 'B', 'list', 4, true)],
      [],
      [bDown('menu')],
    ],
    [
      'a move shown at its index between other neighbours: moved',
      state([bDown('drag')]),
      list('A', 'C', 'Z', 'B', 'D', 'E'),
      [event('moved', 'B', 'list', 3, false)],
      [],
      [bDown('drag')],
    ],

    // A move the data leaves elsewhere, with nothing reported before it.
    [
      'a drag left where it was: not moved, without focus',
      state([bDown('drag')]),
      list('A', 'B', 'C', 'D', 'E', 'F'),
      [event('notMoved', 'B', 'list', 1, false)],
      [],
      [],
    ],
    [
      'a menu move left somewhere else: not moved at its place now, with focus',
      state([bDown('menu')]),
      list('A', 'C', 'B', 'D', 'E'),
      [event('notMoved', 'B', 'list', 2, true)],
      [],
      [],
    ],
    [
      'a move whose item is no longer in the data: no event',
      state([bDown('menu')]),
      list('A', 'C', 'D', 'E'),
      [],
      [],
      [],
    ],

    // Two moves, B's reported before A's.
    [
      'two moves, a change that shows only the earlier: moved for it, the later stays pending',
      state([bDown('menu'), A_END]),
      list('A', 'C', 'D', 'B', 'E'),
      [event('moved', 'B', 'list', 3, true)],
      [A_END],
      [bDown('menu')],
    ],
    [
      'the later move alone, a change that shows it: moved, and the earlier stays settled',
      state([A_END], [bDown('menu')]),
      list('C', 'D', 'B', 'E', 'A'),
      [event('moved', 'A', 'list', 4, false)],
      [],
      [bDown('menu'), A_END],
    ],
    [
      'two moves, a change that shows neither: not moved for the earlier only',
      state([bDown('menu'), A_END]),
      list('A', 'B', 'C', 'D', 'E', 'F'),
      [event('notMoved', 'B', 'list', 1, true)],
      [A_END],
      [],
    ],
    [
      'the later move alone, the next change that shows neither: not moved for it',
      state([A_END]),
      list('A', 'B', 'C', 'D', 'E', 'F', 'G'),
      [event('notMoved', 'A', 'list', 0, false)],
      [],
      [],
    ],
    [
      'two moves, a change that removes the earlier item: the later stays pending',
      state([bDown('menu'), A_END]),
      list('A', 'C', 'D', 'E'),
      [],
      [A_END],
      [],
    ],
    [
      'two moves, a change that shows only the later: not moved for the earlier, moved for the later',
      state([bDown('menu'), A_END]),
      list('B', 'C', 'D', 'E', 'A'),
      [event('notMoved', 'B', 'list', 0, true), event('moved', 'A', 'list', 4, false)],
      [],
      [A_END],
    ],

    // A settled move.
    [
      'a settled move put back: put back without focus',
      state([], [bDown('menu')]),
      START,
      [event('putBack', 'B', 'list', 1, false)],
      [],
      [],
    ],
    [
      'a settled move after an unrelated change: still settled',
      state([], [bDown('menu')]),
      list('A', 'C', 'D', 'B', 'E', 'F'),
      [],
      [],
      [bDown('menu')],
    ],
    [
      'a settled move whose item is somewhere else: no event, no longer settled',
      state([], [bDown('menu')]),
      list('B', 'A', 'C', 'D', 'E'),
      [],
      [],
      [],
    ],
    [
      'a settled move whose item is no longer in the data: no event, no longer settled',
      state([], [bDown('menu')]),
      list('A', 'C', 'D', 'E'),
      [],
      [],
      [],
    ],
    [
      'a settled move put back while a pending move is shown: moved, then put back',
      state([E_TOP], [bDown('menu')]),
      list('E', 'A', 'B', 'C', 'D'),
      [event('moved', 'E', 'list', 0, false), event('putBack', 'B', 'list', 2, false)],
      [],
      [E_TOP],
    ],
    [
      'a settled move back at its old index between other neighbours: no event, no longer settled',
      state([], [bDown('menu')]),
      list('A', 'B', 'E', 'C', 'D'),
      [],
      [],
      [],
    ],
    [
      'a settled move between its neighbours at another index: still settled',
      state([], [bDown('menu')]),
      list('A', 'D', 'B', 'E', 'C'),
      [],
      [],
      [bDown('menu')],
    ],
    [
      'a settled move back between its old neighbours at another index: put back there',
      state([], [bDown('menu')]),
      list('Z', 'A', 'B', 'C', 'D', 'E'),
      [event('putBack', 'B', 'list', 2, false)],
      [],
      [],
    ],
    [
      'a settled move at its index, and between its old neighbours too: still settled',
      state([], [bDown('menu')]),
      list('Z', 'Y', 'A', 'B', 'C', 'D', 'E'),
      [],
      [],
      [bDown('menu')],
    ],

    // On a board of two columns.
    [
      'a card shown in its column at its index: moved',
      state([bAcross('menu')]),
      board(['A', 'C'], ['D', 'B', 'E']),
      [event('moved', 'B', 'done', 1, true)],
      [],
      [bAcross('menu')],
    ],
    [
      'a card shown between its neighbours at another index: moved',
      state([bAcross('drag')]),
      board(['A', 'C'], ['Z', 'D', 'B', 'E']),
      [event('moved', 'B', 'done', 2, false)],
      [],
      [bAcross('drag')],
    ],
    [
      'a card at its index and between its neighbours in another column: not moved',
      state([bAcross('menu')]),
      board(['D', 'B', 'E'], ['A', 'C']),
      [event('notMoved', 'B', 'todo', 1, true)],
      [],
      [],
    ],
    [
      'a settled card put back in its column: put back',
      state([], [bAcross('menu')]),
      board(['A', 'B', 'C'], ['D', 'E']),
      [event('putBack', 'B', 'todo', 1, false)],
      [],
      [],
    ],
    [
      'a settled card between its old neighbours in another column: no event, no longer settled',
      state([], [bAcross('menu')]),
      board(['Z'], ['D', 'E', 'A', 'B', 'C']),
      [],
      [],
      [],
    ],
  ])('%s', (_name, start, columns, events, pending, settled) => {
    const result = run(start, (s) => dataChanged(s, columns));
    expect(result.events).toEqual(events);
    expect([...result.state.pending.values()]).toEqual(pending);
    expect([...result.state.settled.values()]).toEqual(settled);
  });
});

describe('a move into a column that keeps its order', () => {
  const sorted = (todo: string[], done: string[]): ColumnIds[] =>
    board(todo, done).map((c) => (c.id === 'done' ? { ...c, reorderable: false } : c));
  const joined = move('a', ['todo', 0], ['done', 0], null, 'x', 'drag', [null, 'b']);

  it('counts at any place in that column, and says the place it has', () => {
    const result = run(state([joined]), (s) => dataChanged(s, sorted(['b'], ['x', 'y', 'a'])));
    expect(result.events).toEqual([event('moved', 'a', 'done', 2, false)]);
  });

  it('does not count in a column that can be reordered, or while the card is in its old one', () => {
    const elsewhere = run(state([joined]), (s) => dataChanged(s, board(['b'], ['x', 'y', 'a'])));
    expect(elsewhere.events).toEqual([event('notMoved', 'a', 'done', 2, false)]);
    const back = run(state([joined]), (s) => dataChanged(s, sorted(['a', 'b'], ['x', 'z'])));
    expect(back.events).toEqual([event('notMoved', 'a', 'todo', 0, false)]);
  });

  it('is still a put-back when the card returns to where it was', () => {
    const result = run(state([], [joined]), (s) => dataChanged(s, sorted(['a', 'b'], ['x'])));
    expect(result.events).toEqual([event('putBack', 'a', 'todo', 0, false)]);
  });
});

describe('a sequence of answers', () => {
  it('answers two moves in the order they were reported', () => {
    const both = reported(reported(idle, bDown('menu')), A_END);
    const first = run(both, (s) => dataChanged(s, list('A', 'C', 'D', 'B', 'E')));
    expect(first.events).toEqual([event('moved', 'B', 'list', 3, true)]);
    const second = run(first.state, (s) => dataChanged(s, list('C', 'D', 'B', 'E', 'A')));
    expect(second.events).toEqual([event('moved', 'A', 'list', 4, false)]);
    expect(second.state.pending.size).toBe(0);
  });

  it('gives not moved for one move per change when changes show neither', () => {
    const both = reported(reported(idle, bDown('menu')), A_END);
    const first = run(both, (s) => dataChanged(s, list('A', 'B', 'C', 'D', 'E', 'F')));
    expect(first.events).toEqual([event('notMoved', 'B', 'list', 1, true)]);
    const second = run(first.state, (s) => dataChanged(s, list('A', 'B', 'C', 'D', 'E', 'F', 'G')));
    expect(second.events).toEqual([event('notMoved', 'A', 'list', 0, false)]);
    expect(second.state.pending.size).toBe(0);
  });

  it('gives no event when a change shows a move after it expired', () => {
    const shown = list('A', 'C', 'D', 'B', 'E');
    const expiry = run(reported(idle, bDown('menu')), (s) => expired(s, 'B', START));
    expect(expiry.events).toEqual([event('notMoved', 'B', 'list', 1, true)]);
    const change = run(expiry.state, (s) => dataChanged(s, shown));
    expect(change.events).toEqual([]);
    expect(change.state.pending.size).toBe(0);
    expect(change.state.settled.size).toBe(0);
    // Without the expiry, the same change reports the move.
    const unexpired = run(reported(idle, bDown('menu')), (s) => dataChanged(s, shown));
    expect(unexpired.events).toEqual([event('moved', 'B', 'list', 3, true)]);
  });

  it('gives no event when a move expires after it was settled', () => {
    const settled = run(reported(idle, bDown('menu')), (s) =>
      dataChanged(s, list('A', 'C', 'D', 'B', 'E')),
    );
    const expiry = run(settled.state, (s) => expired(s, 'B', list('A', 'C', 'D', 'B', 'E')));
    expect(expiry.events).toEqual([]);
    expect(expiry.state).toBe(settled.state);
  });

  it('does not call a settled move put back when later moves of other items bring it back to its old index', () => {
    const b = run(reported(idle, bDown('menu')), (s) =>
      dataChanged(s, list('A', 'C', 'D', 'B', 'E')),
    );
    expect(b.events).toEqual([event('moved', 'B', 'list', 3, true)]);
    const cLast = move('C', ['list', 1], ['list', 4], 'E', null, 'menu', ['A', 'D']);
    const c = run(reported(b.state, cLast), (s) => dataChanged(s, list('A', 'D', 'B', 'E', 'C')));
    expect(c.events).toEqual([event('moved', 'C', 'list', 4, true)]);
    const dLast = move('D', ['list', 1], ['list', 4], 'C', null, 'menu', ['A', 'B']);
    const d = run(reported(c.state, dLast), (s) => dataChanged(s, list('A', 'B', 'E', 'C', 'D')));
    // B is second again, where it came from, but nobody moved it.
    expect(d.events).toEqual([event('moved', 'D', 'list', 4, true)]);
    expect(d.state.settled.has('B')).toBe(false);
  });

  /** A move reported to the caller, or a change of the data. */
  type Step = { report: PendingMove } | { data: ColumnIds[] };

  it.each<[string, Step[], FeedbackEvent[][]]>([
    [
      'A moved down, then B, now above it, moved down: moved for each, A not put back',
      [
        { report: A_DOWN },
        { data: list('B', 'A', 'C', 'D', 'E') },
        { report: move('B', ['list', 0], ['list', 1], 'A', 'C', 'menu', [null, 'A']) },
        { data: START },
      ],
      [[event('moved', 'A', 'list', 1, true)], [event('moved', 'B', 'list', 1, true)]],
    ],
    [
      'on a board, D moved down in done, then E, now above it, moved down: moved for each, D not put back',
      [
        { report: move('D', ['done', 0], ['done', 1], 'E', null, 'menu', [null, 'E']) },
        { data: board(['A', 'B', 'C'], ['E', 'D']) },
        { report: move('E', ['done', 0], ['done', 1], 'D', null, 'menu', [null, 'D']) },
        { data: board(['A', 'B', 'C'], ['D', 'E']) },
      ],
      [[event('moved', 'D', 'done', 1, true)], [event('moved', 'E', 'done', 1, true)]],
    ],
    [
      'A moved down, then shown back with no move beside it: put back',
      [{ report: A_DOWN }, { data: list('B', 'A', 'C', 'D', 'E') }, { data: START }],
      [[event('moved', 'A', 'list', 1, true)], [event('putBack', 'A', 'list', 0, false)]],
    ],
    [
      'A moved down, then E moved away from it, then A shown back: moved, moved, put back',
      [
        { report: A_DOWN },
        { data: list('B', 'A', 'C', 'D', 'E') },
        { report: move('E', ['list', 4], ['list', 3], 'C', 'D', 'drag', ['D', null]) },
        { data: list('B', 'A', 'C', 'E', 'D') },
        { data: list('A', 'B', 'C', 'E', 'D') },
      ],
      [
        [event('moved', 'A', 'list', 1, true)],
        [event('moved', 'E', 'list', 3, false)],
        [event('putBack', 'A', 'list', 0, false)],
      ],
    ],
  ])('%s', (_name, steps, events) => {
    let current: FeedbackState = idle;
    const seen: FeedbackEvent[][] = [];
    for (const step of steps) {
      if ('report' in step) {
        const before = snapshot(current);
        const next = reported(current, step.report);
        expect(snapshot(current)).toEqual(before);
        current = next;
      } else {
        const result = run(current, (s) => dataChanged(s, step.data));
        seen.push(result.events);
        current = result.state;
      }
    }
    expect(seen).toEqual(events);
  });

  it('leaves idle empty after every call', () => {
    reported(idle, bDown('menu'));
    refused(idle, 'B', START);
    expired(idle, 'B', START);
    dataChanged(idle, START);
    expect(idle.pending.size).toBe(0);
    expect(idle.settled.size).toBe(0);
  });
});
