import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { DirectionProvider, type Direction } from '../../components/DirectionProvider';
import { directionOf } from '../../utils/direction';

import { useRevealInStrip } from './useRevealInStrip';

/** A strip whose list is the scroller, with its second link the current one. */
function Strip() {
  const { ref } = useRevealInStrip('[aria-current]');
  return (
    <ul ref={ref} aria-label="Sections">
      <li>
        <a href="#general">General</a>
      </li>
      <li>
        <a href="#billing" aria-current="page">
          Billing
        </a>
      </li>
    </ul>
  );
}

/** The strip inside a region that reads in `dir`: the element that turns it, and the provider. */
function region(dir: Direction) {
  return (
    <div dir={dir}>
      <DirectionProvider dir={dir}>
        <Strip />
      </DirectionProvider>
    </div>
  );
}

const strip = () => screen.getByRole('list', { name: 'Sections' });

const restores: (() => void)[] = [];

afterEach(() => {
  for (const restore of restores.splice(0).reverse()) restore();
});

/** Replaces a property of every element until the test ends. */
function stub<Value>(
  name: string,
  get: (this: HTMLElement) => Value,
  set?: (this: HTMLElement, value: Value) => void,
) {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
  Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get, set });
  restores.push(() => {
    if (original) Object.defineProperty(HTMLElement.prototype, name, original);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
  });
}

/**
 * jsdom lays nothing out, so what the hook reads is stubbed: every element is
 * a window 200 wide on 600 of content, and the current item is `width` wide at
 * the `left` of the direction its strip is drawn in, as a browser lays a strip
 * out again when its direction changes. `scrollLeft` keeps whatever is written
 * to it, as a right-to-left scroller keeps a negative number.
 */
function stubLayout({ left, width }: { left: Record<Direction, number>; width: number }) {
  const scrolled = new WeakMap<HTMLElement, number>();
  stub('scrollWidth', () => 600);
  stub('clientWidth', () => 200);
  stub('offsetLeft', function () {
    return this.hasAttribute('aria-current') ? left[directionOf(this)] : 0;
  });
  stub('offsetWidth', function () {
    return this.hasAttribute('aria-current') ? width : 0;
  });
  stub(
    'scrollLeft',
    function () {
      return scrolled.get(this) ?? 0;
    },
    function (value) {
      scrolled.set(this, value);
    },
  );
}

describe('useRevealInStrip', () => {
  it('centres a current item past the end of a left-to-right strip', () => {
    stubLayout({ left: { ltr: 400, rtl: -300 }, width: 100 });
    render(<Strip />);
    expect(strip().scrollLeft).toBe(350);
  });

  it('centres a current item past the end of a right-to-left strip, at a negative scrollLeft', () => {
    stubLayout({ left: { ltr: 400, rtl: -300 }, width: 100 });
    render(
      <div dir="rtl">
        <Strip />
      </div>,
    );
    expect(strip().scrollLeft).toBe(-350);
  });

  it('stops at the end of a right-to-left strip', () => {
    stubLayout({ left: { ltr: 560, rtl: -400 }, width: 40 });
    render(
      <div dir="rtl">
        <Strip />
      </div>,
    );
    expect(strip().scrollLeft).toBe(-400);
  });

  it('positions the strip again when the direction changes, and not when it stays', () => {
    stubLayout({ left: { ltr: 400, rtl: -300 }, width: 100 });
    const { rerender } = render(region('ltr'));
    expect(strip().scrollLeft).toBe(350);
    // Back at its start, where a browser also puts a strip whose direction flips.
    strip().scrollLeft = 0;
    rerender(region('ltr'));
    expect(strip().scrollLeft).toBe(0);
    rerender(region('rtl'));
    expect(strip().scrollLeft).toBe(-350);
  });
});
