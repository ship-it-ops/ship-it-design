'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { tintStyle, warnIfInvalidColor } from '../../utils/color-override';

const badgeStructural = cva('inline-flex items-center font-sans leading-none whitespace-nowrap', {
  variants: {
    size: {
      sm: 'h-[18px] px-[6px] py-[1px] text-eyebrow gap-1 rounded-full',
      md: 'h-[22px] px-2 py-[2px] text-caption gap-[5px] rounded-full',
      lg: 'h-[26px] px-[10px] py-[3px] text-body-sm gap-[6px] rounded-full',
    },
  },
  defaultVariants: { size: 'md' },
});

const badgeStyles = cva('inline-flex items-center font-sans leading-none whitespace-nowrap', {
  variants: {
    variant: {
      neutral: 'bg-panel-2 text-text-muted border border-border',
      accent: 'bg-accent-dim text-accent-text border border-transparent',
      ok: 'bg-[color-mix(in_oklab,var(--color-ok),transparent_85%)] text-ok-text border border-transparent',
      warn: 'bg-[color-mix(in_oklab,var(--color-warn),transparent_85%)] text-warn-text border border-transparent',
      err: 'bg-[color-mix(in_oklab,var(--color-err),transparent_85%)] text-err-text border border-transparent',
      info: 'bg-[color-mix(in_oklab,var(--color-info),transparent_85%)] text-info-text border border-transparent',
      purple:
        'bg-[color-mix(in_oklab,var(--color-purple),transparent_85%)] text-purple border border-transparent',
      pink: 'bg-[color-mix(in_oklab,var(--color-pink),transparent_85%)] text-pink border border-transparent',
      outline: 'bg-transparent text-text border border-border-strong',
      solid: 'bg-text text-bg border border-text',
    },
    size: {
      sm: 'h-[18px] px-[6px] py-[1px] text-eyebrow gap-1 rounded-full',
      md: 'h-[22px] px-2 py-[2px] text-caption gap-[5px] rounded-full',
      lg: 'h-[26px] px-[10px] py-[3px] text-body-sm gap-[6px] rounded-full',
    },
  },
  defaultVariants: { variant: 'neutral', size: 'md' },
});

/**
 * Variant path: use one of the DS semantic variants.
 *   <Badge variant="ok">Done</Badge>
 *
 * Color path (escape hatch): pass an arbitrary CSS color. When both are set,
 * `color` wins at runtime.
 *   <Badge color="#7c3aed">VIP</Badge>
 */
export interface BadgeProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'>, VariantProps<typeof badgeStyles> {
  /** Show a colored leading dot. */
  dot?: boolean;
  /** Optional leading icon (defers to children). */
  icon?: ReactNode;
  /** Arbitrary CSS color override. When set, replaces the `variant` tint. */
  color?: string;
  /**
   * Cuts a label that does not fit with an ellipsis, on one line, instead of
   * letting the badge run past its container. The container has to limit the
   * width; in a table cell, which grows with its content, give the badge a
   * `max-w-*` class.
   */
  truncate?: boolean;
}

const dotColorClass = {
  neutral: 'bg-text-dim',
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  info: 'bg-info',
  purple: 'bg-purple',
  pink: 'bg-pink',
  outline: 'bg-text-muted',
  solid: 'bg-bg',
} as const;

const dotSize = { sm: 'h-[5px] w-[5px]', md: 'h-[6px] w-[6px]', lg: 'h-[7px] w-[7px]' } as const;

type BadgeSize = keyof typeof dotSize;
type BadgeVariant = keyof typeof dotColorClass;

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  {
    variant = 'neutral',
    size = 'md',
    dot,
    icon,
    className,
    children,
    color,
    truncate = false,
    style,
    ...props
  },
  ref,
) {
  const sz = (size ?? 'md') as BadgeSize;
  const useColor = color && warnIfInvalidColor(color, 'Badge');
  const truncateClass = truncate && 'min-w-0 max-w-full';
  // Only the label gives way: the dot and the icon would shrink with it.
  const fixedClass = truncate && 'shrink-0';
  const iconSlot = icon && (
    <span className={cn('inline-flex leading-none', fixedClass)}>{icon}</span>
  );
  const label = truncate ? <span className="min-w-0 truncate">{children}</span> : children;

  if (useColor) {
    return (
      <span
        ref={ref}
        className={cn(badgeStructural({ size }), truncateClass, className)}
        style={{ ...tintStyle(color!), ...style }}
        {...props}
      >
        {dot && (
          <span
            aria-hidden
            className={cn('inline-block rounded-full', dotSize[sz], fixedClass)}
            style={{ background: color }}
          />
        )}
        {iconSlot}
        {label}
      </span>
    );
  }

  const v = (variant ?? 'neutral') as BadgeVariant;
  return (
    <span
      ref={ref}
      className={cn(badgeStyles({ variant, size }), truncateClass, className)}
      style={style}
      {...props}
    >
      {dot && (
        <span
          aria-hidden
          className={cn('inline-block rounded-full', dotSize[sz], dotColorClass[v], fixedClass)}
        />
      )}
      {iconSlot}
      {label}
    </span>
  );
});

Badge.displayName = 'Badge';

export { badgeStyles };
