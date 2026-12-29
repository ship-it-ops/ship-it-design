'use client';

import { forwardRef, type FormEvent, type FormHTMLAttributes, type ReactNode } from 'react';

import { Button } from '../../components/Button';
import { Drawer, type DrawerProps } from '../../components/Dialog';
import { StatusRegion } from '../../components/StatusRegion';
import { useControllableState } from '../../hooks/useControllableState';
import { FocusKeepingButton } from '../FocusKeepingButton';

/**
 * FormDrawer — a `Drawer` that holds a form: the fields in its body, and a
 * footer with Cancel and a submit button. Enter in a field submits. While
 * `submitting`, it cannot be closed or submitted again: the close button is
 * hidden, Escape and a click outside do nothing, Cancel is disabled and the
 * submit button shows a spinner.
 *
 * While `submitting` the submit button keeps its focus: it is `aria-disabled`
 * and `aria-busy` rather than natively disabled, and a submit from it is
 * ignored. A status region in the footer tells a screen reader that the form is
 * being saved (`submittingLabel`).
 *
 * The caller owns the values, their validation and `submitting`.
 */

export interface FormDrawerProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /**
   * Fires when the drawer opens or closes. Escape, a click outside, the
   * header's close button and Cancel close it, except while `submitting`.
   */
  onOpenChange?: (open: boolean) => void;
  /** Title in the drawer header; it names the drawer. */
  title: ReactNode;
  /** Supporting text under the title, announced as the drawer's accessible description. */
  description?: ReactNode;
  /** Side the drawer slides in from. Defaults to `right`. */
  side?: DrawerProps['side'];
  /**
   * Width preset for left and right drawers: `sm` 320px, `md` 420px, `lg`
   * 560px, `xl` 720px. Defaults to `md`. `width` wins when both are given.
   */
  size?: DrawerProps['size'];
  /** Width override for left and right drawers; takes precedence over `size`. */
  width?: DrawerProps['width'];
  /**
   * Sets the theme of the drawer's content, for a drawer opened from a region
   * with its own theme. Without it, the drawer takes the document's theme.
   * The overlay always takes the document's theme.
   */
  theme?: DrawerProps['theme'];
  /**
   * Called when the overlay has closed and focus is about to move. By default
   * focus returns to the element that had focus when it opened; for a menu
   * item, to the menu's button. Call `event.preventDefault()` to send focus
   * somewhere else yourself.
   */
  onCloseAutoFocus?: DrawerProps['onCloseAutoFocus'];
  /**
   * Called when the form is submitted, from the submit button or Enter in a
   * field, and not while `submitting`. The drawer is driven by `onSubmit`
   * alone: it always prevents the native submit, which would leave the page,
   * so a form `action` would never run. The event also stops at the drawer,
   * so a form the drawer is rendered inside does not receive it.
   */
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  /** Label of the submit button. Defaults to `'Save'`. */
  submitLabel?: ReactNode;
  /** Label of the Cancel button. Defaults to `'Cancel'`. */
  cancelLabel?: ReactNode;
  /** Accessible name of the close button. Default `'Close'`. */
  closeLabel?: string;
  /**
   * The form is being submitted. The submit button shows a spinner, is
   * `aria-disabled` and `aria-busy`, and keeps its focus; a screen reader hears
   * `submittingLabel`. The drawer cannot be submitted again or closed: no
   * close button, Escape and a click outside do nothing, and Cancel is
   * disabled. Clear it when the request ends, whether it succeeded or failed
   * (in a `finally`), or the drawer stays locked.
   */
  submitting?: boolean;
  /** Announced to screen readers while `submitting`. Default `'Saving your changes.'`. */
  submittingLabel?: string;
  /** Disables the submit button, for example until the values are valid. */
  submitDisabled?: boolean;
  /** Content at the start of the footer, before Cancel, such as a Delete button. */
  footerStart?: ReactNode;
  /**
   * Attributes for the `<form>`, such as `id`, `aria-label` or `noValidate`.
   * The drawer is driven by `onSubmit` alone and always prevents the native
   * submit, so a form `action` would never run: that is why `action`,
   * `method`, `encType` and `target` are not accepted here. Nor is
   * `onSubmitCapture`: one that stopped the event would keep the drawer's
   * own handler from running, and the native submit would leave the page.
   */
  formProps?: Omit<
    FormHTMLAttributes<HTMLFormElement>,
    'onSubmit' | 'onSubmitCapture' | 'action' | 'method' | 'encType' | 'target'
  >;
  /** The fields. */
  children?: ReactNode;
}

export const FormDrawer = forwardRef<HTMLDivElement, FormDrawerProps>(function FormDrawer(
  {
    open,
    defaultOpen,
    onOpenChange,
    title,
    description,
    side,
    size,
    width,
    theme,
    onCloseAutoFocus,
    onSubmit,
    submitLabel = 'Save',
    cancelLabel = 'Cancel',
    closeLabel,
    submitting = false,
    submittingLabel = 'Saving your changes.',
    submitDisabled = false,
    footerStart,
    formProps,
    children,
  },
  ref,
) {
  const [isOpen, setOpen] = useControllableState<boolean>({
    value: open,
    defaultValue: defaultOpen ?? false,
    onChange: onOpenChange,
  });

  // Every way of closing comes through here: Escape, a click outside and the
  // header's close button (all through the drawer's `onOpenChange`), and Cancel.
  const requestClose = () => {
    if (submitting) return;
    setOpen(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (next) setOpen(true);
    else requestClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // A native submit would navigate away from the page the drawer is on.
    event.preventDefault();
    // React passes events up through portals, so a form the drawer is
    // rendered inside would receive this submit too.
    event.stopPropagation();
    if (submitting) return;
    onSubmit?.(event);
  };

  return (
    <Drawer
      ref={ref}
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={title}
      description={description}
      side={side}
      size={size}
      width={width}
      theme={theme}
      onCloseAutoFocus={onCloseAutoFocus}
      dismissible={!submitting}
      closeLabel={closeLabel}
      form={{ ...formProps, onSubmit: handleSubmit }}
      footer={
        <>
          {footerStart && <div className="me-auto flex items-center gap-2">{footerStart}</div>}
          <Button variant="ghost" onClick={requestClose} disabled={submitting}>
            {cancelLabel}
          </Button>
          <FocusKeepingButton
            type="submit"
            disabled={submitDisabled}
            // A submit from it while `submitting` is ignored by `handleSubmit`.
            busy={submitting}
          >
            {submitLabel}
          </FocusKeepingButton>
          {/* Always rendered, so it is in the page before its message changes. */}
          <StatusRegion message={submitting ? submittingLabel : ''} />
        </>
      }
    >
      {children}
    </Drawer>
  );
});

FormDrawer.displayName = 'FormDrawer';
