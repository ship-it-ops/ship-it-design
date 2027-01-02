'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { prev as prevGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { FLIP_IN_RTL } from '../../utils/direction';
import { TextLink, type TextLinkProps } from '../TextLink';

export interface BackLinkProps extends Omit<
  TextLinkProps,
  'variant' | 'external' | 'externalLabel'
> {
  /**
   * Icon shown before the words, hidden from assistive technology. Defaults to
   * an arrow pointing to the start side: left, or right in a right-to-left
   * page. An icon given here is drawn as it is, not mirrored.
   */
  icon?: ReactNode;
}

/**
 * A quiet link back to a parent page, such as "Back to projects", with a
 * leading arrow. The children are the words; it adds none of its own, so the
 * link is named by them alone.
 */
export const BackLink = forwardRef<HTMLAnchorElement, BackLinkProps>(function BackLink(
  { icon = <Glyph icon={prevGlyph} className={FLIP_IN_RTL} />, className, children, ...props },
  ref,
) {
  return (
    <TextLink
      ref={ref}
      variant="muted"
      className={cn(
        'text-body-sm inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] items-center gap-1',
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex shrink-0">
        {icon}
      </span>
      {children}
    </TextLink>
  );
});

BackLink.displayName = 'BackLink';
