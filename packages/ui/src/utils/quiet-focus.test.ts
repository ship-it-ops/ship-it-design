import { afterEach, describe, expect, it, vi } from 'vitest';

import { focusQuietly, isQuietFocus } from './quiet-focus';

function addInput() {
  const input = document.createElement('input');
  document.body.appendChild(input);
  return input;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusQuietly', () => {
  it('marks the element during its focus event and not after it', () => {
    const input = addInput();
    const during: boolean[] = [];
    input.addEventListener('focus', () => during.push(isQuietFocus(input)));
    focusQuietly(input);
    expect(input).toHaveFocus();
    expect(during).toEqual([true]);
    expect(isQuietFocus(input)).toBe(false);
    expect(input).not.toHaveAttribute('data-quiet-focus');
  });

  it('leaves an ordinary focus unmarked', () => {
    const input = addInput();
    const during: boolean[] = [];
    input.addEventListener('focus', () => during.push(isQuietFocus(input)));
    input.focus();
    expect(during).toEqual([false]);
  });

  it('removes the mark when focus() throws', () => {
    const input = addInput();
    vi.spyOn(input, 'focus').mockImplementation(() => {
      throw new Error('no focus');
    });
    expect(() => focusQuietly(input)).toThrow('no focus');
    expect(input).not.toHaveAttribute('data-quiet-focus');
  });

  it('passes its options to focus()', () => {
    const input = addInput();
    const focus = vi.spyOn(input, 'focus');
    focusQuietly(input, { preventScroll: true });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('passes focusVisible to focus()', () => {
    const input = addInput();
    const focus = vi.spyOn(input, 'focus');
    focusQuietly(input, { preventScroll: true, focusVisible: false });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true, focusVisible: false });
  });
});
