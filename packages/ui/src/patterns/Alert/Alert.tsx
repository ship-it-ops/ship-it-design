'use client';

import type { IconData } from '@ship-it-ui/icons';
import { Glyph } from '@ship-it-ui/icons/glyph';
import {
  circleCheck as circleCheckGlyph,
  circleX as circleXGlyph,
  close as closeGlyph,
  info as infoGlyph,
  warn as warnGlyph,
} from '@ship-it-ui/icons/glyphs';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { cn } from '../../utils/cn';
import { TAP_AREA } from '../../utils/tap-area';

/**
 * Alert — inline messaging block. Five tones (accent / info / ok / warn / err) with a
 * matching glyph, an accent rule on the start side (the left in a left-to-right
 * page), and an optional dismiss action.
 *
 * For interrupting alerts (errors that need acknowledgment) use AlertDialog.
 * For transient feedback use Toast.
 */

export type AlertTone = 'accent' | 'info' | 'ok' | 'warn' | 'err';

const alertStyles = cva('flex items-start gap-3 rounded-base border bg-panel p-3 text-body', {
  variants: {
    tone: {
      accent: 'border-border border-s-2 border-s-accent',
      info: 'border-border border-s-2 border-s-info',
      ok: 'border-border border-s-2 border-s-ok',
      warn: 'border-border border-s-2 border-s-warn',
      err: 'border-border border-s-2 border-s-err',
    },
  },
  defaultVariants: { tone: 'accent' },
});

/**
 * Colours the glyph only, a mark held to 3:1, so the status tones keep their
 * base roles (allow-listed in `styles/status-text.test.ts`).
 */
const iconColorClass: Record<AlertTone, string> = {
  accent: 'text-accent-text',
  info: 'text-info',
  ok: 'text-ok',
  warn: 'text-warn',
  err: 'text-err',
};

const defaultGlyph: Record<AlertTone, IconData> = {
  accent: infoGlyph,
  info: infoGlyph,
  ok: circleCheckGlyph,
  warn: warnGlyph,
  err: circleXGlyph,
};

export interface AlertProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>, VariantProps<typeof alertStyles> {
  /** Bold title text. */
  title?: ReactNode;
  /** Body description. */
  description?: ReactNode;
  /** Icon override; defaults to a glyph matched to the tone. */
  icon?: ReactNode;
  /**
   * Optional trailing actions (rendered after the description). Takes any
   * node, so two actions go in a fragment.
   */
  action?: ReactNode;
  /**
   * Called when the dismiss button is pressed. When set, a dismiss button is
   * rendered after `action`. The alert does not hide itself: remove it from
   * the tree in this handler.
   */
  onDismiss?: () => void;
  /**
   * Accessible name of the dismiss button. Defaults to the `dismiss` word of
   * the nearest `LabelsProvider`, else `'Dismiss'`.
   */
  dismissLabel?: string;
  /**
   * Aria-live behavior for the alert. Default `'polite'`.
   *
   * Alerts that are part of the initial page render should leave this at the
   * default — `role="alert"` (which is `aria-live="assertive"`) interrupts the
   * screen reader on every page load. Set `'assertive'` only for urgent
   * alerts that appear *after* initial render. Set `'off'` to suppress
   * announcements entirely (still rendered, still has `role="status"`).
   */
  live?: 'off' | 'polite' | 'assertive';
}

export const Alert = forwardRef<HTMLDivElement, AlertProps>(function Alert(
  {
    tone = 'accent',
    title,
    description,
    icon,
    action,
    onDismiss,
    dismissLabel,
    live = 'polite',
    className,
    children,
    ...props
  },
  ref,
) {
  const labels = useDefaultLabels();
  const label = dismissLabel === undefined ? labels.dismiss : dismissLabel;
  const t = (tone ?? 'accent') as AlertTone;
  return (
    <div
      ref={ref}
      role={live === 'assertive' ? 'alert' : 'status'}
      // `role="status"` carries an implicit `aria-live="polite"`, so to truly
      // suppress announcements we must set an explicit `aria-live="off"` —
      // omitting the attribute would leave the polite live region active.
      aria-live={live}
      className={cn(alertStyles({ tone }), className)}
      {...props}
    >
      <span aria-hidden className={cn('mt-[1px] text-[14px] leading-none', iconColorClass[t])}>
        {icon ?? <Glyph icon={defaultGlyph[t]} size={14} />}
      </span>
      <div className="min-w-0 flex-1">
        {title && <div className="font-medium">{title}</div>}
        {description && <div className="text-text-muted text-body-sm mt-[2px]">{description}</div>}
        {children}
      </div>
      {action && <div className="ms-1 shrink-0">{action}</div>}
      {onDismiss && (
        <button
          type="button"
          aria-label={label}
          onClick={() => onDismiss()}
          className={cn(
            'text-text-dim hover:text-text focus-visible:ring-focus-ring relative grid h-[24px] w-[24px] shrink-0 place-items-center rounded-sm outline-none focus-visible:ring-[3px]',
            TAP_AREA,
          )}
        >
          <Glyph icon={closeGlyph} size={14} />
        </button>
      )}
    </div>
  );
});

Alert.displayName = 'Alert';
