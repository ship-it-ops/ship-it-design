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
 * Banner — top-of-page notice. Spans the full width of its container, uses a
 * tinted background derived from the tone color, and supports `sticky`
 * positioning so it stays at the top of the viewport on scroll.
 */

export type BannerTone = 'accent' | 'info' | 'ok' | 'warn' | 'err';

const bannerStyles = cva(
  'flex items-center gap-3 border-b border-border px-[14px] py-2 text-body-sm',
  {
    variants: {
      tone: {
        accent: 'bg-[color-mix(in_oklab,var(--color-accent),transparent_82%)] text-accent-text',
        info: 'bg-[color-mix(in_oklab,var(--color-info),transparent_82%)] text-info-text',
        ok: 'bg-[color-mix(in_oklab,var(--color-ok),transparent_82%)] text-ok-text',
        warn: 'bg-[color-mix(in_oklab,var(--color-warn),transparent_82%)] text-warn-text',
        err: 'bg-[color-mix(in_oklab,var(--color-err),transparent_82%)] text-err-text',
      },
      sticky: {
        true: 'sticky top-0 z-sticky',
        false: '',
      },
    },
    defaultVariants: { tone: 'accent', sticky: false },
  },
);

/** The status tones' glyphs; `accent` shows the `✦` brand mark instead. */
const defaultGlyph: Record<Exclude<BannerTone, 'accent'>, IconData> = {
  info: infoGlyph,
  ok: circleCheckGlyph,
  warn: warnGlyph,
  err: circleXGlyph,
};

export interface BannerProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof bannerStyles> {
  /** Override the leading glyph. */
  icon?: ReactNode;
  /**
   * Optional trailing action (e.g., a link). Rendered with `ms-auto`. Takes any
   * node, so two actions go in a fragment.
   */
  action?: ReactNode;
  /**
   * Called when the dismiss button is pressed. When set, a dismiss button is
   * rendered after `action`. The banner does not hide itself: remove it from
   * the tree in this handler.
   */
  onDismiss?: () => void;
  /**
   * Accessible name of the dismiss button. Defaults to the `dismiss` word of
   * the nearest `LabelsProvider`, else `'Dismiss'`.
   */
  dismissLabel?: string;
  /**
   * Aria-live behavior for the banner. Default `'polite'`.
   *
   * Banners that are part of the initial page render should leave this at the
   * default — `role="alert"` (which is `aria-live="assertive"`) interrupts the
   * screen reader on every page load. Set `'assertive'` only for urgent
   * banners that appear *after* initial render. Set `'off'` to suppress
   * announcements entirely (still rendered, still has `role="status"`).
   */
  live?: 'off' | 'polite' | 'assertive';
}

export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  {
    tone = 'accent',
    sticky,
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
  const t = (tone ?? 'accent') as BannerTone;
  return (
    <div
      ref={ref}
      role={live === 'assertive' ? 'alert' : 'status'}
      // `role="status"` carries an implicit `aria-live="polite"`, so to truly
      // suppress announcements we must set an explicit `aria-live="off"` —
      // omitting the attribute would leave the polite live region active.
      aria-live={live === 'off' ? 'off' : live}
      className={cn(bannerStyles({ tone, sticky }), className)}
      {...props}
    >
      <span aria-hidden className="leading-none">
        {icon ?? (t === 'accent' ? '✦' : <Glyph icon={defaultGlyph[t]} size={14} />)}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="ms-auto">{action}</div>}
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

Banner.displayName = 'Banner';
