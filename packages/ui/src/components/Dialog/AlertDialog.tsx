'use client';

import * as RadixAlert from '@radix-ui/react-alert-dialog';
import { Children, forwardRef, useId, type ReactNode } from 'react';

import { useScrollTabStop } from '../../hooks/useScrollTabStop';
import { cn } from '../../utils/cn';
import { ToastFocusBranch } from '../Toast/ToastFocusBranch';

import { useOpenerFocus } from './useOpenerFocus';

/**
 * Confirmation dialog. Stricter than Dialog: cannot be closed by clicking the
 * backdrop, requires an explicit cancel/confirm action.
 */

export const AlertDialogRoot = RadixAlert.Root;
export const AlertDialogTrigger = RadixAlert.Trigger;
export const AlertDialogAction = RadixAlert.Action;
export const AlertDialogCancel = RadixAlert.Cancel;

export interface AlertDialogProps extends RadixAlert.AlertDialogProps {
  title: ReactNode;
  description?: ReactNode;
  /** Confirm + cancel buttons or any custom footer slot. */
  footer?: ReactNode;
  width?: number | string;
  /**
   * When `false`, Escape does not close the dialog. A click outside never
   * closes an alert dialog. `AlertDialogAction` and `AlertDialogCancel` still
   * close it when pressed: disable them, or keep `open` true, while a request
   * runs. Defaults to `true`.
   */
  dismissible?: boolean;
  /**
   * Called when the overlay has opened and focus is about to move into it.
   * Call `event.preventDefault()` and focus an element yourself to choose
   * where it goes. Not called when an element inside has `autoFocus`: that
   * element keeps focus.
   */
  onOpenAutoFocus?: (event: Event) => void;
  /**
   * Called when the overlay has closed and focus is about to move. By default
   * focus returns to the element that had focus when it opened; for a menu
   * item, to the menu's button. Call `event.preventDefault()` to send focus
   * somewhere else yourself.
   */
  onCloseAutoFocus?: (event: Event) => void;
}

export const AlertDialog = forwardRef<HTMLDivElement, AlertDialogProps>(function AlertDialog(
  {
    title,
    description,
    footer,
    width = 460,
    dismissible = true,
    onOpenAutoFocus,
    onCloseAutoFocus,
    children,
    ...rootProps
  },
  ref,
) {
  const { returnFocus } = useOpenerFocus(rootProps.open);
  const titleId = useId();
  const tabStop = useScrollTabStop(titleId);
  const hasChildren = Children.toArray(children).length > 0;
  // Margins add up in the panel's flex column, so the text above the footer
  // leaves that space to the footer's own margin.
  const endsAtFooter = Boolean(footer) && !hasChildren;
  return (
    <AlertDialogRoot {...rootProps}>
      <RadixAlert.Portal>
        <RadixAlert.Overlay
          className={cn(
            'z-modal fixed inset-0 bg-black/55 backdrop-blur-[4px]',
            'data-[state=open]:animate-[ship-fade-in_150ms_ease]',
          )}
        />
        <RadixAlert.Content
          ref={ref}
          style={{ maxWidth: width }}
          onOpenAutoFocus={(event) => {
            onOpenAutoFocus?.(event);
            // Radix now focuses `AlertDialogCancel` and nothing else. Without
            // one, focus would stay on the page behind the modal.
            const panel = event.target;
            queueMicrotask(() => {
              if (panel instanceof HTMLElement && !panel.contains(document.activeElement)) {
                panel.focus();
              }
            });
          }}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);
            returnFocus(event);
          }}
          onEscapeKeyDown={(event) => {
            if (!dismissible) event.preventDefault();
          }}
          className={cn(
            'z-modal fixed top-1/2 left-1/2 w-[calc(100%-40px)] -translate-x-1/2 -translate-y-1/2 p-6',
            'flex max-h-[calc(100dvh-40px)] flex-col',
            'bg-panel border-border-strong rounded-lg border shadow-lg outline-none',
            'data-[state=open]:animate-[ship-dialog-in_180ms_var(--easing-out)]',
          )}
        >
          <RadixAlert.Title
            id={titleId}
            className={cn(
              'font-heading text-title font-medium',
              description ? 'mb-[6px]' : endsAtFooter ? 'mb-0' : 'mb-4',
            )}
          >
            {title}
          </RadixAlert.Title>
          {!description && (
            // Radix AlertDialog requires a description for screen-reader users
            // and warns in dev mode when one is missing. When the caller opts
            // out of a visible description, fall back to the title text in a
            // visually-hidden Description so the a11y contract is still met.
            <RadixAlert.Description className="sr-only">{title}</RadixAlert.Description>
          )}
          {(description || hasChildren) && (
            // The padding leaves room for a focus ring, which the scroller would
            // clip; the negative margin keeps the content where it was. It is
            // positioned so that absolutely positioned content scrolls with it.
            <div
              {...tabStop}
              className={cn(
                'relative -mx-6 -my-[3px] min-h-0 overflow-y-auto px-6 py-[3px]',
                tabStop.className,
              )}
            >
              {description && (
                <RadixAlert.Description
                  className={cn(
                    'text-text-muted text-body leading-[1.55]',
                    endsAtFooter ? 'mb-0' : 'mb-[18px]',
                  )}
                >
                  {description}
                </RadixAlert.Description>
              )}
              {children}
            </div>
          )}
          {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
          <ToastFocusBranch />
        </RadixAlert.Content>
      </RadixAlert.Portal>
    </AlertDialogRoot>
  );
});

AlertDialog.displayName = 'AlertDialog';
