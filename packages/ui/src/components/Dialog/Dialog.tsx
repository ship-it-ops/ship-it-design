'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { close as closeGlyph } from '@ship-it-ui/icons/glyphs';
import { Children, forwardRef, useId, type ReactNode } from 'react';

import { useScrollTabStop } from '../../hooks/useScrollTabStop';
import { cn } from '../../utils/cn';
import { withStickyTriggerFocus } from '../../utils/sticky-focus';
import { TAP_AREA } from '../../utils/tap-area';
import { useDefaultLabels } from '../LabelsProvider/LabelsProvider';
import { ToastFocusBranch } from '../Toast/ToastFocusBranch';

import { useOpenerFocus } from './useOpenerFocus';

/**
 * Modal dialog. Built on Radix Dialog so focus trap, ESC, and ARIA come for free.
 *
 * Two APIs:
 *   1. Composition: `<Dialog open={…}><DialogContent>…</DialogContent></Dialog>`
 *   2. Convenience: `<Dialog open={…} title="…" description="…" footer={…}>body</Dialog>`
 */

export const DialogRoot = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;
export const DialogPortal = RadixDialog.Portal;

export const DialogOverlay = forwardRef<HTMLDivElement, RadixDialog.DialogOverlayProps>(
  function DialogOverlay({ className, ...props }, ref) {
    return (
      <RadixDialog.Overlay
        ref={ref}
        className={cn(
          'z-modal fixed inset-0 bg-black/55 backdrop-blur-[4px]',
          'data-[state=open]:animate-[ship-fade-in_150ms_ease]',
          className,
        )}
        {...props}
      />
    );
  },
);

DialogOverlay.displayName = 'DialogOverlay';

export interface DialogContentProps extends RadixDialog.DialogContentProps {
  /** Pixel max-width of the panel. Defaults to 460. */
  width?: number | string;
  /**
   * When `false`, the dialog does not close on Escape or on a click or focus
   * outside it, and no close button is shown. Close it through `open` and
   * `onOpenChange`, usually from a button in the dialog. Your own
   * `onEscapeKeyDown`, `onPointerDownOutside` and `onInteractOutside` are still
   * called. Defaults to `true`.
   */
  dismissible?: boolean;
  /**
   * Show a close button in the top corner of the panel, on the end side: the
   * top right in a left-to-right page. Not shown when `dismissible` is `false`.
   * Defaults to `false`.
   */
  closeButton?: boolean;
  /**
   * Accessible name of the close button. Defaults to the `close` word of
   * the nearest `LabelsProvider`, else `'Close'`.
   */
  closeLabel?: string;
}

export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  {
    className,
    width = 460,
    style,
    dismissible = true,
    closeButton = false,
    closeLabel,
    onEscapeKeyDown,
    onPointerDownOutside,
    onInteractOutside,
    onCloseAutoFocus,
    children,
    ...props
  },
  ref,
) {
  const labels = useDefaultLabels();
  const label = closeLabel === undefined ? labels.close : closeLabel;
  return (
    <DialogPortal>
      <DialogOverlay />
      <RadixDialog.Content
        ref={ref}
        onCloseAutoFocus={withStickyTriggerFocus(onCloseAutoFocus)}
        className={cn(
          'z-modal fixed top-1/2 left-1/2 w-[calc(100%-40px)] -translate-x-1/2 -translate-y-1/2 p-6',
          'bg-panel border-border-strong rounded-lg border shadow-lg',
          'data-[state=open]:animate-[ship-dialog-in_180ms_var(--easing-out)]',
          'outline-none',
          className,
        )}
        style={{ maxWidth: width, ...style }}
        onEscapeKeyDown={(event) => {
          onEscapeKeyDown?.(event);
          if (!dismissible) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          onPointerDownOutside?.(event);
          if (!dismissible) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          onInteractOutside?.(event);
          if (!dismissible) event.preventDefault();
        }}
        {...props}
      >
        {children}
        <ToastFocusBranch />
        {closeButton && dismissible && (
          <RadixDialog.Close
            aria-label={label}
            className={cn(
              'absolute end-4 top-4 grid h-[28px] w-[28px] place-items-center rounded-sm',
              'text-text-dim hover:text-text',
              'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
              TAP_AREA,
            )}
          >
            <Glyph icon={closeGlyph} size={16} />
          </RadixDialog.Close>
        )}
      </RadixDialog.Content>
    </DialogPortal>
  );
});

DialogContent.displayName = 'DialogContent';

export interface DialogProps extends RadixDialog.DialogProps {
  /** Convenience: title rendered with proper heading semantics. */
  title?: ReactNode;
  /** Convenience: description rendered with proper a11y description. */
  description?: ReactNode;
  /** Footer slot — typically buttons. */
  footer?: ReactNode;
  /** Pixel max-width of the panel. */
  width?: number | string;
  /**
   * When `false`, the dialog does not close on Escape or on a click or focus
   * outside it, and no close button is shown. Close it through `open` and
   * `onOpenChange`, usually from a button in the `footer`. Defaults to `true`.
   */
  dismissible?: boolean;
  /**
   * Show a close button in the top corner of the panel, on the end side: the
   * top right in a left-to-right page. Not shown when `dismissible` is `false`.
   * Defaults to `false`.
   */
  closeButton?: boolean;
  /**
   * Accessible name of the close button. Defaults to the `close` word of
   * the nearest `LabelsProvider`, else `'Close'`.
   */
  closeLabel?: string;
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
   * item, to the menu's button. With `modal={false}`, focus is left alone when
   * a press outside closed it. Call `event.preventDefault()` to send focus
   * somewhere else yourself.
   */
  onCloseAutoFocus?: (event: Event) => void;
  /** When set, content is wrapped in a content frame; omit for full custom layout. */
  children?: ReactNode;
}

export function Dialog({
  title,
  description,
  footer,
  width,
  dismissible = true,
  closeButton = false,
  closeLabel,
  onOpenAutoFocus,
  onCloseAutoFocus,
  children,
  ...rootProps
}: DialogProps) {
  const { returnFocus, noteInteractOutside } = useOpenerFocus(rootProps.open, rootProps.modal);
  const titleId = useId();
  const tabStop = useScrollTabStop(title ? titleId : undefined);
  const showsCloseButton = closeButton && dismissible;
  const hasChildren = Children.toArray(children).length > 0;
  // Margins add up in the panel's flex column, so the text above the footer
  // leaves that space to the footer's own margin.
  const endsAtFooter = Boolean(footer) && !hasChildren;
  // If consumer passed only children, render in convenience mode.
  return (
    <DialogRoot {...rootProps}>
      <DialogContent
        className="flex max-h-[calc(100dvh-40px)] flex-col"
        width={width}
        dismissible={dismissible}
        closeButton={closeButton}
        closeLabel={closeLabel}
        onOpenAutoFocus={onOpenAutoFocus}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          returnFocus(event);
        }}
        onInteractOutside={dismissible ? noteInteractOutside : undefined}
        // When the caller omits `description`, pass `aria-describedby={undefined}`
        // explicitly so Radix's dev-mode a11y check sees the intentional opt-out.
        {...(description ? {} : { 'aria-describedby': undefined })}
      >
        {title && (
          <RadixDialog.Title
            id={titleId}
            className={cn(
              'font-heading text-title font-medium',
              description ? 'mb-[6px]' : endsAtFooter ? 'mb-0' : 'mb-4',
              // Keep long titles clear of the close button, which sits 16px
              // from the panel's edge and is 28px wide: inside the panel's
              // 28px padding, 24px more leaves an 8px gap before the button.
              showsCloseButton && 'pe-[24px]',
            )}
          >
            {title}
          </RadixDialog.Title>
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
              <RadixDialog.Description
                className={cn(
                  'text-text-muted text-body leading-[1.55]',
                  endsAtFooter ? 'mb-0' : 'mb-[18px]',
                )}
              >
                {description}
              </RadixDialog.Description>
            )}
            {children}
          </div>
        )}
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </DialogContent>
    </DialogRoot>
  );
}
