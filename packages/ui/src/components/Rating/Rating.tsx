'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { star as starGlyph } from '@ship-it-ui/icons/glyphs';
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
} from 'react';

import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { warnIfInvalidColor } from '../../utils/color-override';
import { directionOf } from '../../utils/direction';

/**
 * Rating — star rating display and input.
 *
 * `readOnly` (default for displays of averaged values like 4.7) supports
 * `precision='half'` for fractional fills via a clipped overlay. Interactive
 * ratings step in whole units only — half-step input is uncommon UX and the
 * keyboard model (radiogroup) doesn't map cleanly to it.
 */

export interface RatingProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'color' | 'onChange' | 'defaultValue' | 'role'
> {
  /** Current rating (controlled). Range `0` … `max`. */
  value?: number;
  /** Default rating (uncontrolled). */
  defaultValue?: number;
  /** Fires with the new whole-number rating on click / keyboard select. */
  onValueChange?: (value: number) => void;
  /** Maximum number of stars. Default `5`. */
  max?: number;
  /**
   * Fractional precision for **read-only** display. Interactive ratings always
   * step in whole units. Default `'full'`.
   */
  precision?: 'full' | 'half';
  /** Visual size. Default `'md'`. */
  size?: 'sm' | 'md' | 'lg';
  /** When true, renders a non-interactive display (`role='img'`). */
  readOnly?: boolean;
  /** Accessible label. For read-only this overrides the auto-generated "X out of Y stars" label. */
  'aria-label'?: string;
  /** Override the filled-star color. Accepts any CSS color. */
  color?: string;
}

const sizeMap = {
  sm: 12,
  md: 16,
  lg: 20,
} as const;

export const Rating = forwardRef<HTMLDivElement, RatingProps>(function Rating(
  {
    value,
    defaultValue,
    onValueChange,
    max = 5,
    precision = 'full',
    size = 'md',
    readOnly = false,
    className,
    'aria-label': ariaLabel,
    color,
    ...props
  },
  ref,
) {
  const useColor = color && warnIfInvalidColor(color, 'Rating');

  const [current, setCurrent] = useControllableState<number>({
    value,
    defaultValue: defaultValue ?? 0,
    onChange: onValueChange,
  });
  const reactId = useId();

  const px = sizeMap[size];
  const currentInt = Math.round(current ?? 0);

  // Per-star button refs + a flag set by keyboard nav to move DOM focus to
  // the newly-selected star after re-render. The WAI-ARIA radiogroup pattern
  // requires arrow keys to change *both* `aria-checked` and `document.activeElement`;
  // React updating `tabIndex={0}` on a different button does not move focus on its own.
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const shouldFocusRef = useRef(false);

  useEffect(() => {
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    buttonsRef.current[currentInt - 1]?.focus();
  }, [currentInt]);

  const handleSelect = (n: number, viaKeyboard = false) => {
    if (readOnly) return;
    if (viaKeyboard) shouldFocusRef.current = true;
    setCurrent(n);
  };

  const handleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    // Right-to-left draws the stars from the right, so the next one is on the
    // left there. Up and Down do not depend on the direction.
    const isRtl = directionOf(e.currentTarget) === 'rtl';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const previousKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (e.key === nextKey || e.key === 'ArrowUp') {
      e.preventDefault();
      handleSelect(Math.min(max, Math.max(1, currentInt) + 1), true);
    } else if (e.key === previousKey || e.key === 'ArrowDown') {
      e.preventDefault();
      handleSelect(Math.max(1, currentInt - 1), true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      handleSelect(1, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      handleSelect(max, true);
    }
  };

  const clampedDisplay =
    precision === 'half' ? Math.round((current ?? 0) * 2) / 2 : Math.round(current ?? 0);

  if (readOnly) {
    const label = ariaLabel ?? `${clampedDisplay} out of ${max} stars`;
    const fillPct = Math.max(0, Math.min(1, clampedDisplay / max)) * 100;

    return (
      <div
        ref={ref}
        role="img"
        aria-label={label}
        className={cn('relative inline-flex items-center gap-0.5', className)}
        {...props}
      >
        {/* Empty backdrop */}
        {Array.from({ length: max }).map((_, i) => (
          <Glyph key={i} icon={starGlyph} size={px} className="text-rating-dim" aria-hidden />
        ))}
        {/* Filled overlay, clipped to fillPct */}
        <div
          data-filled-stars
          className="pointer-events-none absolute inset-0 inline-flex items-center gap-0.5 overflow-hidden"
          style={{ width: `${fillPct}%`, ...(useColor ? { color } : {}) }}
          aria-hidden
        >
          {Array.from({ length: max }).map((_, i) => (
            <Glyph
              key={i}
              icon={starGlyph}
              size={px}
              className={cn('shrink-0', !useColor && 'text-rating')}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={ariaLabel ?? 'Rating'}
      tabIndex={-1}
      className={cn('inline-flex items-center gap-0.5', className)}
      style={useColor ? { color } : undefined}
      onKeyDown={handleKey}
      {...props}
    >
      {Array.from({ length: max }).map((_, i) => {
        const star = i + 1;
        const selected = star === currentInt;
        const filled = star <= currentInt;
        return (
          <button
            key={i}
            id={`${reactId}-${i}`}
            ref={(el) => {
              buttonsRef.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${star} star${star === 1 ? '' : 's'}`}
            tabIndex={selected || (i === 0 && currentInt === 0) ? 0 : -1}
            onClick={() => handleSelect(star)}
            className={cn(
              'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm',
              'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
              'transition-colors duration-(--duration-micro)',
              useColor ? (filled ? '' : 'opacity-30') : filled ? 'text-rating' : 'text-rating-dim',
              !useColor && 'hover:text-rating',
            )}
          >
            <Glyph icon={starGlyph} size={px} />
          </button>
        );
      })}
    </div>
  );
});

Rating.displayName = 'Rating';
