import { forwardRef, type CSSProperties, type SVGAttributes } from 'react';

import type { IconData } from './types';

export interface GlyphProps extends Omit<SVGAttributes<SVGSVGElement>, 'children'> {
  /** The icon to draw: an export of `@ship-it-ui/icons/glyphs` or `@ship-it-ui/icons/logos`. */
  icon: IconData;
  /**
   * Pixel size for both `width` and `height`. Accepts a number (rendered as px)
   * or any CSS length string. Defaults to `1em` so the icon follows the
   * surrounding text size when unset.
   */
  size?: number | string;
  /**
   * Accessible label. If provided, the icon becomes a labelled image to
   * assistive tech (`role="img"`, `aria-label={label}`, plus an embedded
   * `<title>`). If omitted, the icon is `aria-hidden` — use that for
   * decorative usage next to text that already conveys the meaning.
   */
  label?: string;
}

/**
 * Renders one imported icon as inline SVG, with `fill="currentColor"` so it
 * follows surrounding text color. Only the icons an app imports end up in its
 * bundle; `<IconGlyph>`, which takes a name, brings them all.
 *
 * Usage:
 *   import { Glyph } from '@ship-it-ui/icons/glyph';
 *   import { caretDown } from '@ship-it-ui/icons/glyphs';
 *
 *   <Glyph icon={caretDown} size={14} />
 */
export const Glyph = /* @__PURE__ */ forwardRef<SVGSVGElement, GlyphProps>(function Glyph(
  { icon, size = '1em', label, style, ...rest },
  ref,
) {
  const dimension = typeof size === 'number' ? `${size}px` : size;
  // No inline `color`: it would beat a colour class on the icon. `color` is
  // inherited anyway, so `fill="currentColor"` follows the surrounding text
  // unless a class or the caller's `style` sets one.
  const composedStyle: CSSProperties = {
    display: 'inline-block',
    verticalAlign: 'middle',
    flexShrink: 0,
    ...style,
  };
  const ariaProps = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const);
  return (
    <svg
      ref={ref}
      width={dimension}
      height={dimension}
      viewBox={icon.viewBox}
      fill="currentColor"
      style={composedStyle}
      {...ariaProps}
      {...rest}
    >
      {label ? <title>{label}</title> : null}
      <g dangerouslySetInnerHTML={{ __html: icon.body }} />
    </svg>
  );
});
