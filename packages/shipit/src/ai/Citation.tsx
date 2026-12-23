'use client';

import { cn } from '@ship-it-ui/ui';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

/**
 * Citation — superscript-style numbered chip + source label, used in answer
 * bodies to point back to the document/line that supports the claim.
 *
 * Pass `inline` for the inline superscript variant (rendered next to the
 * referenced text). The default block variant lives below the answer with a
 * source preview.
 */

const SUPERSCRIPTS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)] ?? d)
    .join('');
}

export interface CitationProps extends HTMLAttributes<HTMLElement> {
  /** Citation number (1-indexed). */
  index: number;
  /** Source label — e.g., `runbook-oncall.md:L42`. */
  source?: ReactNode;
  /** Connector / origin line — e.g., `notion · updated 2d ago`. */
  meta?: ReactNode;
  /** Inline superscript variant (renders the number only, no source row). */
  inline?: boolean;
}

export const Citation = forwardRef<HTMLElement, CitationProps>(function Citation(
  { index, source, meta, inline, className, ...props },
  ref,
) {
  if (inline) {
    return (
      <sup
        ref={ref}
        aria-label={
          typeof source === 'string' ? `Citation ${index}: ${source}` : `Citation ${index}`
        }
        className={cn('text-accent-text text-eyebrow ml-[2px] font-mono', className)}
        {...props}
      >
        {toSuperscript(index)}
      </sup>
    );
  }
  return (
    <span ref={ref} className={cn('inline-flex items-center gap-2', className)} {...props}>
      <span
        aria-hidden
        className="bg-accent-dim text-accent-text text-eyebrow rounded-xs px-[6px] py-[2px] font-mono"
      >
        {toSuperscript(index)}
      </span>
      <span className="text-text-muted text-body-sm">
        {source != null && <>from {source}</>}
        {source != null && meta != null && <span className="text-text-dim"> · </span>}
        {meta}
      </span>
    </span>
  );
});

Citation.displayName = 'Citation';
