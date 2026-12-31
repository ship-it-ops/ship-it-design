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
        sm: 'h-[var(--control-h-sm)] px-[var(--control-px-sm)] text-[length:var(--control-text-sm)] gap-[var(--control-gap-sm)] rounded-[var(--control-radius-sm)]',
        md: 'h-[var(--control-h-md)] px-[var(--control-px-md)] text-[length:var(--control-text-md)] gap-[var(--control-gap-md)] rounded-[var(--control-radius-md)]',
        lg: 'h-[var(--control-h-lg)] px-[var(--control-px-lg)] text-[length:var(--control-text-lg)] gap-[var(--control-gap-lg)] rounded-[var(--control-radius-lg)]',
      },
      // The sizes come from the density tokens, so this variant adds no class.
      // The component sets `data-density` from it instead.
      density: {
        comfortable: '',
        touch: '',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  },
);

/**
 * What `wrap` adds: the height of the size becomes a minimum. These classes undo
 * some of `buttonStyles`, so they need the merge in `cn` and are kept out of that
 * export, which is also used without one. The padding of `sm` is smaller, so that
 * one line of text and the padding fit in its minimum height.
 */
const wrapStyles = cva('h-auto min-w-0 max-w-full whitespace-normal text-center', {
  variants: {
    size: {
      sm: 'min-h-[var(--control-h-sm)] py-[2px]',
      md: 'min-h-[var(--control-h-md)] py-[4px]',
      lg: 'min-h-[var(--control-h-lg)] py-[4px]',
    },
  },
  defaultVariants: { size: 'md' },
});

/**
 * Spinner glyph used for the loading state. Inherits color from the button
 * text and takes its size from the button's font size.
 */
function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-[1em] w-[1em] animate-[ship-spin_0.7s_linear_infinite] rounded-full border-[1.5px] border-current border-t-transparent"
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
   * Lets a long label take several lines, so the button is never wider than its
   * container and grows in height instead. A label that fits on one line keeps
   * the height of its size. Defaults to `false`.
   */
  wrap?: boolean;
  /**
   * Render the inner content as a child element instead of a `<button>`. Useful for
   * link wrappers — `<Button asChild><Link href="/" /></Button>`.
   */
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant,
    size,
    density,
    fullWidth,
    icon,
    trailing,
    loading = false,
    wrap = false,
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
  const composedClassName = cn(
    buttonStyles({ variant, size, density, fullWidth }),
    wrap && wrapStyles({ size }),
    className,
  );
  const iconClassName = cn('inline-flex', wrap && 'shrink-0');
  const trailingClassName = cn('inline-flex opacity-60', wrap && 'shrink-0');

  // asChild defers rendering to the consumer's element. We decorate it with
  // Button styles. Slot requires exactly one child, so when there's an icon,
  // trailing, or spinner to show, we compose them INTO that single child by
  // cloning it and reusing the consumer's own children — mirroring the spans
  // the normal <button> branch renders.
  if (asChild) {
    const leading = loading ? (
      <Spinner />
    ) : icon ? (
      <span className={iconClassName}>{icon}</span>
    ) : null;
    const trailingNode = trailing ? <span className={trailingClassName}>{trailing}</span> : null;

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
        data-density={density ?? undefined}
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
      data-density={density ?? undefined}
      className={composedClassName}
      {...props}
    >
      {loading ? <Spinner /> : icon ? <span className={iconClassName}>{icon}</span> : null}
      {children}
      {trailing && <span className={trailingClassName}>{trailing}</span>}
    </button>
  );
});

Button.displayName = 'Button';

export { buttonStyles };
