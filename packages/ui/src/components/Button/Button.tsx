'use client';

import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

import { cn } from '../../utils/cn';

/**
 * Seven variants × three sizes × five states. One primary per surface — everything
 * else defers. Variants and sizes match `design-handoff/project/components/Button.jsx`.
 */
const buttonStyles = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap',
    'font-medium transition-[background,filter,box-shadow,color] duration-(--duration-micro)',
    'outline-none',
    'focus-visible:ring-[3px] focus-visible:ring-focus-ring',
    'disabled:cursor-not-allowed disabled:opacity-40',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-on-primary border border-primary hover:bg-[color-mix(in_oklab,var(--color-primary),var(--color-on-primary)_10%)] active:brightness-95',
        secondary:
          'bg-panel-2 text-text border border-border hover:bg-[color-mix(in_oklab,var(--color-panel-2),white_4%)]',
        ghost: 'bg-transparent text-text border border-transparent hover:bg-panel-2',
        outline: 'bg-transparent text-text border border-border-strong hover:bg-panel-2',
        destructive:
          'bg-err text-err-fg border border-err hover:brightness-110 active:brightness-95',
        success: 'bg-ok text-ok-fg border border-ok hover:brightness-110 active:brightness-95',
        link: 'bg-transparent text-accent-text border border-transparent underline underline-offset-[3px] hover:brightness-110',
      },
      size: {
        sm: 'h-[26px] px-[10px] text-[11px] gap-[5px] rounded-[5px]',
        md: 'h-[32px] px-3 text-[12px] gap-[6px] rounded-md',
        lg: 'h-[38px] px-4 text-[13px] gap-[7px] rounded-[7px]',
      },
      density: {
        comfortable: '',
        touch: '',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    compoundVariants: [
      // Mobile density — bumps every size to meet 44pt minimum touch target.
      {
        size: 'sm',
        density: 'touch',
        class: 'h-[36px] px-[14px] text-[13px] gap-[7px] rounded-base',
      },
      { size: 'md', density: 'touch', class: 'h-touch px-[18px] text-m-body gap-2 rounded-base' },
      { size: 'lg', density: 'touch', class: 'h-[52px] px-[22px] text-[16px] gap-2 rounded-base' },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      density: 'comfortable',
      fullWidth: false,
    },
  },
);

/** Spinner glyph used for the loading state. Inherits color from the button text. */
function Spinner({ size }: { size: number }) {
  return (
    <span
      aria-hidden
      className="inline-block animate-[ship-spin_0.7s_linear_infinite] rounded-full border-[1.5px] border-current border-t-transparent"
      style={{ width: size, height: size }}
    />
  );
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {
  /** Icon shown to the left of the label (or replacing the spinner when `loading`). */
  icon?: ReactNode;
  /** Icon/text shown to the right of the label. Often a chevron, kbd hint, or arrow. */
  trailing?: ReactNode;
  /** When true, hides the icon, swaps in a spinner, and disables the button. */
  loading?: boolean;
  /**
   * Render the inner content as a child element instead of a `<button>`. Useful for
   * link wrappers — `<Button asChild><Link href="/" /></Button>`.
   */
  asChild?: boolean;
}

/** Pixel size of the icon/spinner inside each button size, per density. */
const iconSize = {
  comfortable: { sm: 11, md: 12, lg: 13 },
  touch: { sm: 13, md: 15, lg: 16 },
} as const;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant,
    size,
    density,
    fullWidth,
    icon,
    trailing,
    loading = false,
    disabled,
    asChild = false,
    type,
    className,
    children,
    ...props
  },
  ref,
) {
  const isDisabled = disabled || loading;
  const iconPx = iconSize[density ?? 'comfortable'][size ?? 'md'];
  const composedClassName = cn(buttonStyles({ variant, size, density, fullWidth }), className);

  // asChild defers rendering to the consumer's element. We decorate it with
  // Button styles. Slot requires exactly one child, so when there's an icon,
  // trailing, or spinner to show, we compose them INTO that single child by
  // cloning it and reusing the consumer's own children — mirroring the spans
  // the normal <button> branch renders.
  if (asChild) {
    const leading = loading ? (
      <Spinner size={iconPx} />
    ) : icon ? (
      <span className="inline-flex">{icon}</span>
    ) : null;
    const trailingNode = trailing ? (
      <span className="inline-flex opacity-60">{trailing}</span>
    ) : null;

    const composed =
      (leading || trailingNode) && isValidElement(children)
        ? cloneElement(
            Children.only(children) as ReactElement<{ children?: ReactNode }>,
            undefined,
            leading,
            (Children.only(children) as ReactElement<{ children?: ReactNode }>).props.children,
            trailingNode,
          )
        : children;

    return (
      <Slot
        // Radix Slot widens the rendered element to whatever the consumer passes
        // as the single child, but our public ref type is HTMLButtonElement (the
        // common case). Cast to HTMLElement for the asChild branch — consumers
        // rendering a non-button child accept the variance.
        ref={ref as Ref<HTMLElement>}
        aria-busy={loading || undefined}
        aria-disabled={isDisabled || undefined}
        data-disabled={isDisabled ? '' : undefined}
        className={composedClassName}
        {...props}
      >
        {composed}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={composedClassName}
      {...props}
    >
      {loading ? (
        <Spinner size={iconPx} />
      ) : icon ? (
        <span className="inline-flex">{icon}</span>
      ) : null}
      {children}
      {trailing && <span className="inline-flex opacity-60">{trailing}</span>}
    </button>
  );
});

Button.displayName = 'Button';

export { buttonStyles };
