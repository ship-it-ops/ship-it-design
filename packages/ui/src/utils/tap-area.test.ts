import { describe, expect, it } from 'vitest';

import { cn } from './cn';
import { TAP_AREA, TOGGLE_TAP_AREA } from './tap-area';

const CENTRED = [
  'after:absolute',
  'after:top-1/2',
  'after:left-1/2',
  'after:-translate-x-1/2',
  'after:-translate-y-1/2',
  "after:content-['']",
];

describe('tap area classes', () => {
  it('TAP_AREA centres an area no smaller than the control or --tap-area', () => {
    expect(TAP_AREA.split(' ')).toEqual([
      ...CENTRED,
      'after:h-[max(100%,var(--tap-area))]',
      'after:w-[max(100%,var(--tap-area))]',
    ]);
  });

  it('TOGGLE_TAP_AREA does the same with --toggle-tap-area', () => {
    expect(TOGGLE_TAP_AREA.split(' ')).toEqual([
      ...CENTRED,
      'after:h-[max(100%,var(--toggle-tap-area))]',
      'after:w-[max(100%,var(--toggle-tap-area))]',
    ]);
  });

  it('leave the position of the control to the control', () => {
    expect(cn('absolute', TAP_AREA)).toBe(`absolute ${TAP_AREA}`);
    expect(cn('relative', TOGGLE_TAP_AREA)).toBe(`relative ${TOGGLE_TAP_AREA}`);
  });
});
