// Drives a drag through the real `DndContext` in jsdom. jsdom gives every element an empty
// rectangle, so a test stubs the geometry with `stubRects` and then moves a pointer with real
// pointer events. This is the one place the tests use `fireEvent` rather than `userEvent`:
// dnd-kit reads the pointer's coordinates, which `userEvent` does not let a test set freely.
import { act, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';

/** A rectangle in viewport coordinates. */
export interface StubRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** A pointer position in viewport coordinates. */
export interface Point {
  x: number;
  y: number;
}

/** What a stubbed `getBoundingClientRect` returns: a full `DOMRect`-shaped object. */
function toDomRect({ top, left, width, height }: StubRect): DOMRect {
  const rect = {
    x: left,
    y: top,
    top,
    left,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
  return { ...rect, toJSON: () => rect };
}

const ZERO: StubRect = { top: 0, left: 0, width: 0, height: 0 };

/**
 * Makes `getBoundingClientRect` return `rectOf(element)` for every element, or a zero rectangle
 * where it returns `null`. Returns the spy, so the test can restore it.
 */
export function stubRects(rectOf: (element: Element) => StubRect | null) {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ) {
    return toDomRect(rectOf(this) ?? ZERO);
  });
}

/** The fields dnd-kit's pointer sensor needs: it ignores a pointer that is not the primary one. */
function pointerAt({ x, y }: Point) {
  return { isPrimary: true, button: 0, pointerId: 1, clientX: x, clientY: y };
}

/** Presses the pointer on `handle` at `from` and moves it 8px down, which starts the drag. */
export function startDrag(handle: HTMLElement, from: Point) {
  fireEvent.pointerDown(handle, pointerAt(from));
  fireEvent.pointerMove(document, pointerAt({ x: from.x, y: from.y + 8 }));
}

/** Moves the pointer of a drag under way to `to`, without letting go. */
export function moveTo(to: Point) {
  fireEvent.pointerMove(document, pointerAt(to));
}

/** Moves the pointer of a drag under way to `to` and lets go there. */
export function drop(to: Point) {
  moveTo(to);
  fireEvent.pointerUp(document, pointerAt(to));
}

/** Presses the pointer on `handle` at `at` and lets go without moving: no drag starts. */
export function pressAndRelease(handle: HTMLElement, at: Point) {
  fireEvent.pointerDown(handle, pointerAt(at));
  fireEvent.pointerUp(document, pointerAt(at));
}

/** A whole drag: press on `handle` at `from`, move, and let go at `to`. */
export function dragTo(handle: HTMLElement, from: Point, to: Point) {
  startDrag(handle, from);
  drop(to);
}

/** How far apart the board's columns are, and how wide each one's list is. */
const BOARD_COLUMN = 300;
const BOARD_LIST_WIDTH = 280;
/** How far apart the cards of a list are, and how tall each one is. */
const BOARD_CARD = 50;
const BOARD_CARD_HEIGHT = 44;

/** The index of `list` among the lists of the board it is in. */
function listIndex(list: Element): number {
  const board = list.closest('[data-board]');
  return board ? Array.from(board.querySelectorAll('[data-board-list]')).indexOf(list) : 0;
}

/**
 * A `rectOf` for `stubRects` that lays a board out in a row: list N at `left: N × 300`, 280px
 * wide and 600px tall, card i of a list 50px below the one before it (the first at 50px) and 44px
 * tall, and the board around them 650px tall. Each position is read from the page at the time of
 * the call, so a card moved to another list during a drag is measured where it is now.
 */
export function boardRect(element: Element): StubRect | null {
  if (element.hasAttribute('data-board')) {
    const lists = element.querySelectorAll('[data-board-list]').length;
    return { left: 0, top: 0, width: lists * BOARD_COLUMN, height: 650 };
  }
  if (element.hasAttribute('data-board-list')) {
    return {
      left: listIndex(element) * BOARD_COLUMN,
      top: 0,
      width: BOARD_LIST_WIDTH,
      height: 600,
    };
  }
  if (element.hasAttribute('data-board-card')) {
    const list = element.closest('[data-board-list]');
    if (!list) return null;
    const cards = Array.from(list.children).filter((child) =>
      child.hasAttribute('data-board-card'),
    );
    return {
      left: listIndex(list) * BOARD_COLUMN,
      top: (cards.indexOf(element) + 1) * BOARD_CARD,
      width: BOARD_LIST_WIDTH,
      height: BOARD_CARD_HEIGHT,
    };
  }
  return null;
}

/**
 * The centre of card `index` of column `column`, as `boardRect` lays the board out. In an empty
 * column, `boardPoint(n, 1)` lies inside its list.
 */
export function boardPoint(column: number, index: number): Point {
  return {
    x: column * BOARD_COLUMN + BOARD_LIST_WIDTH / 2,
    y: (index + 1) * BOARD_CARD + BOARD_CARD_HEIGHT / 2,
  };
}

/** How far a scroll container is scrolled. `left` is negative in a right-to-left page. */
export interface ScrollOffset {
  top: number;
  left: number;
}

/**
 * The sizes that say how far an element can scroll: what it holds (`scrollHeight`,
 * `scrollWidth`) and its own box (`clientHeight`, `clientWidth`). jsdom keeps them all at 0.
 */
export interface ScrollSize {
  scrollHeight: number;
  clientHeight: number;
  scrollWidth: number;
  clientWidth: number;
}

/**
 * Lets a test scroll `element`, a container with `overflow: auto`. jsdom keeps every scroll
 * offset and size at 0: this gives the element its own offset, read and set through `scrollTop`
 * and `scrollLeft` (as dnd-kit and the components read and set them), and the sizes in `size`,
 * any not given 0. `scrollTo` changes the offset and fires the `scroll` event dnd-kit and the
 * components listen for. A `rectOf` for `stubRects` reads `offset` to move what is inside by
 * the scroll.
 */
export function stubScroll(
  element: HTMLElement,
  size: Partial<ScrollSize> = {},
): {
  offset: Readonly<ScrollOffset>;
  scrollTo: (to: Partial<ScrollOffset>) => void;
} {
  const offset: ScrollOffset = { top: 0, left: 0 };
  const sizes: ScrollSize = {
    scrollHeight: 0,
    clientHeight: 0,
    scrollWidth: 0,
    clientWidth: 0,
    ...size,
  };
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => offset.top,
    set: (top: number) => {
      offset.top = top;
    },
  });
  Object.defineProperty(element, 'scrollLeft', {
    configurable: true,
    get: () => offset.left,
    set: (left: number) => {
      offset.left = left;
    },
  });
  for (const name of Object.keys(sizes) as (keyof ScrollSize)[]) {
    Object.defineProperty(element, name, { configurable: true, get: () => sizes[name] });
  }
  return {
    offset,
    scrollTo(to) {
      offset.top = to.top ?? offset.top;
      offset.left = to.left ?? offset.left;
      fireEvent.scroll(element);
    },
  };
}

/**
 * Gives `element` the box a browser lays out, which jsdom keeps at 0: `offsetHeight` and
 * `offsetWidth` read `box`, which the test can change to make the element grow.
 */
export function stubOffsetSize(element: HTMLElement, box: { height: number; width: number }) {
  Object.defineProperty(element, 'offsetHeight', { configurable: true, get: () => box.height });
  Object.defineProperty(element, 'offsetWidth', { configurable: true, get: () => box.width });
}

/** `rect` moved by a scroll of its container, or `null` when there is none. */
export function scrolled(rect: StubRect | null, offset: Readonly<ScrollOffset>): StubRect | null {
  return rect && { ...rect, top: rect.top - offset.top, left: rect.left - offset.left };
}

/** Presses Escape as dnd-kit hears it: it reads `code`. */
export function pressEscape() {
  fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
}

/**
 * After a drag, dnd-kit keeps a listener on `document` that swallows clicks for 50ms. jsdom's
 * document is shared by every test in a file, so wait it out (or advance fake timers past it)
 * after each test.
 */
export async function settleDrag() {
  if (vi.isFakeTimers()) {
    act(() => {
      vi.advanceTimersByTime(60);
    });
    return;
  }
  await act(() => new Promise<void>((resolve) => setTimeout(resolve, 60)));
}
