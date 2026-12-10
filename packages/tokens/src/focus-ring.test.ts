import { describe, expect, it } from 'vitest';

import { colorSemanticDark, colorSemanticLight } from './color';
import { contrastRatio, parseColor, resolveToken } from './contrast';

/**
 * The focus ring is often a control's only focus indicator, so it has to reach
 * 3:1 against whatever it is drawn on (WCAG 1.4.11). The accent hue is a
 * consumer knob (`--accent-h`), so the ring is measured at every hue, not just
 * the default.
 */
const MIN_CONTRAST = 3;
const SURFACES = ['bg', 'panel', 'panel-2'] as const;

type Theme = Record<string, string>;

describe.each([
  ['dark', colorSemanticDark as Theme],
  ['light', colorSemanticLight as Theme],
])('focus ring, %s theme', (_name, theme) => {
  it.each(SURFACES)('reaches 3:1 on `%s` at every accent hue', (surface) => {
    const failures: string[] = [];
    for (let hue = 0; hue < 360; hue += 5) {
      const ratio = contrastRatio(
        parseColor(resolveToken(theme, theme.focusRing!, hue))!.rgb,
        parseColor(resolveToken(theme, theme[surface]!, hue))!.rgb,
      );
      if (ratio < MIN_CONTRAST) failures.push(`hue ${hue}: ${ratio.toFixed(2)}:1`);
    }
    expect(failures).toEqual([]);
  });
});
