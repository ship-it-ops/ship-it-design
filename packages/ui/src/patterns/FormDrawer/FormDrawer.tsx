'use client';

import { forwardRef, type FormEvent, type FormHTMLAttributes, type ReactNode } from 'react';

import { Button } from '../../components/Button';
import { Drawer, type DrawerProps } from '../../components/Dialog';
import { useControllableState } from '../../hooks/useControllableState';

/**
 * FormDrawer — a `Drawer` that holds a form: the fields in its body, and a
 * footer with Cancel and a submit button. Enter in a field submits. While
 * `submitting`, it cannot be closed or submitted again: the close button is
 * hidden, Escape and a click outside do nothing, Cancel is disabled and the
 * submit button shows a spinner.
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
  /**
   * The form is being submitted. The submit button shows a spinner, and the
   * drawer cannot be submitted again or closed: no close button, Escape and a
   * click outside do nothing, and Cancel is disabled. Clear it when the
   * request ends, whether it succeeded or failed (in a `finally`), or the
   * drawer stays locked.
   */
  submitting?: boolean;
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
    onSubmit,
    submitLabel = 'Save',
    cancelLabel = 'Cancel',
    submitting = false,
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
      dismissible={!submitting}
      form={{ ...formProps, onSubmit: handleSubmit }}
      footer={
        <>
          {footerStart && <div className="me-auto flex items-center gap-2">{footerStart}</div>}
          <Button variant="ghost" onClick={requestClose} disabled={submitting}>
            {cancelLabel}
          </Button>
          <Button type="submit" loading={submitting} disabled={submitDisabled}>
            {submitLabel}
          </Button>
        </>
      }
    >
      {children}
    </Drawer>
  );
});

FormDrawer.displayName = 'FormDrawer';
