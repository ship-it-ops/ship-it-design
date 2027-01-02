'use client';

import { Children, forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { tintStyle, warnIfInvalidColor } from '../../utils/color-override';

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  /** Optional close button. When provided, a `×` rendered after the content calls it. */
  onRemove?: () => void;
  /**
   * The accessible name of the remove button, the whole of it. When it is not
   * given, the name is "Remove" followed by the tag's content if that content
   * is text, or text with values in it (`Remove Status: Active`), and "Remove"
   * otherwise, since a name cannot be read out of an element. Give it for a tag
   * whose content is not plain text, or to put the words in another order or
   * language. It must not be empty.
   */
  removeLabel?: string;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** Pixel height. Defaults to 22px. */
  size?: number;
  /** Arbitrary CSS color. When set, the default neutral tint is replaced with this color. */
  color?: string;
  children: ReactNode;
}

/**
 * Compact label with optional remove button. Used for selected filters,
 * applied tags, mention tokens.
 */
export const Tag = forwardRef<HTMLSpanElement, TagProps>(function Tag(
  { onRemove, removeLabel, icon, size = 22, color, className, children, style, ...props },
  ref,
) {
  const useColor = color && warnIfInvalidColor(color, 'Tag');
  const parts = Children.toArray(children);
  const text = parts.every((part) => typeof part === 'string' || typeof part === 'number')
    ? parts.join('')
    : '';

  const structural =
    'inline-flex items-center gap-[6px] px-2 py-[3px] font-sans text-caption rounded-xs border';
  const defaultPaint = 'bg-panel-2 text-text border-border';

  return (
    <span
      ref={ref}
      className={cn(structural, !useColor && defaultPaint, className)}
      style={{
        height: size,
        ...(useColor ? { ...tintStyle(color!), borderColor: 'transparent' } : {}),
        ...style,
      }}
      {...props}
    >
      {icon && <span className="text-text-dim inline-flex">{icon}</span>}
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? (text ? `Remove ${text}` : 'Remove')}
          className="text-text-dim hover:text-text focus-visible:ring-focus-ring rounded-xs px-[2px] leading-none focus-visible:ring-[3px] focus-visible:outline-hidden"
        >
          ×
        </button>
      )}
    </span>
  );
});

Tag.displayName = 'Tag';
