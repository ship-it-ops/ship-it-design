'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes, type Key, type ReactNode, type Ref } from 'react';

import { cn } from '../../utils/cn';
import { Heading, type HeadingLevel } from '../../utils/Heading';

/**
 * EmptyState — placeholder for empty lists, no-results states, and error
 * surfaces. A 48×48 icon plate sits above a title + description and an
 * optional action area (button or chip stack).
 *
 * Tone controls the icon plate color. Omit `tone` for a neutral plate (the
 * default for empty lists / no-results); pass `accent | ok | warn | err` to
 * signal semantic intent (e.g., `err` for sync failures). The plate holds an
 * icon, a mark held to 3:1, so its status tones keep their base roles
 * (allow-listed in `styles/status-text.test.ts`).
 */

const plateStyles = cva('grid h-12 w-12 place-items-center rounded-base text-[22px]', {
  variants: {
    tone: {
      neutral: 'bg-panel-2 text-text-muted',
      accent: 'bg-accent-dim text-accent-text',
      ok: 'bg-[color-mix(in_oklab,var(--color-ok),transparent_85%)] text-ok',
      warn: 'bg-[color-mix(in_oklab,var(--color-warn),transparent_85%)] text-warn',
      err: 'bg-[color-mix(in_oklab,var(--color-err),transparent_85%)] text-err',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

type PlateVariantProps = VariantProps<typeof plateStyles>;

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Glyph or icon node shown in the rounded plate. */
  icon?: ReactNode;
  /** Title heading. `null` draws no heading. */
  title: ReactNode;
  /**
   * Heading level for the title. Default `'h3'` — EmptyState typically lives
   * inside a section that already has an `h2`. Bump to `h2` for top-of-screen
   * "nothing here" states.
   */
  titleAs?: HeadingLevel;
  /**
   * Ref to the title's heading, to move focus to it from script when the state
   * takes the place of a page. With it the heading is `tabIndex={-1}`, so it
   * takes focus but is not in the Tab order, and it draws no focus outline. Pass
   * `live="off"` when you move focus, or the title is read twice.
   */
  titleRef?: Ref<HTMLHeadingElement>;
  /** Body description. */
  description?: ReactNode;
  /** Optional primary action (e.g., a Button) below the description. */
  action?: ReactNode;
  /** Optional list of chip-style suggestions instead of (or below) the action. */
  chips?: ReadonlyArray<{ label: ReactNode; onClick?: () => void }>;
  /** Semantic tone for the icon plate. Omit for the neutral default. */
  tone?: Exclude<PlateVariantProps['tone'], 'neutral' | null | undefined> | undefined;
  /**
   * Whether a screen reader announces the title and the description. Default
   * `'off'`: no live region. `'polite'` wraps the two in a `role="status"`
   * region, read once the screen reader is idle; `'assertive'` wraps them in a
   * `role="alert"` region, announced as soon as the state appears and
   * interrupting what is being read, so keep it for a failure. The icon, the
   * chips and the action stay outside the region.
   *
   * A `'polite'` region that appears with its text already in it is not
   * announced by every screen reader. A component that must announce an empty
   * result reliably keeps its own status region mounted and changes its text.
   */
  live?: 'off' | 'polite' | 'assertive';
  /**
   * Leaves out the box: no radius, border, background or padding. The column,
   * its gap and its centring stay. For a state that is the whole page, or sits
   * in a surface of its own. Default `false`.
   */
  plain?: boolean;
  /**
   * Change it to announce the title and description again: only the live
   * region mounts anew; the icon, chips and action keep their elements, and
   * focus. With `live` `'assertive'` (`role="alert"`, read when inserted) the
   * text is announced again; a remounted `'polite'` region is not reliably
   * read; with `'off'` it does nothing.
   */
  announceKey?: Key;
}

export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  {
    icon,
    title,
    titleAs = 'h3',
    titleRef,
    description,
    action,
    chips,
    tone,
    live = 'off',
    announceKey,
    plain = false,
    className,
    ...props
  },
  ref,
) {
  const text = (
    <>
      {title != null && (
        <Heading
          ref={titleRef}
          as={titleAs}
          // Focus reaches the heading from script alone, so it needs no ring.
          tabIndex={titleRef ? -1 : undefined}
          className={cn('text-title-sm font-medium', titleRef && 'outline-none')}
        >
          {title}
        </Heading>
      )}
      {description && (
        <div className="text-text-muted text-body-sm max-w-[260px] leading-[1.5]">
          {description}
        </div>
      )}
    </>
  );
  return (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center gap-[10px] text-center',
        !plain && 'rounded-base border-border bg-panel border border-dashed p-6',
        className,
      )}
      {...props}
    >
      {icon != null && (
        <span aria-hidden className={plateStyles({ tone: tone ?? 'neutral' })}>
          {icon}
        </span>
      )}
      {live === 'off' ? (
        text
      ) : (
        <div
          key={announceKey}
          role={live === 'assertive' ? 'alert' : 'status'}
          className="flex flex-col items-center gap-[10px]"
        >
          {text}
        </div>
      )}
      {chips && chips.length > 0 && (
        <div className="flex w-full flex-col gap-1">
          {chips.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={c.onClick}
              className={cn(
                'border-border bg-panel-2 text-text-muted text-caption cursor-pointer rounded-md border px-[10px] py-[6px]',
                'hover:border-border-strong hover:text-text outline-none',
                'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
      {action}
    </div>
  );
});

EmptyState.displayName = 'EmptyState';
