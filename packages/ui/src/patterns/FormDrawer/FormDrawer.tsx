'use client';

import { forwardRef, type FormEvent, type FormHTMLAttributes, type ReactNode } from 'react';

import { Button, type ButtonProps } from '../../components/Button';
import { Drawer, type DrawerProps } from '../../components/Dialog';
import { StatusRegion } from '../../components/StatusRegion';
import { useControllableState } from '../../hooks/useControllableState';
import { focusQuietly } from '../../utils/quiet-focus';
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
  /**
   * Controls in the header, between the title and the close button. The drawer
   * does not disable them while `submitting`.
   */
  actions?: ReactNode;
  /**
   * Side the drawer slides in from. `start` and `end` follow the reading
   * direction; `left` and `right` never move. Defaults to `end`.
   */
  side?: DrawerProps['side'];
  /**
   * Width preset for a side drawer (left, right, start or end): `sm` 320px,
   * `md` 420px, `lg` 560px, `xl` 720px. Defaults to `md`. `width` wins when
   * both are given.
   */
  size?: DrawerProps['size'];
  /**
   * Width override for a side drawer (left, right, start or end); takes
   * precedence over `size`.
   */
  width?: DrawerProps['width'];
  /**
   * Sets the theme of the drawer's content, for a drawer opened from a region
   * with its own theme. Without it, the drawer takes the document's theme.
   * The overlay always takes the document's theme.
   */
  theme?: DrawerProps['theme'];
  /**
   * Called when the overlay has opened and focus is about to move into it. By
   * default focus goes to the first field in the body, and in a group of radios
   * to the checked one. Call `event.preventDefault()` and focus an element
   * yourself to choose where it goes. Not called when an element inside has
   * `autoFocus`: that element keeps focus.
   */
  onOpenAutoFocus?: DrawerProps['onOpenAutoFocus'];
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
  /**
   * Variant of the submit button, such as `'destructive'` for a form that
   * deletes. Default `'primary'`.
   */
  submitVariant?: ButtonProps['variant'];
  /** Label of the Cancel button. Defaults to `'Cancel'`. */
  cancelLabel?: ReactNode;
  /**
   * Accessible name of the close button. Defaults to the `close` word of
   * the nearest `LabelsProvider`, else `'Close'`.
   */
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
  /**
   * Classes for the element around the fields. Default `space-y-4`, which puts
   * 16px between them; a value given here replaces it, for example
   * `grid grid-cols-2 gap-4`.
   */
  bodyClassName?: string;
  /** The fields. */
  children?: ReactNode;
}

const FIELD_SELECTOR = 'input:not([type="hidden"]), select, textarea, button, [tabindex]';
const SKIPPED_FIELD_SELECTOR = ':disabled, [tabindex="-1"]';
const HIDDEN_SELECTOR = '[hidden], [inert], [aria-hidden="true"]';

const canBeFocused = (element: HTMLElement) =>
  !element.matches(SKIPPED_FIELD_SELECTOR) && !element.closest(HIDDEN_SELECTOR);

/** The checked radio of the group a native radio is in, which is where Tab would go, or `field`. */
function findCheckedRadio(field: HTMLElement, body: Element): HTMLElement {
  if (!(field instanceof HTMLInputElement) || field.type !== 'radio' || !field.name) return field;
  const checked = Array.from(
    body.querySelectorAll<HTMLInputElement>('input[type="radio"]:checked'),
  ).find((radio) => radio.name === field.name && radio.form === field.form);
  return checked && canBeFocused(checked) ? checked : field;
}

/**
 * Focuses the first control in the drawer's body that takes focus, and returns
 * whether one did. `focus()` fails silently, on an element that is not
 * displayed for example, so each candidate is checked after it. A `RadioGroup`
 * or `SegmentedControl` passes the focus on to one of its items.
 */
function focusFirstField(drawer: HTMLElement): boolean {
  const body = drawer.querySelector('[data-drawer-body]');
  if (!body) return false;
  for (const candidate of body.querySelectorAll<HTMLElement>(FIELD_SELECTOR)) {
    if (!canBeFocused(candidate)) continue;
    // The candidate itself too, for a checked radio that does not take focus.
    for (const field of [findCheckedRadio(candidate, body), candidate]) {
      // Quietly, so a Combobox stays closed; without scrolling, because the
      // drawer is still sliding in.
      focusQuietly(field, { preventScroll: true });
      if (field.contains(document.activeElement)) return true;
    }
  }
  return false;
}

export const FormDrawer = forwardRef<HTMLDivElement, FormDrawerProps>(function FormDrawer(
  {
    open,
    defaultOpen,
    onOpenChange,
    title,
    description,
    actions,
    side,
    size,
    width,
    theme,
    onOpenAutoFocus,
    onCloseAutoFocus,
    onSubmit,
    submitLabel = 'Save',
    submitVariant = 'primary',
    cancelLabel = 'Cancel',
    closeLabel,
    submitting = false,
    submittingLabel = 'Saving your changes.',
    submitDisabled = false,
    footerStart,
    formProps,
    bodyClassName = 'space-y-4',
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

  const handleOpenAutoFocus = (event: Event) => {
    onOpenAutoFocus?.(event);
    if (event.defaultPrevented) return;
    // Prevent Radix's own focus only once a field has it: with nothing
    // focused, focus would stay on the page behind the drawer.
    if (event.target instanceof HTMLElement && focusFirstField(event.target)) {
      event.preventDefault();
    }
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
      actions={actions}
      side={side}
      size={size}
      width={width}
      theme={theme}
      onOpenAutoFocus={handleOpenAutoFocus}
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
            variant={submitVariant}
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
      <div className={bodyClassName}>{children}</div>
    </Drawer>
  );
});

FormDrawer.displayName = 'FormDrawer';
