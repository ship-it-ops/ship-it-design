'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '../../utils/cn';
import { FIELD_SIZE_CLASSES, type FieldSize } from '../../utils/field-size';
import { useFieldControl } from '../Field';

import { focusInputOnBoxPress } from './Input';

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /**
   * Keyboard shortcut hint shown at the end edge (the right in a left-to-right
   * page). Defaults to `⌘K`, or to none with `density="touch"`; `''` hides it.
   * It is only a hint: the field does not listen for the key.
   */
  shortcut?: string;
  /** Pixel width or any CSS length. Defaults to `360px`. */
  width?: number | string;
  /**
   * The field's height, side padding, text size and corners: those of a `Select`
   * or an `Input` of the same `size`. Without it the field has the sizes of a
   * search field, 36px high at comfortable density. The native `size` attribute,
   * a number, is not available; use `width`.
   */
  size?: FieldSize;
  /**
   * Sets `data-density` on the wrapper. Without it the field's sizes follow the
   * nearest `data-density` scope. `'touch'` also makes the field full width and
   * removes the kbd shortcut by default (consumers can still pass `shortcut`
   * explicitly).
   */
  density?: 'comfortable' | 'touch';
}

/**
 * The hero search field — taller than a regular Input, with a leading magnifying-glass
 * glyph and an optional trailing keyboard-shortcut chip. Used for command bars,
 * topbar search, and entity search.
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    shortcut,
    width,
    size,
    density,
    className,
    style,
    placeholder = 'Search…',
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  const { controlProps, invalid, labelled } = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  });
  // Default the accessible name to the placeholder. WCAG 4.1.2 / 3.3.2
  // require a programmatic name; placeholder alone does not satisfy either
  // criterion. Skipped when a field's label names the input (an `aria-label`
  // would override it) or `aria-labelledby` does. Consumers can still
  // override by passing aria-label.
  const namedElsewhere = labelled || controlProps['aria-labelledby'] !== undefined;
  const placeholderLabel = typeof placeholder === 'string' ? placeholder : 'Search';
  const defaultLabel = namedElsewhere ? undefined : placeholderLabel;
  // Untyped code may still pass the native `size`, a number: it has no classes.
  const sizeClasses = size && FIELD_SIZE_CLASSES[size];
  const isTouch = density === 'touch';
  // Desktop defaults: 360px width, ⌘K shortcut hint.
  // Touch defaults: full width, no kbd hint (irrelevant without a hardware keyboard).
  const resolvedWidth = width ?? (isTouch ? '100%' : 360);
  const resolvedShortcut = shortcut ?? (isTouch ? undefined : '⌘K');
  return (
    // Keyboard and assistive-technology users reach the input itself; the box
    // only passes a pointer press elsewhere in it to the input.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={cn(
        'flex items-center gap-2 font-sans',
        sizeClasses
          ? [sizeClasses, 'rounded-[var(--field-radius)]']
          : 'h-[var(--search-h)] rounded-[var(--search-radius)] px-[var(--search-px)]',
        'bg-panel-2 border focus-within:ring-[3px] focus-within:outline-hidden',
        invalid
          ? 'border-err focus-within:border-err focus-within:ring-err/30'
          : 'border-border focus-within:border-focus-ring focus-within:ring-accent-dim',
        'transition-[border-color,box-shadow] duration-(--duration-micro)',
        className,
      )}
      style={{ width: resolvedWidth, ...style }}
      data-density={density}
      data-interactive=""
      onMouseDown={focusInputOnBoxPress}
    >
      <span className="text-text-dim text-[length:var(--search-glyph)] leading-none" aria-hidden>
        ⌕
      </span>
      <input
        ref={ref}
        type="search"
        placeholder={placeholder}
        aria-label={defaultLabel}
        className={cn(
          'text-text placeholder:text-text-dim min-w-0 flex-1 self-stretch border-none bg-transparent outline-none forced-colors:!outline-none',
          // With a `size` the input inherits the text size of the box.
          !sizeClasses && 'text-[length:var(--search-text)]',
        )}
        {...props}
        {...controlProps}
      />
      {resolvedShortcut && (
        <kbd className="text-text-dim border-border text-eyebrow rounded-xs border px-[6px] py-[2px] font-mono pointer-coarse:hidden">
          {resolvedShortcut}
        </kbd>
      )}
    </div>
  );
});

SearchInput.displayName = 'SearchInput';
