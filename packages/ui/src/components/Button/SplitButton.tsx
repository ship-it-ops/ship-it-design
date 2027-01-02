'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

import { Button, type ButtonProps } from './Button';

/**
 * Variant set supported by `SplitButton`. Mirrors `Button`'s set minus `link` —
 * a split-button "menu" affordance attached to a link variant doesn't compose
 * visually. Use a regular `<Button variant="link" />` instead.
 */
export type SplitButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'success';

export interface SplitButtonProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual variant applied to BOTH segments. Defaults to `primary`. */
  variant?: SplitButtonVariant;
  /** Size applied to both segments. Defaults to `md`. */
  size?: ButtonProps['size'];
  /** Click handler for the main action button. */
  onClick?: () => void;
  /** Click handler for the trailing menu (caret) button. */
  onMenu?: () => void;
  /** Disable both segments. */
  disabled?: boolean;
  /**
   * Accessible label for the trailing menu button. Defaults to
   * `"More actions"`. Override when the menu's purpose is more specific
   * (e.g. `"Deploy options"`) so screen-reader users hear the right intent.
   */
  menuAriaLabel?: string;
  children: ReactNode;
}

/**
 * Two-segment button: a primary action at the start, a menu chevron at the end
 * (the left and the right in a left-to-right page). Common pattern for
 * "Deploy ▾" or "Save and …" controls.
 */
export const SplitButton = forwardRef<HTMLDivElement, SplitButtonProps>(function SplitButton(
  {
    variant = 'primary',
    size = 'md',
    onClick,
    onMenu,
    disabled,
    menuAriaLabel = 'More actions',
    className,
    children,
    ...props
  },
  ref,
) {
  // Token-aware divider between the two segments. On a filled variant
  // (primary/destructive/success) the divider is that fill's own text colour
  // at 20% opacity, so it stays visible whatever the fill. For neutral
  // surfaces (secondary/outline/ghost), use the strong border token so the
  // divider tracks light/dark theme.
  const dividerBorder =
    variant === 'primary'
      ? 'border-e-on-primary/20'
      : variant === 'destructive'
        ? 'border-e-err-fg/20'
        : variant === 'success'
          ? 'border-e-ok-fg/20'
          : 'border-e-border-strong';
  return (
    <div ref={ref} className={cn('inline-flex', className)} {...props}>
      <Button
        variant={variant}
        size={size}
        onClick={onClick}
        disabled={disabled}
        className={cn('rounded-e-none border-e', dividerBorder)}
      >
        {children}
      </Button>
      <Button
        variant={variant}
        size={size}
        onClick={onMenu}
        disabled={disabled}
        aria-label={menuAriaLabel}
        className="rounded-s-none px-2"
      >
        ▾
      </Button>
    </div>
  );
});

SplitButton.displayName = 'SplitButton';
