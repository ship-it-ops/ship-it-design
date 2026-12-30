import { describe, expect, it } from 'vitest';

import { labelText, MENU_ITEM_BASE } from './menu-item';

describe('labelText', () => {
  it('gives a label that is one string as it is', () => {
    expect(labelText('Copy')).toBe('Copy');
  });

  it('gives a number as its digits', () => {
    expect(labelText(42)).toBe('42');
  });

  it('joins a label that arrives in parts, as `Copy {name}` does', () => {
    const name = 'ID';
    const count = 3;
    expect(labelText(['Copy ', name])).toBe('Copy ID');
    expect(labelText(['Copy ', count, ' rows'])).toBe('Copy 3 rows');
  });

  it('joins parts that are nested in arrays', () => {
    expect(labelText([['Move ', 'to'], ' top'])).toBe('Move to top');
  });

  it('leaves out the parts React does not render', () => {
    expect(labelText([false, 'Copy', null, undefined, true])).toBe('Copy');
  });

  it('gives undefined when any part is an element, so the whole text content is read', () => {
    expect(labelText(<b>Copy</b>)).toBeUndefined();
    expect(labelText(['Copy ', <b key="name">ID</b>])).toBeUndefined();
    expect(labelText(<>Copy</>)).toBeUndefined();
  });

  it('gives undefined when there is no label', () => {
    expect(labelText(undefined)).toBeUndefined();
    expect(labelText(null)).toBeUndefined();
    expect(labelText(false)).toBeUndefined();
    expect(labelText([])).toBeUndefined();
  });
});

describe('MENU_ITEM_BASE', () => {
  it('gives an item the minimum height of a tap target, with its text in the middle', () => {
    const classes = MENU_ITEM_BASE.split(' ');
    expect(classes).toContain('min-h-[var(--tap-min)]');
    expect(classes).toContain('items-center');
  });
});
