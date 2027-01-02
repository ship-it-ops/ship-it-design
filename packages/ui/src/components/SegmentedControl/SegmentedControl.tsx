'use client';

import * as RadixRadio from '@radix-ui/react-radio-group';
import { DynamicIconGlyph } from '@ship-it-ui/icons';
import { forwardRef, type ReactElement, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { useDirection } from '../DirectionProvider';
import { useFieldControl } from '../Field';

/**
 * SegmentedControl — pill-styled radio group for filtering the current view's
 * data (Daily / Weekly / Monthly rates, Map / List view). Distinct from
 * `Tabs`, which changes navigational context. Inside a `Field` given `group`,
 * it is named by the field's label and described by its hint and error.
 */

export interface SegmentedControlOption {
  /** Stable identifier. */
  value: string;
  /** Visible label. */
  label: ReactNode;
  /**
   * Optional leading icon: a name from `@ship-it-ui/icons`, or an element of your own.
   * An element keeps its own size and is hidden from screen readers. Names are drawn at
   * 12px in the `sm` control and 14px in `md`, so give an element the same.
   */
  icon?: string | ReactElement;
  /** When true, this option is disabled. */
  disabled?: boolean;
}

export interface SegmentedControlProps extends Omit<
  RadixRadio.RadioGroupProps,
  'orientation' | 'children'
> {
  /** Options to render. */
  options: ReadonlyArray<SegmentedControlOption>;
  /** Visual size. Default `md`. */
  size?: 'sm' | 'md';
  /** When true, stretches to fill the parent. */
  fullWidth?: boolean;
}

const sizeClasses = {
  sm: 'h-7 text-body-sm p-0.5',
  md: 'h-9 text-body p-1',
} as const;

const itemSizeClasses = {
  sm: 'px-2.5 gap-1',
  md: 'px-3 gap-1.5',
} as const;

export const SegmentedControl = forwardRef<HTMLDivElement, SegmentedControlProps>(
  function SegmentedControl(
    {
      options,
      size = 'md',
      fullWidth = false,
      className,
      id,
      dir,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      ...props
    },
    ref,
  ) {
    const direction = useDirection(dir);
    const { controlProps } = useFieldControl(
      {
        id,
        'aria-describedby': ariaDescribedBy,
        'aria-invalid': ariaInvalid,
        'aria-required': ariaRequired,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledBy,
      },
      'group',
    );
    return (
      <RadixRadio.Root
        ref={ref}
        orientation="horizontal"
        className={cn(
          'bg-panel-2 border-border inline-flex min-h-fit rounded-md border',
          // Radix shifts the native input it renders in a form by its own width, to
          // pull it back over the option before it. In this flex box the input starts at
          // the start edge already, and the shift would put it outside the box.
          '[&>input]:transform-none!',
          sizeClasses[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
        {...controlProps}
        dir={direction}
      >
        {options.map((opt) => (
          <RadixRadio.Item
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
            className={cn(
              'relative inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] flex-1 cursor-pointer items-center justify-center rounded-sm font-medium whitespace-nowrap',
              'text-text-dim data-[state=checked]:text-text',
              'data-[state=checked]:bg-panel data-[state=checked]:shadow-sm',
              // Forced colours drop the background and the shadow above, so the
              // checked item takes the system highlight colours and keeps them.
              'forced-colors:data-[state=checked]:bg-[Highlight] forced-colors:data-[state=checked]:text-[HighlightText] forced-colors:data-[state=checked]:forced-color-adjust-none',
              // The ring is a box-shadow, which forced colours drop too; there
              // `outline-hidden` draws a transparent outline, which the browser
              // repaints visibly on an unchecked item. The checked item opts out
              // of forced colours above, so its outline would stay transparent:
              // it takes CanvasText. Arrow keys check the item they focus, so
              // focus is usually on the checked item.
              'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px] focus-visible:outline-hidden',
              'forced-colors:data-[state=checked]:focus-visible:outline-[CanvasText]',
              // In forced colours the focus outline appears at once instead of fading in.
              'transition-colors duration-(--duration-micro) forced-colors:transition-none',
              'disabled:cursor-not-allowed disabled:opacity-40',
              itemSizeClasses[size],
            )}
          >
            {typeof opt.icon === 'string'
              ? opt.icon && <DynamicIconGlyph name={opt.icon} size={size === 'sm' ? 12 : 14} />
              : opt.icon && (
                  <span aria-hidden className="inline-flex shrink-0">
                    {opt.icon}
                  </span>
                )}
            <span>{opt.label}</span>
          </RadixRadio.Item>
        ))}
      </RadixRadio.Root>
    );
  },
);

SegmentedControl.displayName = 'SegmentedControl';
