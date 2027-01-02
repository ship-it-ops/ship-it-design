'use client';

import { forwardRef, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { FLIP_IN_RTL } from '../../utils/direction';
import { Heading, type HeadingLevel } from '../../utils/Heading';

/**
 * Topbar — slim header strip across the top of an app surface.
 *
 * Default (`density="comfortable"`) renders the 52px desktop header with a
 * title at the start and `actions` at the end (the left and the right in a
 * left-to-right page). Pass `density="touch"` for the 56px mobile page-header
 * variant that adds an optional `back` button and an `eyebrow` line (small
 * uppercase mono label) above the title — the same shape the Mobile Library
 * uses as its in-app nav bar.
 */

export interface TopbarProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Title rendered at the start (the left in a left-to-right page). */
  title?: ReactNode;
  /**
   * Heading level for the page title. Default `'h1'` on touch density (mobile
   * page header) and `'h2'` on desktop density (in-app chrome where the page
   * `h1` typically lives in a separate hero/content area).
   */
  titleAs?: HeadingLevel;
  /**
   * Eyebrow label rendered above the title (small uppercase mono). Touch density
   * only — silently ignored on desktop density to avoid two header tiers stacking.
   */
  eyebrow?: ReactNode;
  /** Slot before the title — typically a logo or breadcrumbs. */
  leading?: ReactNode;
  /**
   * Renders the back-arrow button at the start (before `leading`). Pass
   * `back={true}` for the declarative form and wire the handler via `onBack`,
   * or pass `back={handler}` directly. Touch-density only; ignored on
   * desktop density.
   */
  back?: boolean | MouseEventHandler<HTMLButtonElement>;
  /**
   * Handler for the back button when `back={true}`. Ignored when `back` is
   * itself a function — in that case `back` is the handler.
   */
  onBack?: MouseEventHandler<HTMLButtonElement>;
  /**
   * Action group on the end side (the right in a left-to-right page). Rendered
   * with `gap-3` (desktop) or `gap-1` (touch).
   */
  actions?: ReactNode;
  /**
   * Sets the density of this component and the controls inside it. When
   * omitted it follows the nearest `data-density`. The touch layout (the 56px
   * mobile page-header with optional back button + eyebrow) applies only when
   * the prop is `"touch"`; otherwise it renders the desktop 52px header.
   */
  density?: 'comfortable' | 'touch';
}

export const Topbar = forwardRef<HTMLElement, TopbarProps>(function Topbar(
  {
    title,
    titleAs,
    eyebrow,
    leading,
    back,
    onBack,
    actions,
    density,
    className,
    children,
    ...props
  },
  ref,
) {
  const isTouch = density === 'touch';
  const backHandler = typeof back === 'function' ? back : back ? onBack : undefined;
  const effectiveTitleAs: HeadingLevel = titleAs ?? (isTouch ? 'h1' : 'h2');

  return (
    <header
      ref={ref}
      className={cn(
        'border-border bg-panel flex items-center border-b',
        isTouch ? 'h-navbar gap-2 px-3' : 'h-[52px] gap-4 px-5',
        className,
      )}
      data-density={density}
      {...props}
    >
      {isTouch && back && (
        <button
          type="button"
          onClick={backHandler}
          aria-label="Back"
          className={cn(
            'text-text inline-grid place-items-center rounded-md bg-transparent',
            // The back button is only rendered in touch density — use the
            // touch token (44pt) instead of `h-9 w-9` (36px) so it meets the
            // HIG minimum the rest of the touch surface enforces.
            'hover:bg-panel-2 h-touch w-touch',
            'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
          )}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
            // The chevron points to the start side: right in right-to-left.
            className={FLIP_IN_RTL}
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
      )}
      {leading}
      {(title || (isTouch && eyebrow)) && (
        <div className={cn('min-w-0', isTouch && 'flex-1')}>
          {isTouch && eyebrow && (
            <div className="text-m-eyebrow text-accent-text font-mono tracking-wide uppercase">
              {eyebrow}
            </div>
          )}
          {title && (
            <Heading
              as={effectiveTitleAs}
              className={cn(
                'm-0',
                isTouch
                  ? 'text-m-body-lg truncate font-semibold tracking-tight'
                  : 'text-body font-medium',
              )}
            >
              {title}
            </Heading>
          )}
        </div>
      )}
      {!isTouch && <div className="flex flex-1 items-center" />}
      {actions && (
        <div className={cn('flex items-center', isTouch ? 'gap-1' : 'gap-3')}>{actions}</div>
      )}
      {children}
    </header>
  );
});

Topbar.displayName = 'Topbar';
