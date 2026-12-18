'use client';

import { forwardRef } from 'react';

import { Button, type ButtonProps } from '../../components/Button';
import { cn } from '../../utils/cn';
import { Spinner } from '../Spinner';

/**
 * FocusKeepingButton — a `Button` that stays focusable while it cannot act.
 * It is private to the package and is not exported from `index.ts`.
 *
 * `Button`'s `loading` and `disabled` disable the element natively, and a
 * button that becomes natively disabled while it has focus drops the keyboard
 * user's focus to the page. This button is `aria-disabled` instead: it keeps
 * its element and its focus, and does not pass a click on.
 *
 * A `type="submit"` button still submits its form while it cannot act, so the
 * form's submit handler must ignore that submit.
 */

const dimStyles = {
  // The look of a natively disabled `Button`.
  button: 'aria-disabled:cursor-not-allowed aria-disabled:opacity-40',
  // An opacity would dim the focus ring too, and this button can hold focus
  // while it cannot act.
  label: 'aria-disabled:text-text-dim aria-disabled:cursor-not-allowed',
} as const;

export interface FocusKeepingButtonProps extends Omit<
  ButtonProps,
  'loading' | 'asChild' | 'aria-disabled' | 'aria-busy'
> {
  /**
   * The button's own action is under way. A decorative spinner takes the place
   * of `icon`, and the button is `aria-busy` and cannot act.
   */
  busy?: boolean;
  /**
   * The button cannot act now. It is `aria-disabled` and `onClick` is not
   * called, but it can be focused and keeps a focus it already has.
   */
  inactive?: boolean;
  /**
   * What dims while the button cannot act. `'button'`, the default, dims all
   * of it, as a disabled `Button` is dimmed. `'label'` dims its text only, so
   * its focus ring keeps its contrast.
   */
  dim?: keyof typeof dimStyles;
}

export const FocusKeepingButton = forwardRef<HTMLButtonElement, FocusKeepingButtonProps>(
  function FocusKeepingButton(
    { busy = false, inactive = false, dim = 'button', icon, onClick, className, ...props },
    ref,
  ) {
    const cannotAct = busy || inactive;
    return (
      <Button
        ref={ref}
        {...props}
        icon={busy ? <Spinner decorative size="sm" /> : icon}
        aria-disabled={cannotAct || undefined}
        aria-busy={busy || undefined}
        onClick={(event) => {
          if (!cannotAct) onClick?.(event);
        }}
        className={cn(dimStyles[dim], className)}
      />
    );
  },
);

FocusKeepingButton.displayName = 'FocusKeepingButton';
