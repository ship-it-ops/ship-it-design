'use client';

import * as RadixSlider from '@radix-ui/react-slider';
import { forwardRef, useCallback, useState } from 'react';

import { cn } from '../../utils/cn';
import { useDirection } from '../DirectionProvider';

export interface SliderProps extends Omit<
  RadixSlider.SliderProps,
  'asChild' | 'value' | 'defaultValue' | 'onValueChange'
> {
  /** Show the numeric value after the track (on its right in a left-to-right page). */
  showValue?: boolean;
  /** Pixel width or any CSS length. Defaults to `240`. */
  width?: number | string;
  /**
   * Per-thumb accessible names for multi-thumb (range) sliders. The label at
   * each index is forwarded to the corresponding `<RadixSlider.Thumb>`. When
   * omitted, every thumb falls back to `aria-label`/`aria-labelledby` (or the
   * literal `'Value'` when neither is provided).
   */
  thumbLabels?: ReadonlyArray<string>;
  /**
   * Controlled value. Accepts a scalar for single-thumb sliders or an array
   * for multi-thumb (range) sliders. The shape passed in mirrors the shape
   * passed back to `onValueChange`.
   */
  value?: number | number[];
  /** Uncontrolled initial value. Same scalar/array semantics as `value`. */
  defaultValue?: number | number[];
  /**
   * Fires when the value changes. The argument shape mirrors the input shape:
   * if `value`/`defaultValue` is a scalar, `next` is a scalar; if it's an
   * array, `next` is an array.
   */
  onValueChange?: (next: number | number[]) => void;
}

/**
 * Range slider. Built on Radix Slider for keyboard support (arrow keys nudge,
 * Page Up/Down jumps, Home/End snap to extremes).
 *
 * Pass `aria-label` / `aria-labelledby` to name a single-thumb slider; pass
 * `thumbLabels` to name each thumb in a multi-thumb (range) slider.
 */
export const Slider = forwardRef<HTMLSpanElement, SliderProps>(function Slider(
  {
    showValue,
    width = 240,
    className,
    value,
    defaultValue,
    onValueChange,
    thumbLabels,
    dir,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...restProps
  },
  ref,
) {
  const direction = useDirection(dir);

  // JSX accepts a `data-*` attribute that the props type does not declare. A
  // caller's `data-interactive` goes to the outermost element, in place of the
  // slider's own mark below; the rest of the props go to the slider root.
  const { 'data-interactive': interactiveMark = '', ...props } = restProps as typeof restProps & {
    'data-interactive'?: string | boolean;
  };

  // Radix Slider's value is always an array; we accept either form for ergonomics.
  const arrValue = Array.isArray(value)
    ? value
    : value !== undefined
      ? [value as unknown as number]
      : undefined;
  const arrDefault = Array.isArray(defaultValue)
    ? defaultValue
    : defaultValue !== undefined
      ? [defaultValue as unknown as number]
      : undefined;

  // Uncontrolled tracking so `showValue` follows the thumb as it's dragged.
  // Without this, `display` is computed once from `defaultValue` and Radix's
  // own internal state drifts away from what we render. We deliberately do
  // not useEffect-sync from `arrValue` — that allocates a fresh array per
  // render and would re-fire on every render, causing an infinite loop.
  // Instead we read `arrValue` directly in controlled mode and only fall
  // back to local state when uncontrolled.
  const isControlled = arrValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<number[] | undefined>(arrDefault);
  const currentValue = isControlled ? arrValue : uncontrolledValue;

  // Per-render snapshot of the prop shape — drives whether `onValueChange`
  // reports a scalar or an array. With both `value` and `defaultValue`
  // undefined this is `false` (matches Radix's native array shape). The
  // variable describes *this render*, not a stable identity: if a consumer
  // later supplies a scalar `value`, the callback shape switches on the
  // next render to match.
  const wasScalar = !Array.isArray(value ?? defaultValue) && (value ?? defaultValue) !== undefined;
  const handleValueChange = useCallback(
    (next: number[]) => {
      if (!isControlled) setUncontrolledValue(next);
      if (onValueChange) {
        onValueChange(wasScalar ? (next[0] ?? 0) : next);
      }
    },
    [isControlled, onValueChange, wasScalar],
  );

  const display = currentValue?.[0] ?? props.min ?? 0;

  // Determine how many thumbs to render. Radix derives the count from the
  // value/defaultValue array length; mirror that here so we can render one
  // Thumb per slot with its own per-thumb name.
  const thumbCount = (arrValue ?? arrDefault)?.length ?? 1;

  return (
    <span
      ref={ref}
      // A click anywhere on the slider, its track and the value text beside it
      // included, is the slider's: a clickable card or a linked table row
      // around it leaves it alone.
      data-interactive={interactiveMark}
      className={cn('inline-flex items-center gap-[10px]', className)}
      style={{ width }}
    >
      <RadixSlider.Root
        value={arrValue}
        defaultValue={arrDefault}
        onValueChange={handleValueChange}
        className="relative flex h-4 flex-1 touch-none items-center select-none"
        {...props}
        dir={direction}
      >
        <RadixSlider.Track className="bg-panel-2 relative h-1 grow rounded-full">
          <RadixSlider.Range className="bg-primary absolute h-full rounded-full" />
        </RadixSlider.Track>
        {Array.from({ length: thumbCount }, (_, i) => {
          const perThumb = thumbLabels?.[i];
          // aria-labelledby wins when there's no per-thumb override.
          const thumbAriaLabel = perThumb ?? (ariaLabelledBy ? undefined : (ariaLabel ?? 'Value'));
          return (
            <RadixSlider.Thumb
              key={i}
              className={cn(
                'bg-text border-primary block h-[14px] w-[14px] rounded-full border-2 shadow',
                'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
                'cursor-grab active:cursor-grabbing',
              )}
              aria-label={thumbAriaLabel}
              aria-labelledby={perThumb ? undefined : ariaLabelledBy}
            />
          );
        })}
      </RadixSlider.Root>
      {showValue && (
        <span className="text-text-muted text-mono min-w-[28px] text-end font-mono">{display}</span>
      )}
    </span>
  );
});

Slider.displayName = 'Slider';
