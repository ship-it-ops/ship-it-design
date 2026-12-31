'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { refresh as refreshGlyph, warn as warnGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, type HTMLAttributes, type Key, type ReactNode, type Ref } from 'react';

import { type ButtonProps } from '../../components/Button';
import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { type HeadingLevel } from '../../utils/Heading';
import { EmptyState } from '../EmptyState';
import { FocusKeepingButton } from '../FocusKeepingButton';

/**
 * ErrorState — what a region shows when its data could not be loaded: an icon
 * plate in the error tone, a title, a description, an optional reference a user
 * can quote to support, and a retry button. Built on `EmptyState`.
 *
 * It announces itself: by default the title, the description and the reference
 * are a `role="alert"` region, read as soon as the state appears. It does not
 * move focus; a page that does, through `titleRef`, passes `live="off"`. The retry button sits outside the region, so its change while
 * `retrying` does not announce the error a second time. A retry that fails again
 * changes no text, so it is not announced again on its own: change
 * `announceKey` to announce it. Only the alert region mounts anew, so the retry
 * button keeps its element and its focus.
 *
 * While `retrying` the button keeps its focus: it is `aria-disabled` and
 * `aria-busy` rather than natively disabled, and a click on it does nothing.
 */

export interface ErrorStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * Title heading. Defaults to the `errorTitle` word of the nearest
   * `LabelsProvider`, else `'We lost the thread.'`, the voice guide's line for a
   * failure. `null` shows no title.
   */
  title?: ReactNode;
  /** Heading level for the title. Default `'h3'`, as `EmptyState`. */
  titleAs?: HeadingLevel;
  /**
   * Ref to the title's heading, to move focus to it from script when the error
   * takes the place of a page. With it the heading is `tabIndex={-1}`, so it
   * takes focus but is not in the Tab order, and it draws no focus outline. Pass
   * `live="off"` when you move focus, or the title is read twice. With a live
   * region, a new `announceKey` mounts the heading anew and drops its focus.
   */
  titleRef?: Ref<HTMLHeadingElement>;
  /**
   * What happened and what the user can do, in the caller's words. Write it for
   * the reader: do not show a raw exception message.
   */
  description?: ReactNode;
  /**
   * An error or request id a user can quote to support. Shown under the
   * description in a monospace face, inside the live region, so it is read with
   * the error.
   */
  reference?: ReactNode;
  /**
   * Word shown before the reference. Defaults to the `reference` word of the
   * nearest `LabelsProvider`, else `'Reference'`.
   */
  referenceLabel?: ReactNode;
  /** Glyph or icon node shown in the plate. Default the `warn` glyph. */
  icon?: ReactNode;
  /** Called when the retry button is clicked. The button is shown only when this is given. */
  onRetry?: () => void;
  /**
   * Label of the retry button. Defaults to the `retry` word of the nearest
   * `LabelsProvider`, else `'Retry'`.
   */
  retryLabel?: ReactNode;
  /** Look of the retry button, as `Button`'s `variant`. Default `'secondary'`. */
  retryVariant?: ButtonProps['variant'];
  /** Size of the retry button, as `Button`'s `size`. Default `'sm'`. */
  retrySize?: ButtonProps['size'];
  /**
   * Whether a retry is under way. The retry button shows a spinner, is
   * `aria-disabled` and `aria-busy`, keeps its focus and ignores a click. Clear
   * it when the request ends, whether it succeeded or failed.
   */
  retrying?: boolean;
  /** One more control, shown after the retry button and outside the live region. */
  action?: ReactNode;
  /**
   * Whether a screen reader announces the title, the description and the
   * reference. Default `'assertive'`: a `role="alert"` region, announced as soon
   * as the error appears. `'polite'` makes it a `role="status"` region; `'off'`
   * renders no live region.
   */
  live?: 'off' | 'polite' | 'assertive';
  /**
   * Change it to announce the title and description again: only the live
   * region mounts anew; the icon, chips and action keep their elements, and
   * focus. With `live` `'assertive'` (`role="alert"`, read when inserted) the
   * text is announced again; a remounted `'polite'` region is not reliably
   * read; with `'off'` it does nothing.
   */
  announceKey?: Key;
  /**
   * Leaves out the box: no radius, border, background or padding. The column,
   * its gap and its centring stay. For an error that is the whole page, or sits
   * in a surface of its own. Default `false`.
   */
  plain?: boolean;
}

export const ErrorState = forwardRef<HTMLDivElement, ErrorStateProps>(function ErrorState(
  {
    title,
    titleAs = 'h3',
    titleRef,
    description,
    reference,
    referenceLabel,
    icon = <Glyph icon={warnGlyph} />,
    onRetry,
    retryLabel,
    retryVariant = 'secondary',
    retrySize = 'sm',
    retrying = false,
    action,
    live = 'assertive',
    announceKey,
    plain = false,
    ...props
  },
  ref,
) {
  const labels = useDefaultLabels();
  const referenceWord = referenceLabel === undefined ? labels.reference : referenceLabel;
  const body =
    reference != null ? (
      <>
        {description}
        <span className="text-text-dim text-caption mt-1 block">
          {referenceWord}: <span className="font-mono">{reference}</span>
        </span>
      </>
    ) : (
      description
    );

  const actions =
    onRetry || action ? (
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <FocusKeepingButton
            variant={retryVariant}
            size={retrySize}
            icon={<Glyph icon={refreshGlyph} />}
            busy={retrying}
            onClick={() => onRetry()}
          >
            {retryLabel === undefined ? labels.retry : retryLabel}
          </FocusKeepingButton>
        )}
        {action}
      </div>
    ) : undefined;

  return (
    <EmptyState
      ref={ref}
      tone="err"
      live={live}
      announceKey={announceKey}
      icon={icon}
      title={title === undefined ? labels.errorTitle : title}
      titleAs={titleAs}
      titleRef={titleRef}
      plain={plain}
      description={body}
      action={actions}
      {...props}
    />
  );
});

ErrorState.displayName = 'ErrorState';
