import { describe, expect, it } from 'vitest';

import { foldableScrollerClasses, isFoldable, tabsTriggerStyles } from './tab-styles';

/** The separate classes in a class string, so a check matches a whole class and not part of one. */
const classesOf = (value: string) => value.split(/\s+/).filter(Boolean);

describe('tab-styles', () => {
  it('marks the active underline tab with an accent border', () => {
    expect(classesOf(tabsTriggerStyles({ variant: 'underline' }))).toContain(
      'data-[state=active]:border-accent',
    );
  });

  it('lets the folded strip scroll sideways with room for the focus ring', () => {
    const classes = classesOf(foldableScrollerClasses);
    expect(classes).toContain('overflow-x-auto');
    expect(classes).toContain('p-[3px]');
  });

  it('treats only a layout with a breakpoint as foldable', () => {
    expect(isFoldable('vertical-md')).toBe(true);
    expect(isFoldable('vertical')).toBe(false);
    expect(isFoldable(undefined)).toBe(false);
  });
});
