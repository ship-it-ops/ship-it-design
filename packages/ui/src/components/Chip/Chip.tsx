'use client';

import { Children, forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { tintStyle, warnIfInvalidColor } from '../../utils/color-override';

export interface ChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  /** Pill-style leading icon (typically a glyph or `@`/`#`). */
  icon?: ReactNode;
  /**
   * Optional remove handler. When provided, renders an inset close button.
   * Mirrors the `Tag` API — pass `onRemove` and the X is rendered automatically.
   */
  onRemove?: () => void;
  /**
   * The accessible name of the remove button, the whole of it. When it is not
   * given, the name is "Remove" followed by the chip's content if that content
   * is text, or text with values in it (`Remove Status: Active`), and "Remove"
   * otherwise, since a name cannot be read out of an element. Give it for a chip
   * whose content is not plain text, or to put the words in another order or
   * language. It must not be empty.
   */
  removeLabel?: string;
  /**
   * Sets the density of the chip by rendering `data-density` on it. When
   * omitted, the chip follows the nearest `data-density` scope. `'comfortable'`
   * is 26px tall and `'touch'` is 32px.
   */
  density?: 'comfortable' | 'touch';
  /** Arbitrary CSS color. When set, the default neutral tint is replaced with this color. */
  color?: string;
  children: ReactNode;
}

export const Chip = forwardRef<HTMLSpanElement, ChipProps>(function Chip(
  { icon, onRemove, removeLabel, density, color, className, children, style, ...props },
  ref,
) {
  const useColor = color && warnIfInvalidColor(color, 'Chip');
  const parts = Children.toArray(children);
  const text = parts.every((part) => typeof part === 'string' || typeof part === 'number')
    ? parts.join('')
    : '';
  const structural = cn(
    'inline-flex items-center gap-[6px] font-sans rounded-full border',
    'h-[var(--chip-h)] py-[var(--chip-py)] pr-[var(--chip-pr)] pl-[var(--chip-pl)] text-[length:var(--chip-text)]',
  );
  const defaultPaint = 'bg-panel-2 text-text border-border';

  return (
    <span
      ref={ref}
      className={cn(structural, !useColor && defaultPaint, className)}
      style={{
        ...(useColor ? { ...tintStyle(color!), borderColor: 'transparent' } : {}),
        ...style,
      }}
      data-density={density}
      {...props}
    >
      {icon && (
        <span className={cn('text-text-dim inline-flex', 'text-[length:var(--chip-icon-text)]')}>
          {icon}
        </span>
      )}
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? (text ? `Remove ${text}` : 'Remove')}
          className={cn(
            'bg-panel text-text-dim hover:text-text grid place-items-center rounded-full leading-none',
            'focus-visible:ring-focus-ring focus-visible:ring-[3px] focus-visible:outline-hidden',
            'h-[var(--chip-remove-size)] w-[var(--chip-remove-size)] text-[length:var(--chip-remove-text)]',
          )}
        >
          ×
        </button>
      )}
    </span>
  );
});

Chip.displayName = 'Chip';
