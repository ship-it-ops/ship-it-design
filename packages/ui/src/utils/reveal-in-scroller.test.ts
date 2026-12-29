import { describe, expect, it } from 'vitest';

import { scrollTopToReveal } from './reveal-in-scroller';

// A 200px view scrolled to 100 shows the content from 100 to 300.
describe('scrollTopToReveal', () => {
  it('returns the top of an item that starts above the view', () => {
    expect(scrollTopToReveal(100, 200, 60, 40)).toBe(60);
    expect(scrollTopToReveal(100, 200, 90, 40)).toBe(90);
  });

  it('returns the unchanged position for an item inside the view, its edges included', () => {
    expect(scrollTopToReveal(100, 200, 180, 40)).toBe(100);
    expect(scrollTopToReveal(100, 200, 100, 40)).toBe(100);
    expect(scrollTopToReveal(100, 200, 260, 40)).toBe(100);
  });

  it("returns the item's bottom less the view's height for an item that ends below the view", () => {
    expect(scrollTopToReveal(100, 200, 280, 40)).toBe(120);
    expect(scrollTopToReveal(100, 200, 400, 40)).toBe(240);
  });
});
