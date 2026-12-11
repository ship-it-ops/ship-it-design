'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

const iconButtonStyles = cva(
  [
    'inline-grid place-items-center transition-[background,filter,color] duration-(--duration-micro)',
    'outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring',
    'disabled:cursor-not-allowed disabled:opacity-40',
  ],
  {
    variants: {
      // Mirrors `Button`'s variant set, minus `link` — an underlined link
      // affordance is awkward for an icon-only target, so we omit it
      // intentionally. Use `<Button variant="link" icon={…} />` if you need it.
      variant: {
        primary:
          'bg-primary text-on-primary border border-primary hover:bg-[color-mix(in_oklab,var(--color-primary),var(--color-on-primary)_10%)]',
        secondary:
          'bg-panel-2 text-text-muted border border-border hover:bg-[color-mix(in_oklab,var(--color-panel-2),white_4%)]',
        ghost:
          'bg-transparent text-text-muted border border-transparent hover:bg-panel-2 hover:text-text',
        outline:
          'bg-transparent text-text-muted border border-border-strong hover:bg-panel-2 hover:text-text',
        destructive:
          'bg-err text-err-fg border border-err hover:brightness-110 active:brightness-95',
        success: 'bg-ok text-ok-fg border border-ok hover:brightness-110 active:brightness-95',
      },
      size: {
        sm: 'h-[var(--control-h-sm)] w-[var(--control-h-sm)] text-[length:var(--icon-control-text-sm)] rounded-[var(--icon-control-radius-sm)]',
        md: 'h-[var(--control-h-md)] w-[var(--control-h-md)] text-[length:var(--icon-control-text-md)] rounded-[var(--icon-control-radius-md)]',
        lg: 'h-[var(--control-h-lg)] w-[var(--control-h-lg)] text-[length:var(--icon-control-text-lg)] rounded-[var(--icon-control-radius-lg)]',
      },
      // The sizes come from the density tokens, so this variant adds no class.
      // The component sets `data-density` from it instead.
      density: {
        comfortable: '',
        touch: '',
      },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
);

export interface IconButtonProps
  extends
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    VariantProps<typeof iconButtonStyles> {
  /** The glyph or icon node to render. Pure decoration — set `aria-label` for screen readers. */
  icon: ReactNode;
  /**
   * Required: an accessible label since icon buttons have no visible text.
   * Mapped to `aria-label`.
   */
  'aria-label': string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { variant, size, density, icon, type, className, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? 'button'}
      data-density={density ?? undefined}
      className={cn(iconButtonStyles({ variant, size, density }), className)}
      {...props}
    >
      {icon}
    </button>
  );
});

IconButton.displayName = 'IconButton';

export { iconButtonStyles };
