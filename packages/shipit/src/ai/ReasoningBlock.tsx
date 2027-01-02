'use client';

import { useControllableState } from '@ship-it-ui/ui';
import { cn } from '@ship-it-ui/ui';
import { Children, forwardRef, type HTMLAttributes, type ReactNode } from 'react';

/**
 * ReasoningBlock — collapsible "Reasoning · N steps · 1.8s" disclosure. Shows
 * the chain-of-thought / step trace expanded or collapsed. Pass `<ReasoningStep>`
 * children for each step.
 */

export interface ReasoningBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** Override the heading label (defaults to `Reasoning · N steps`). */
  label?: ReactNode;
  /** Visible step count when label is auto. Defaults to children length. */
  stepCount?: number;
  /** Visible duration label (e.g., `1.8s`). */
  duration?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const ReasoningBlock = forwardRef<HTMLDivElement, ReasoningBlockProps>(
  function ReasoningBlock(
    {
      label,
      stepCount,
      duration,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const [open, setOpen] = useControllableState<boolean>({
      value: openProp,
      defaultValue: defaultOpen,
      onChange: onOpenChange,
    });

    const inferredCount = stepCount ?? Children.count(children);
    const heading = label ?? `Reasoning · ${inferredCount} step${inferredCount === 1 ? '' : 's'}`;

    return (
      <div
        ref={ref}
        className={cn('border-border bg-panel-2 overflow-hidden rounded-md border', className)}
        {...props}
      >
        {/* The frame hides its overflow, so the header draws its focus ring (and
            its forced-colours outline) inside its own box. */}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="focus-visible:ring-focus-ring flex w-full cursor-pointer items-center gap-[10px] border-0 bg-transparent px-[14px] py-[10px] text-start outline-none focus-visible:ring-[3px] focus-visible:-outline-offset-2 focus-visible:ring-inset"
        >
          <span
            aria-hidden
            className="text-text-dim scale-x-[var(--ship-dir,1)] font-mono text-[11px]"
          >
            {open ? '▾' : '▸'}
          </span>
          <span className="text-body-sm font-medium">{heading}</span>
          {duration != null && (
            <span className="text-text-dim text-eyebrow ms-auto font-mono">{duration}</span>
          )}
        </button>
        {open && (
          <div className="border-border text-text-muted text-caption border-t px-[14px] py-[10px] ps-9 leading-[1.7]">
            {children}
          </div>
        )}
      </div>
    );
  },
);

ReasoningBlock.displayName = 'ReasoningBlock';

export interface ReasoningStepProps extends HTMLAttributes<HTMLDivElement> {
  /** 1-indexed step number. Renders accent-colored before the body. */
  step: number;
}

export const ReasoningStep = forwardRef<HTMLDivElement, ReasoningStepProps>(function ReasoningStep(
  { step, className, children, ...props },
  ref,
) {
  return (
    <div ref={ref} className={cn('mb-[2px] last:mb-0', className)} {...props}>
      <span className="text-accent-text me-[6px] font-mono">{step}.</span>
      {children}
    </div>
  );
});

ReasoningStep.displayName = 'ReasoningStep';
