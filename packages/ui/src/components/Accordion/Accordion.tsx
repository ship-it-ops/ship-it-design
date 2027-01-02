'use client';

import * as RadixAccordion from '@radix-ui/react-accordion';
import { DynamicIconGlyph } from '@ship-it-ui/icons';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { caretDown as caretDownGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, type ReactElement, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { useDirection } from '../DirectionProvider';

/**
 * Accordion — collapsible sections. Built on Radix Accordion.
 *
 * Use `type='single'` for one-open-at-a-time (FAQ pages); `'multiple'` when
 * sections are independent (filter groups, listing detail panels).
 */

export type AccordionProps = (
  | RadixAccordion.AccordionSingleProps
  | RadixAccordion.AccordionMultipleProps
) & { children?: ReactNode };

export const Accordion = forwardRef<HTMLDivElement, AccordionProps>(function Accordion(
  { className, dir, ...props },
  ref,
) {
  const direction = useDirection(dir);
  return (
    <RadixAccordion.Root
      ref={ref}
      className={cn('divide-border border-border divide-y border-t border-b', className)}
      {...(props as RadixAccordion.AccordionSingleProps)}
      dir={direction}
    />
  );
});
Accordion.displayName = 'Accordion';

export type AccordionItemProps = RadixAccordion.AccordionItemProps;

export const AccordionItem = forwardRef<HTMLDivElement, AccordionItemProps>(function AccordionItem(
  { className, ...props },
  ref,
) {
  return <RadixAccordion.Item ref={ref} className={cn(className)} {...props} />;
});
AccordionItem.displayName = 'AccordionItem';

export interface AccordionTriggerProps extends Omit<
  RadixAccordion.AccordionTriggerProps,
  'asChild'
> {
  /**
   * Optional icon before the trigger label: a name from `@ship-it-ui/icons`, or an
   * element of your own. An element keeps its own size and is hidden from screen
   * readers. Names are drawn at 16px, so give an element the same.
   */
  leadingIcon?: string | ReactElement;
}

export const AccordionTrigger = forwardRef<HTMLButtonElement, AccordionTriggerProps>(
  function AccordionTrigger({ children, leadingIcon, className, ...props }, ref) {
    return (
      <RadixAccordion.Header className="flex">
        <RadixAccordion.Trigger
          ref={ref}
          className={cn(
            'group text-text hover:text-accent-text text-title-sm flex flex-1 cursor-pointer items-center gap-3 py-3 text-start font-medium',
            'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
            'transition-colors duration-(--duration-micro)',
            className,
          )}
          {...props}
        >
          {typeof leadingIcon === 'string'
            ? leadingIcon && (
                <DynamicIconGlyph name={leadingIcon} size={16} className="text-text-dim shrink-0" />
              )
            : leadingIcon && (
                <span aria-hidden className="text-text-dim inline-flex shrink-0">
                  {leadingIcon}
                </span>
              )}
          <span className="flex-1">{children}</span>
          <Glyph
            icon={caretDownGlyph}
            size={16}
            className="text-text-dim shrink-0 transition-transform duration-(--duration-micro) group-data-[state=open]:rotate-180"
          />
        </RadixAccordion.Trigger>
      </RadixAccordion.Header>
    );
  },
);
AccordionTrigger.displayName = 'AccordionTrigger';

export type AccordionContentProps = RadixAccordion.AccordionContentProps;

export const AccordionContent = forwardRef<HTMLDivElement, AccordionContentProps>(
  function AccordionContent({ className, children, ...props }, ref) {
    return (
      <RadixAccordion.Content
        ref={ref}
        className={cn(
          'text-text-dim text-body overflow-hidden leading-relaxed',
          'data-[state=closed]:animate-[accordion-up_160ms_var(--easing-out)] data-[state=open]:animate-[accordion-down_160ms_var(--easing-out)]',
          className,
        )}
        {...props}
      >
        <div className="pb-3">{children}</div>
      </RadixAccordion.Content>
    );
  },
);
AccordionContent.displayName = 'AccordionContent';
