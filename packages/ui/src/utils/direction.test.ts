import { afterEach, describe, expect, it } from 'vitest';

import { directionOf } from './direction';

/** Puts `markup` in the document and returns its element marked `data-target`. */
function target(markup: string): Element {
  document.body.innerHTML = markup;
  const element = document.body.querySelector('[data-target]');
  if (!element) throw new Error('the markup has no data-target element');
  return element;
}

afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('dir');
});

describe('directionOf', () => {
  it('gives rtl under an element with dir="rtl"', () => {
    expect(directionOf(target('<div dir="rtl"><p><span data-target></span></p></div>'))).toBe(
      'rtl',
    );
  });

  it('gives ltr under a dir="ltr" element nested in it', () => {
    expect(
      directionOf(target('<div dir="rtl"><div dir="ltr"><span data-target></span></div></div>')),
    ).toBe('ltr');
  });

  it('gives ltr where nothing sets a direction', () => {
    expect(directionOf(target('<div><span data-target></span></div>'))).toBe('ltr');
  });

  it('follows dir on html', () => {
    document.documentElement.setAttribute('dir', 'rtl');
    expect(directionOf(target('<div><span data-target></span></div>'))).toBe('rtl');
  });
});
