import { describe, expect, it } from 'vitest';

import { heldScroll } from './dnd';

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
