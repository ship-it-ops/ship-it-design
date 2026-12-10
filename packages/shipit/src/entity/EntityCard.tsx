'use client';

import { DynamicIconGlyph } from '@ship-it-ui/icons';
import { cn } from '@ship-it-ui/ui';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { EntityBadge } from './EntityBadge';
import { getEntityTypeMeta, type EntityType } from './types';

/**
 * EntityCard — display card for a graph entity. Plate (icon + tinted bg),
 * title, optional subtitle / description, and an optional stats grid.
 *
 * Stats render in a 2- or 3-column grid below the description; pass `[]` (or
 * omit) to skip them.
 */

export interface EntityStat {
  label: ReactNode;
  value: ReactNode;
  /** Tone for the value text — defaults to plain `text-text`. */
  tone?: 'accent' | 'ok' | 'warn' | 'err' | 'muted';
}

export interface EntityCardProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  type: EntityType;
  title: ReactNode;
  /** Subtitle line — typically owner / scope. */
  subtitle?: ReactNode;
  /** Body description. */
  description?: ReactNode;
  /** Stat tiles. Up to 6 fit comfortably across one row. */
  stats?: ReadonlyArray<EntityStat>;
  /** Right-side actions (buttons). */
  actions?: ReactNode;
  /** Override the leading glyph. */
  glyph?: ReactNode;
}

const statToneClass = {
  accent: 'text-accent-text',
  ok: 'text-ok',
  warn: 'text-warn',
  err: 'text-err',
  muted: 'text-text-muted',
} as const;

export const EntityCard = forwardRef<HTMLDivElement, EntityCardProps>(function EntityCard(
  { type, title, subtitle, description, stats, actions, glyph, className, ...props },
  ref,
) {
  const meta = getEntityTypeMeta(type);
  return (
    <div
      ref={ref}
      data-entity-type={type}
      className={cn(
        'rounded-base border-border bg-panel flex flex-col gap-3 border p-5',
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            'rounded-base grid h-12 w-12 shrink-0 place-items-center text-[20px]',
            meta.toneBg,
            meta.toneClass,
          )}
        >
          {glyph ?? <DynamicIconGlyph name={meta.iconName} size={20} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <EntityBadge type={type} size="sm" />
            {subtitle && <span className="text-text-dim font-mono text-[11px]">{subtitle}</span>}
          </div>
          <div className="mt-1 truncate font-mono text-[18px] font-medium tracking-tight">
            {title}
          </div>
          {description && (
            <div className="text-text-muted mt-1 text-[13px] leading-[1.5]">{description}</div>
          )}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      {stats && stats.length > 0 && (
        <div
          className="divide-border border-border bg-panel-2 grid divide-x rounded-md border"
          style={{ gridTemplateColumns: `repeat(${Math.min(stats.length, 6)}, 1fr)` }}
        >
          {stats.map((stat, i) => (
            <div key={i} className="px-4 py-3">
              <div className="text-text-dim font-mono text-[10px] tracking-[1.3px] uppercase">
                {stat.label}
              </div>
              <div
                className={cn(
                  'mt-1 text-[16px] font-medium tracking-tight',
                  stat.tone ? statToneClass[stat.tone] : 'text-text',
                )}
              >
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

EntityCard.displayName = 'EntityCard';
