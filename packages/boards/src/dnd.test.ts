import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { heldScroll, useDroppedLayout, type DroppedLayout } from './dnd';
import type { PendingMove } from './feedback';
import { neighbours, reorder } from './move';

type Offset = { top: number; left: number };
type Size = { height: number; width: number };

const NOT_GROWN: Size = { height: 0, width: 0 };

describe('heldScroll', () => {
  it.each<[string, Offset, Offset, Size, Offset]>([
    // [what, scrolled to, room when the drag began, how much the component grew, held at]
    [
      'within its room: left alone',
      { top: 50, left: 100 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 50, left: 100 },
    ],
    [
      'at its room: left alone',
      { top: 300, left: 142 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 300, left: 142 },
    ],
    [
      'back at the start: left alone',
      { top: 0, left: 0 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 0, left: 0 },
    ],
    [
      'past its room down: held there',
      { top: 1200, left: 0 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 300, left: 0 },
    ],
    [
      'past its room sideways: held there',
      { top: 0, left: 1154 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 0, left: 142 },
    ],
    [
      'past its room in both: held in both',
      { top: 1200, left: 1154 },
      { top: 300, left: 142 },
      NOT_GROWN,
      { top: 300, left: 142 },
    ],
    [
      'right to left, within its room: left alone',
      { top: 0, left: -100 },
      { top: 0, left: 142 },
      NOT_GROWN,
      { top: 0, left: -100 },
    ],
    [
      'right to left, past its room: held there, below 0',
      { top: 0, left: -1154 },
      { top: 0, left: 142 },
      NOT_GROWN,
      { top: 0, left: -142 },
    ],
    [
      'with no room, scrolled down: held at 0',
      { top: 279, left: 0 },
      { top: 0, left: 0 },
      NOT_GROWN,
      { top: 0, left: 0 },
    ],
    [
      'with no room, scrolled sideways either way: held at 0',
      { top: 0, left: -30 },
      { top: 0, left: 0 },
      NOT_GROWN,
      { top: 0, left: 0 },
    ],
    [
      'grown 80px taller, within the room it gained: left alone',
      { top: 350, left: 0 },
      { top: 300, left: 0 },
      { height: 80, width: 0 },
      { top: 350, left: 0 },
    ],
    [
      'grown 80px taller, past that: held 80px further',
      { top: 900, left: 0 },
      { top: 300, left: 0 },
      { height: 80, width: 0 },
      { top: 380, left: 0 },
    ],
    [
      'grown 60px wider, past that either way: held 60px further',
      { top: 0, left: -900 },
      { top: 0, left: 142 },
      { height: 0, width: 60 },
      { top: 0, left: -202 },
    ],
    [
      'grown from no room: held at what it grew',
      { top: 500, left: 500 },
      { top: 0, left: 0 },
      { height: 44, width: 10 },
      { top: 44, left: 10 },
    ],
    [
      'shrunk: held at its room, not less',
      { top: 300, left: 142 },
      { top: 300, left: 142 },
      { height: -50, width: -50 },
      { top: 300, left: 142 },
    ],
  ])('%s', (_name, at, room, grown, held) => {
    expect(heldScroll(at, room, grown)).toEqual(held);
  });
});

describe('useDroppedLayout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** The hook as a list uses it: the data is one column of ids, and a layout is an order. */
  function renderList(ids: string[]) {
    return renderHook(
      (data: string[]) =>
        useDroppedLayout<string[]>({
          columns: [{ id: 'list', ids: data, acceptsDrop: false }],
          sentence: (event) => `${event.id} ${event.kind}`,
          focusHandle: () => undefined,
          isOwnHandle: () => false,
          hadFocus: () => false,
        }),
      { initialProps: ids },
    );
  }

  /**
   * Settles a move of `id` to index `to` of `shown`, the order on screen, as the list does for a
   * move its caller did not refuse.
   */
  function settle(
    hook: { current: DroppedLayout<string[]> },
    shown: string[],
    id: string,
    to: number,
    source: PendingMove['source'],
  ) {
    const result = reorder(shown, id, to);
    if (!result) throw new Error(`No move of ${id} to index ${to}`);
    const { move, ids } = result;
    const around = neighbours(shown, move.from);
    const pending: PendingMove = {
      id,
      from: { column: 'list', index: move.from },
      to: { column: 'list', index: move.to },
      afterId: move.afterId,
      beforeId: move.beforeId,
      fromAfterId: around.afterId,
      fromBeforeId: around.beforeId,
      source,
    };
    act(() => hook.current.settle(pending, undefined, shown, ids));
  }

  /** Moves fake time on by `ms` and lets React apply what the timers set. */
  function advance(ms: number) {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }

  it('keeps a waiting drop shown when a menu move of an item whose own drop the data answered earlier goes unanswered', () => {
    const { result, rerender } = renderList(['A', 'B', 'C', 'D']);
    // B is dropped below C, and the data shows it there.
    settle(result, ['A', 'B', 'C', 'D'], 'B', 2, 'drag');
    expect(result.current.dropped).toEqual(['A', 'C', 'B', 'D']);
    rerender(['A', 'C', 'B', 'D']);
    expect(result.current.message).toBe('B moved');
    expect(result.current.dropped).toBeNull();

    // Much later B is moved to the top from the menu, and D is dropped there while B's move waits.
    advance(60_000);
    settle(result, ['A', 'C', 'B', 'D'], 'B', 0, 'menu');
    advance(5_000);
    settle(result, ['A', 'C', 'B', 'D'], 'D', 0, 'drag');
    expect(result.current.dropped).toEqual(['D', 'A', 'C', 'B']);

    // B's ten seconds run out. Its menu move changed nothing on screen, so D's drop stays shown.
    advance(5_000);
    expect(result.current.message).toBe('B notMoved');
    expect(result.current.dropped).toEqual(['D', 'A', 'C', 'B']);
  });

  it("keeps a waiting drop shown when a menu move made while the item's own drop still waited goes unanswered", () => {
    const { result } = renderList(['A', 'B', 'C', 'D']);
    // B is dropped below C and, before the data answers, moved to the top from the menu: its drop
    // no longer waits, so the data shows.
    settle(result, ['A', 'B', 'C', 'D'], 'B', 2, 'drag');
    settle(result, ['A', 'C', 'B', 'D'], 'B', 0, 'menu');
    expect(result.current.dropped).toBeNull();
    advance(5_000);
    settle(result, ['A', 'B', 'C', 'D'], 'D', 0, 'drag');
    expect(result.current.dropped).toEqual(['D', 'A', 'B', 'C']);

    advance(5_000);
    expect(result.current.message).toBe('B notMoved');
    expect(result.current.dropped).toEqual(['D', 'A', 'B', 'C']);
  });
});
