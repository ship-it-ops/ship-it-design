import { describe, expect, it } from 'vitest';

import {
  columnsFor,
  menuMoves,
  moveCard,
  neighbours,
  placeOf,
  placesIn,
  reorder,
  signature,
  type ColumnIds,
  type Place,
} from './move';
import type { BoardMove, SortableMove } from './types';

/** A column frozen all the way down, so a function that changes its input throws. */
function column(id: string, ids: string[], acceptsDrop = true): ColumnIds {
  return Object.freeze({ id, ids: Object.freeze([...ids]), acceptsDrop });
}

const LIST: readonly string[] = Object.freeze(['a', 'b', 'c', 'd', 'e']);

/** Three columns: one with cards, one empty, and one closed to cards from elsewhere. */
const BOARD: readonly ColumnIds[] = Object.freeze([
  column('todo', ['a', 'b', 'c']),
  column('doing', []),
  column('done', ['x', 'y'], false),
]);

/** The same ids, with the closed column open. */
const OPEN_BOARD: readonly ColumnIds[] = Object.freeze([
  column('todo', ['a', 'b', 'c']),
  column('doing', []),
  column('done', ['x', 'y']),
]);

/** The first column keeps the order of its cards. */
const FIXED_BOARD: readonly ColumnIds[] = Object.freeze([
  Object.freeze({ ...column('todo', ['a', 'b', 'c']), reorderable: false }),
  column('doing', ['d']),
]);

const LIST_OF_ONE: readonly ColumnIds[] = Object.freeze([column('list', ['solo'])]);

/** The ids of each column, by column id. */
function idsByColumn(columns: readonly ColumnIds[]): Record<string, readonly string[]> {
  return Object.fromEntries(columns.map((c) => [c.id, c.ids]));
}

describe('neighbours', () => {
  it.each<[string, readonly string[], number, ReturnType<typeof neighbours>]>([
    ['the first item', ['a', 'b', 'c'], 0, { afterId: null, beforeId: 'b' }],
    ['the last item', ['a', 'b', 'c'], 2, { afterId: 'b', beforeId: null }],
    ['a middle item', ['a', 'b', 'c'], 1, { afterId: 'a', beforeId: 'c' }],
    ['the item of a list of one', ['a'], 0, { afterId: null, beforeId: null }],
  ])('%s', (_name, ids, index, expected) => {
    expect(neighbours(ids, index)).toEqual(expected);
  });
});

describe('reorder', () => {
  it.each<[string, string, number, string[], SortableMove]>([
    [
      'down into the middle',
      'b',
      3,
      ['a', 'c', 'd', 'b', 'e'],
      { id: 'b', from: 1, to: 3, afterId: 'd', beforeId: 'e' },
    ],
    [
      'up into the middle',
      'd',
      1,
      ['a', 'd', 'b', 'c', 'e'],
      { id: 'd', from: 3, to: 1, afterId: 'a', beforeId: 'b' },
    ],
    [
      'to the top',
      'b',
      0,
      ['b', 'a', 'c', 'd', 'e'],
      { id: 'b', from: 1, to: 0, afterId: null, beforeId: 'a' },
    ],
    [
      'to the end',
      'b',
      4,
      ['a', 'c', 'd', 'e', 'b'],
      { id: 'b', from: 1, to: 4, afterId: 'e', beforeId: null },
    ],
    [
      'the last item to the top',
      'e',
      0,
      ['e', 'a', 'b', 'c', 'd'],
      { id: 'e', from: 4, to: 0, afterId: null, beforeId: 'a' },
    ],
    [
      'the first item to the end',
      'a',
      4,
      ['b', 'c', 'd', 'e', 'a'],
      { id: 'a', from: 0, to: 4, afterId: 'e', beforeId: null },
    ],
  ])('moves an item %s', (_name, id, to, ids, move) => {
    expect(reorder(LIST, id, to)).toEqual({ ids, move });
    expect(LIST).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it.each<[string, string, number]>([
    ['its own index', 'b', 1],
    ['an unknown id', 'z', 2],
    ['an index of 9', 'b', 9],
    ['the index one past the last', 'b', 5],
    ['a negative index', 'b', -1],
    ['an index that is not a whole number', 'b', 2.5],
  ])('gives null for %s', (_name, id, to) => {
    expect(reorder(LIST, id, to)).toBeNull();
  });
});

describe('placeOf', () => {
  it.each<[string, string, Place | null]>([
    ['the first card of the first column', 'a', { column: 'todo', index: 0 }],
    ['a card further down another column', 'y', { column: 'done', index: 1 }],
    ['an unknown card', 'z', null],
  ])('finds %s', (_name, id, place) => {
    expect(placeOf(BOARD, id)).toEqual(place);
  });
});

describe('moveCard', () => {
  it.each<[string, string, Place, Record<string, string[]>, BoardMove]>([
    [
      'to the top of another column',
      'x',
      { column: 'todo', index: 0 },
      { todo: ['x', 'a', 'b', 'c'], doing: [], done: ['y'] },
      { id: 'x', fromColumn: 'done', toColumn: 'todo', index: 0, afterId: null, beforeId: 'a' },
    ],
    [
      'between two cards of another column',
      'x',
      { column: 'todo', index: 2 },
      { todo: ['a', 'b', 'x', 'c'], doing: [], done: ['y'] },
      { id: 'x', fromColumn: 'done', toColumn: 'todo', index: 2, afterId: 'b', beforeId: 'c' },
    ],
    [
      'to the end of another column',
      'y',
      { column: 'todo', index: 3 },
      { todo: ['a', 'b', 'c', 'y'], doing: [], done: ['x'] },
      { id: 'y', fromColumn: 'done', toColumn: 'todo', index: 3, afterId: 'c', beforeId: null },
    ],
    [
      'into the empty column',
      'b',
      { column: 'doing', index: 0 },
      { todo: ['a', 'c'], doing: ['b'], done: ['x', 'y'] },
      { id: 'b', fromColumn: 'todo', toColumn: 'doing', index: 0, afterId: null, beforeId: null },
    ],
    [
      'down within its own column',
      'a',
      { column: 'todo', index: 2 },
      { todo: ['b', 'c', 'a'], doing: [], done: ['x', 'y'] },
      { id: 'a', fromColumn: 'todo', toColumn: 'todo', index: 2, afterId: 'c', beforeId: null },
    ],
    [
      'up within its own column',
      'c',
      { column: 'todo', index: 0 },
      { todo: ['c', 'a', 'b'], doing: [], done: ['x', 'y'] },
      { id: 'c', fromColumn: 'todo', toColumn: 'todo', index: 0, afterId: null, beforeId: 'a' },
    ],
    [
      'within the closed column',
      'x',
      { column: 'done', index: 1 },
      { todo: ['a', 'b', 'c'], doing: [], done: ['y', 'x'] },
      { id: 'x', fromColumn: 'done', toColumn: 'done', index: 1, afterId: 'y', beforeId: null },
    ],
  ])('moves a card %s', (_name, id, to, ids, move) => {
    const result = moveCard(BOARD, id, to);
    expect(result?.move).toEqual(move);
    expect(idsByColumn(result?.columns ?? [])).toEqual(ids);
    expect(result?.columns.map((c) => c.acceptsDrop)).toEqual([true, true, false]);
    expect(idsByColumn(BOARD)).toEqual({ todo: ['a', 'b', 'c'], doing: [], done: ['x', 'y'] });
  });

  it.each<[string, readonly ColumnIds[], string, Place]>([
    ['into the closed column from outside', BOARD, 'a', { column: 'done', index: 0 }],
    ['to the place it has', BOARD, 'b', { column: 'todo', index: 1 }],
    ['to an index past the end of another column', BOARD, 'a', { column: 'doing', index: 1 }],
    ['to an index past the end of its own column', BOARD, 'a', { column: 'todo', index: 3 }],
    ['to a negative index', BOARD, 'a', { column: 'doing', index: -1 }],
    ['to an index that is not a whole number', BOARD, 'a', { column: 'todo', index: 1.5 }],
    ['for an unknown card', BOARD, 'z', { column: 'todo', index: 0 }],
    ['to an unknown column', BOARD, 'a', { column: 'later', index: 0 }],
    ['within a column that keeps its order', FIXED_BOARD, 'a', { column: 'todo', index: 2 }],
  ])('gives null %s', (_name, columns, id, to) => {
    expect(moveCard(columns, id, to)).toBeNull();
  });

  it('moves a card into the same column once it is open', () => {
    expect(moveCard(OPEN_BOARD, 'a', { column: 'done', index: 0 })?.move).toEqual({
      id: 'a',
      fromColumn: 'todo',
      toColumn: 'done',
      index: 0,
      afterId: null,
      beforeId: 'x',
    });
  });

  it('moves a card out of a column that keeps its order, and into it at any place', () => {
    const out = moveCard(FIXED_BOARD, 'b', { column: 'doing', index: 1 });
    expect(idsByColumn(out?.columns ?? [])).toEqual({ todo: ['a', 'c'], doing: ['d', 'b'] });
    const into = moveCard(FIXED_BOARD, 'd', { column: 'todo', index: 1 });
    expect(idsByColumn(into?.columns ?? [])).toEqual({ todo: ['a', 'd', 'b', 'c'], doing: [] });
  });

  it('moves the item of a list of one nowhere', () => {
    expect(moveCard(LIST_OF_ONE, 'solo', { column: 'list', index: 0 })).toBeNull();
  });
});

describe('columnsFor', () => {
  /** What the columns say, by column id: whether each takes the card, and can be reordered. */
  function rules(columns: readonly ColumnIds[]) {
    return Object.fromEntries(
      columns.map((c) => [c.id, [c.acceptsDrop, c.reorderable !== false] as const]),
    );
  }

  it('gives the columns as they are when nothing is refused', () => {
    expect(columnsFor(BOARD, 'a')).toEqual(BOARD);
    expect(rules(columnsFor(BOARD, 'a', () => true))).toEqual(rules(BOARD));
  });

  it('closes another column that is refused, and leaves its order alone', () => {
    const columns = columnsFor(OPEN_BOARD, 'a', (id) => id !== 'done');
    expect(rules(columns)).toEqual({
      todo: [true, true],
      doing: [true, true],
      done: [false, true],
    });
    expect(idsByColumn(columns)).toEqual(idsByColumn(OPEN_BOARD));
  });

  it("keeps the order of the card's own column when that is refused, and leaves it open", () => {
    expect(rules(columnsFor(OPEN_BOARD, 'a', (id) => id !== 'todo'))).toEqual({
      todo: [true, false],
      doing: [true, true],
      done: [true, true],
    });
  });

  it('opens nothing: a closed column, or one that keeps its order, stays so', () => {
    expect(rules(columnsFor(BOARD, 'a', () => true)).done).toEqual([false, true]);
    expect(rules(columnsFor(FIXED_BOARD, 'a', () => true)).todo).toEqual([true, false]);
  });
});

describe('placesIn', () => {
  it.each<[string, string, string, number]>([
    ['its own column', 'a', 'todo', 3],
    ['another column', 'x', 'todo', 4],
    ['an empty column', 'a', 'doing', 1],
    ['an unknown column', 'a', 'later', 0],
  ])('counts the places a card can take in %s', (_name, id, columnId, places) => {
    expect(placesIn(BOARD, id, columnId)).toBe(places);
  });
});

describe('menuMoves', () => {
  it.each<[string, readonly ColumnIds[], string, ReturnType<typeof menuMoves>]>([
    [
      'the first item',
      BOARD,
      'a',
      { up: false, down: true, top: false, bottom: true, reorder: true, columns: ['doing'] },
    ],
    [
      'a middle item',
      BOARD,
      'b',
      { up: true, down: true, top: true, bottom: true, reorder: true, columns: ['doing'] },
    ],
    [
      'the last item',
      BOARD,
      'c',
      { up: true, down: false, top: true, bottom: false, reorder: true, columns: ['doing'] },
    ],
    [
      'the only item',
      LIST_OF_ONE,
      'solo',
      { up: false, down: false, top: false, bottom: false, reorder: true, columns: [] },
    ],
    [
      'a card of the closed column',
      BOARD,
      'y',
      {
        up: true,
        down: false,
        top: true,
        bottom: false,
        reorder: true,
        columns: ['todo', 'doing'],
      },
    ],
    [
      'a card once every column is open',
      OPEN_BOARD,
      'a',
      {
        up: false,
        down: true,
        top: false,
        bottom: true,
        reorder: true,
        columns: ['doing', 'done'],
      },
    ],
    [
      'a middle item of a column that keeps its order',
      FIXED_BOARD,
      'b',
      { up: false, down: false, top: false, bottom: false, reorder: false, columns: ['doing'] },
    ],
    [
      'an unknown item',
      BOARD,
      'z',
      { up: false, down: false, top: false, bottom: false, reorder: false, columns: [] },
    ],
  ])('offers the moves of %s', (_name, columns, id, moves) => {
    expect(menuMoves(columns, id)).toEqual(moves);
  });
});

describe('signature', () => {
  const copy = BOARD.map((c) => ({ ...c, ids: [...c.ids] }));
  const moved = moveCard(BOARD, 'b', { column: 'todo', index: 0 })?.columns ?? [];

  it.each<[string, readonly ColumnIds[], readonly ColumnIds[], boolean]>([
    ['an equal copy', BOARD, copy, true],
    ['the same ids with a column opened', BOARD, OPEN_BOARD, true],
    ['the columns after a move', BOARD, moved, false],
    [
      'one id in another column',
      [column('p', ['a']), column('q', [])],
      [column('p', []), column('q', ['a'])],
      false,
    ],
    ['the same ids in a column of another id', [column('p', ['a'])], [column('q', ['a'])], false],
    ['ids that join to the same text', [column('p', ['a,b'])], [column('p', ['a', 'b'])], false],
  ])('compares the columns with %s', (_name, a, b, equal) => {
    expect(signature(a) === signature(b)).toBe(equal);
  });
});
