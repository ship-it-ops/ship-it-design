'use client';

import { Heading, cn, type HeadingLevel } from '@ship-it-ui/ui';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

/**
 * FeatureGrid — responsive grid of feature tiles. Each tile shows a glyph,
 * title, body description.
 */

export interface Feature {
  glyph: ReactNode;
  title: ReactNode;
  description: ReactNode;
}

export interface FeatureGridProps extends HTMLAttributes<HTMLDivElement> {
  features: ReadonlyArray<Feature>;
  /** Columns at the largest breakpoint. Default 3. */
  columns?: 2 | 3 | 4;
  /**
   * Heading level for each feature's title. Default `'h3'` — features sit
   * under a section `h2` on most marketing pages.
   */
  featureTitleAs?: HeadingLevel;
}

const colsClass = {
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 lg:grid-cols-4',
} as const;

export const FeatureGrid = forwardRef<HTMLDivElement, FeatureGridProps>(function FeatureGrid(
  { features, columns = 3, featureTitleAs = 'h3', className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn('grid grid-cols-1 gap-3', colsClass[columns], className)}
      {...props}
    >
      {features.map((f, i) => (
        <div key={i} className="rounded-base border-border bg-panel border p-5">
          <div aria-hidden className="text-accent-text mb-3 text-[22px]">
            {f.glyph}
          </div>
          <Heading as={featureTitleAs} className="text-title-sm mb-[6px] font-medium">
            {f.title}
          </Heading>
          <div className="text-text-muted text-body-sm leading-[1.55]">{f.description}</div>
        </div>
      ))}
    </div>
  );
});

FeatureGrid.displayName = 'FeatureGrid';
