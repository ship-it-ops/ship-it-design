'use client';

import * as RadixDialog from '@radix-ui/react-dialog';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { close as closeGlyph } from '@ship-it-ui/icons/glyphs';
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type FormHTMLAttributes,
  type ReactNode,
} from 'react';

import { useScrollTabStop } from '../../hooks/useScrollTabStop';
import { cn } from '../../utils/cn';
import { TAP_AREA } from '../../utils/tap-area';
import { useDefaultLabels } from '../LabelsProvider/LabelsProvider';
import { ToastFocusBranch } from '../Toast/ToastFocusBranch';

import { DialogOverlay, DialogPortal, DialogRoot } from './Dialog';
import { useOpenerFocus } from './useOpenerFocus';

export type DrawerSide = 'left' | 'right' | 'start' | 'end' | 'bottom';

export interface DrawerProps extends RadixDialog.DialogProps {
  /**
   * Side the drawer slides in from. `start` and `end` follow the reading
   * direction: `end` is the right of a left-to-right page and the left of a
   * right-to-left one. `left` and `right` never move. Defaults to `end`.
   */
  side?: DrawerSide;
  /** Title rendered in the drawer header (with built-in close button). */
  title?: ReactNode;
  /**
   * Supporting text under the title, announced as the drawer's accessible
   * description. Without a `title` it is shown at the top of the body.
   */
  description?: ReactNode;
  /**
   * Row pinned below the scrolling body, typically the buttons of a form. It
   * stays in view while the body scrolls.
   */
  footer?: ReactNode;
  /**
   * Wraps the body and the `footer` (not the header) in one `<form>` with
   * these attributes, so a submit button in the footer submits the fields in
   * the body, and Enter in a field submits too. Its `className` is added to
   * the classes that keep the body scrolling and the footer pinned. Without
   * it, the drawer renders no form.
   *
   * A submit stops at the drawer: no bubble-phase submit handler outside the
   * drawer receives the event, whether it is on a form the drawer is rendered
   * inside or not (an ancestor's `onSubmit`, a listener on `document` or
   * `window`); a handler that must see it listens in the capture phase. The
   * native submit is not prevented; call `event.preventDefault()` in
   * `onSubmit` to stop it.
   *
   * `onSubmit` is called for a submit of this form only. The submit of
   * another form inside the drawer, such as one in a `Dialog` opened from the
   * body, does not call it, and stops at the drawer in the same way.
   */
  form?: FormHTMLAttributes<HTMLFormElement>;
  /**
   * Controls in the header row, between the title and the close button. Side
   * drawers only (left, right, start or end), and only with a `title`: a
   * drawer without a title has no header. Ignored for `bottom`.
   */
  actions?: ReactNode;
  /**
   * Width preset for a side drawer (left, right, start or end): `sm` 320px,
   * `md` 420px, `lg` 560px, `xl` 720px. Defaults to `md`. `width` wins when
   * both are given. Ignored for `bottom`.
   */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Width override for a side drawer (left, right, start or end); takes
   * precedence over `size`. Ignored for `bottom` (a bottom sheet always spans
   * the full viewport width).
   */
  width?: number | string;
  /**
   * Height override for the `bottom` side. Pass a number (px) or any CSS length
   * (e.g. `'85vh'`). Defaults to `'85vh'` — leaves a 15vh peek of the underlying
   * surface, matching iOS bottom-sheet conventions.
   */
  height?: number | string;
  /**
   * Show the drag-handle pill at the top of the sheet. Defaults to `true` for
   * `side="bottom"`, ignored for a side drawer (left, right, start or end).
   * The handle is visual only — full gesture-driven dismissal is left to
   * consumer code (Radix Dialog already handles ESC, overlay click, and focus
   * trap).
   */
  handle?: boolean;
  /**
   * When `false`, the header has no close button and the drawer does not close
   * on Escape or on a click or focus outside it. Close it through `open` and
   * `onOpenChange`, usually from a button in the `footer`. Defaults to `true`.
   */
  dismissible?: boolean;
  /**
   * Accessible name of the close button. Defaults to the `close` word of
   * the nearest `LabelsProvider`, else `'Close'`.
   */
  closeLabel?: string;
  /**
   * Sets the theme of the drawer's content, for a drawer opened from a region
   * with its own theme. Without it, the drawer takes the document's theme.
   * The overlay always takes the document's theme.
   */
  theme?: 'light' | 'dark';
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
  children?: ReactNode;
}

const sideClasses: Record<DrawerSide, string> = {
  left: 'top-0 bottom-0 left-0 max-w-[100vw] border-r border-border-strong data-[state=open]:animate-[ship-slide-in-left_220ms_var(--easing-out)]',
  right:
    'top-0 bottom-0 right-0 max-w-[100vw] border-l border-border-strong data-[state=open]:animate-[ship-slide-in-right_220ms_var(--easing-out)]',
  start:
    'top-0 bottom-0 start-0 max-w-[100vw] border-e border-border-strong data-[state=open]:animate-[ship-slide-in-start_220ms_var(--easing-out)]',
  end: 'top-0 bottom-0 end-0 max-w-[100vw] border-s border-border-strong data-[state=open]:animate-[ship-slide-in-end_220ms_var(--easing-out)]',
  bottom:
    'bottom-0 left-0 right-0 border-t border-border-strong rounded-t-m-sheet data-[state=open]:animate-[ship-slide-in-bottom_240ms_var(--easing-out)]',
};

const sizeWidths: Record<NonNullable<DrawerProps['size']>, number> = {
  sm: 320,
  md: 420,
  lg: 560,
  xl: 720,
};

const preventDismiss = (event: Event) => event.preventDefault();

const DrawerDescription = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <RadixDialog.Description className={cn('text-text-muted text-body-sm', className)}>
    {children}
  </RadixDialog.Description>
);

const DrawerHeader = ({
  titleId,
  title,
  description,
  actions,
  dismissible,
  closeLabel,
  onClose,
}: {
  titleId: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  dismissible: boolean;
  closeLabel: string;
  onClose?: () => void;
}) => (
  <div className="border-border flex items-center justify-between gap-2 border-b p-[16px] px-5">
    <div className="min-w-0">
      <RadixDialog.Title id={titleId} className="font-heading text-title-sm font-medium">
        {title}
      </RadixDialog.Title>
      {description && <DrawerDescription className="mt-[2px]">{description}</DrawerDescription>}
    </div>
    {actions && <div className="ms-auto flex items-center gap-1">{actions}</div>}
    {dismissible && (
      <RadixDialog.Close
        onClick={onClose}
        aria-label={closeLabel}
        className={cn('text-text-dim hover:text-text relative inline-flex p-1', TAP_AREA)}
      >
        <Glyph icon={closeGlyph} size={18} />
      </RadixDialog.Close>
    )}
  </div>
);

const SheetHeader = ({
  titleId,
  title,
  description,
}: {
  titleId: string;
  title: ReactNode;
  description?: ReactNode;
}) => (
  <div className="px-5 pb-3">
    <RadixDialog.Title
      id={titleId}
      className="font-heading text-m-body-lg font-semibold tracking-tight"
    >
      {title}
    </RadixDialog.Title>
    {description && <DrawerDescription className="mt-[2px]">{description}</DrawerDescription>}
  </div>
);

const DragHandle = () => (
  <div className="flex justify-center pt-3 pb-2" aria-hidden>
    <span className="bg-border-strong h-1 w-9 rounded-full" />
  </div>
);

/**
 * Side-panel overlay. Same focus-trap + ESC + backdrop semantics as Dialog,
 * just slid in from the side.
 *
 * `side="bottom"` produces a mobile bottom sheet: full-width, rounded top
 * corners (`--radius-m-sheet`), slide-up animation, and an optional drag
 * handle (`handle`, defaults to `true`).
 */
export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(function Drawer(
  {
    side = 'end',
    title,
    description,
    footer,
    form,
    actions,
    size = 'md',
    width,
    height = '85vh',
    handle,
    dismissible = true,
    closeLabel,
    theme,
    onOpenAutoFocus,
    onCloseAutoFocus,
    children,
    ...rootProps
  },
  ref,
) {
  const labels = useDefaultLabels();
  const label = closeLabel === undefined ? labels.close : closeLabel;
  const { returnFocus, noteInteractOutside } = useOpenerFocus(rootProps.open, rootProps.modal);
  const titleId = useId();
  const tabStop = useScrollTabStop(titleId);
  const isBottom = side === 'bottom';
  const showHandle = isBottom && (handle ?? true);
  const dimensionStyle = isBottom ? { height } : { width: width ?? sizeWidths[size] };

  // `actions` only render in the header of a side drawer (left, right, start
  // or end), which needs a title.
  const hasCloseRoute = dismissible || Boolean(footer) || (!isBottom && !!title && !!actions);
  const warnedRef = useRef(false);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || hasCloseRoute || warnedRef.current) return;
    warnedRef.current = true;
    console.warn(
      '[Drawer] `dismissible={false}` with no `footer` and no `actions` leaves the user no way to close the drawer. Add a `footer` (or `actions`, on a left, right, start or end drawer with a `title`) holding a button that closes it through `open` and `onOpenChange`.',
    );
  }, [hasCloseRoute]);

  const body = (
    // `FormDrawer` finds the body by `data-drawer-body`. It is positioned so
    // that absolutely positioned content scrolls with it.
    <div
      {...tabStop}
      data-drawer-body=""
      className={cn(
        'relative flex-1 overflow-auto',
        isBottom ? 'px-5 pb-6' : 'p-5',
        tabStop.className,
      )}
    >
      {!title && description && (
        <DrawerDescription className="mb-[12px]">{description}</DrawerDescription>
      )}
      {children}
    </div>
  );
  const footerRow = footer && (
    <div className="border-border flex flex-wrap justify-end gap-2 border-t px-5 py-[16px]">
      {footer}
    </div>
  );

  return (
    <DialogRoot {...rootProps}>
      <DialogPortal>
        <DialogOverlay />
        <RadixDialog.Content
          ref={ref}
          // Without a description, opt out of `aria-describedby` explicitly so
          // Radix's dev-mode a11y check sees the intentional omission.
          {...(description ? {} : { 'aria-describedby': undefined })}
          data-theme={theme}
          onOpenAutoFocus={onOpenAutoFocus}
          onCloseAutoFocus={(event) => {
            onCloseAutoFocus?.(event);
            returnFocus(event);
          }}
          onEscapeKeyDown={dismissible ? undefined : preventDismiss}
          onPointerDownOutside={dismissible ? undefined : preventDismiss}
          onInteractOutside={dismissible ? noteInteractOutside : preventDismiss}
          className={cn(
            'bg-panel z-modal fixed flex flex-col shadow-lg outline-none',
            sideClasses[side],
          )}
          style={dimensionStyle}
        >
          {showHandle && <DragHandle />}
          {title ? (
            isBottom ? (
              <SheetHeader titleId={titleId} title={title} description={description} />
            ) : (
              <DrawerHeader
                titleId={titleId}
                title={title}
                description={description}
                actions={actions}
                dismissible={dismissible}
                closeLabel={label}
              />
            )
          ) : (
            <RadixDialog.Title id={titleId} className="sr-only">
              {isBottom ? 'Sheet' : 'Drawer'}
            </RadixDialog.Title>
          )}
          {form ? (
            // The form takes the body's place in the column and is a column
            // itself, so the body still scrolls and the footer stays pinned.
            <form
              {...form}
              className={cn('flex min-h-0 flex-1 flex-col', form.className)}
              onSubmit={(event) => {
                // React passes events up through portals, so a form the
                // drawer is rendered inside would receive this submit too.
                event.stopPropagation();
                // For the same reason the submit of another form arrives
                // here, from a Dialog opened in the body. It is stopped like
                // the drawer's own, but it is not a submit of this form.
                if (event.target !== event.currentTarget) return;
                form.onSubmit?.(event);
              }}
            >
              {body}
              {footerRow}
            </form>
          ) : (
            <>
              {body}
              {footerRow}
            </>
          )}
          <ToastFocusBranch />
        </RadixDialog.Content>
      </DialogPortal>
    </DialogRoot>
  );
});

Drawer.displayName = 'Drawer';
