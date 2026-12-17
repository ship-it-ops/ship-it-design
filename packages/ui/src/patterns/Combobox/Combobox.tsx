'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type AriaAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { useKeyboardList } from '../../hooks/useKeyboardList';
import { useOutsideClick } from '../../hooks/useOutsideClick';
import { cn } from '../../utils/cn';

/**
 * Combobox — text input with an attached, type-to-filter listbox. Implements
 * the WAI-ARIA combobox pattern (input owns focus; listbox is referenced via
 * aria-controls; highlighted option via aria-activedescendant).
 *
 * Selection (`value`) and the visible query are separate state. Selecting an
 * option syncs the query to the option's label so the user sees what was
 * picked; subsequent typing reopens the list, re-filters and clears the
 * selection.
 *
 * Keys reach the list only while it is open. On a closed list ArrowDown opens
 * it on the first option and ArrowUp on the last, and every other key keeps its
 * native behaviour in the input (Home/End move the caret, Enter submits an
 * enclosing form).
 *
 * As a plain child of a `Field`, the input binds to it: the field's label
 * names it, its hint and error describe it, and it is marked invalid and
 * required from the field. Its own `id` and ARIA props win.
 */

export type ComboboxOption =
  | string
  | {
      value: string;
      label?: ReactNode;
      description?: ReactNode;
      /** Disable selection without removing the option from the list. */
      disabled?: boolean;
    };

export interface ComboboxProps {
  /** Available options. Strings are normalized to `{ value, label: value }`. */
  options: ReadonlyArray<ComboboxOption>;
  /** Controlled selected option value. */
  value?: string;
  /** Default selected value (uncontrolled). */
  defaultValue?: string;
  /** Fires with the option's `value` when a selection is committed. */
  onValueChange?: (value: string) => void;
  /** Controlled query. */
  query?: string;
  /** Default query (uncontrolled). */
  defaultQuery?: string;
  /** Fires whenever the query changes. */
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  /** Custom matcher. Default: case-insensitive substring on label/description. */
  filter?: (option: NormalizedOption, query: string) => boolean;
  /** Empty-state node rendered when filtering yields nothing. */
  emptyState?: ReactNode;
  /** Pixel or CSS width of the wrapper. Default 260. */
  width?: number | string;
  disabled?: boolean;
  /**
   * Name under which the chosen option's value is submitted with a form; the
   * typed text is not submitted.
   */
  name?: string;
  id?: string;
  'aria-label'?: string;
  /**
   * ID of an element labelling the input. Also names the listbox, in place of
   * its fallback name.
   */
  'aria-labelledby'?: string;
  /** IDs of the elements describing the input, such as a `Field`'s hint or error. */
  'aria-describedby'?: string;
  /**
   * Marks the input's value as invalid, as a `Field` with an error does, and
   * draws its border in the error colour.
   */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  /**
   * Options are still arriving, for example from a request. While the list is
   * open it shows a row with `loadingText` in place of the empty state; options
   * already given still show. While the list is open the loading text is also
   * announced through a visually hidden status region.
   */
  loading?: boolean;
  /**
   * Text shown in the list while `loading`. Default `'Loading…'`. When it is
   * not a string, "Loading" is announced instead.
   */
  loadingText?: ReactNode;
}

export interface NormalizedOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  searchText: string;
  disabled?: boolean;
}

function normalize(option: ComboboxOption): NormalizedOption {
  if (typeof option === 'string') {
    return { value: option, label: option, searchText: option.toLowerCase() };
  }
  const labelString =
    typeof option.label === 'string'
      ? option.label
      : typeof option.label === 'undefined'
        ? option.value
        : '';
  const descriptionString = typeof option.description === 'string' ? option.description : '';
  return {
    value: option.value,
    label: option.label ?? option.value,
    description: option.description,
    searchText: `${labelString} ${descriptionString}`.toLowerCase(),
    disabled: option.disabled,
  };
}

const defaultFilter = (option: NormalizedOption, query: string) =>
  option.searchText.includes(query.toLowerCase());

/** The key is part of text an input method is composing, tested as Radix's layers do. */
const isComposing = (event: globalThis.KeyboardEvent) => event.isComposing || event.keyCode === 229;

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  {
    options,
    value: valueProp,
    defaultValue,
    onValueChange,
    query: queryProp,
    defaultQuery,
    onQueryChange,
    placeholder,
    filter = defaultFilter,
    emptyState,
    width = 260,
    disabled,
    name,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    loading = false,
    loadingText = 'Loading…',
  },
  ref,
) {
  const reactId = useId();
  const listboxId = `${id ?? reactId}-listbox`;
  const { controlProps, invalid } = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  });
  const inputId = controlProps.id ?? `${reactId}-input`;

  const normalized = useMemo(() => options.map(normalize), [options]);

  const [value, setValue] = useControllableState<string>({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  const initialQuery = useMemo(() => {
    if (defaultQuery !== undefined) return defaultQuery;
    if (defaultValue !== undefined) {
      const opt = normalized.find((o) => o.value === defaultValue);
      if (opt && typeof opt.label === 'string') return opt.label;
    }
    return '';
  }, [defaultQuery, defaultValue, normalized]);

  const [query, setQuery] = useControllableState<string>({
    value: queryProp,
    defaultValue: initialQuery,
    onChange: onQueryChange,
  });

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useOutsideClick(wrapperRef, () => setOpen(false));

  // A Dialog or Drawer closes on an Escape it catches on `document` in the
  // capture phase, before the input's own key handler runs, unless the key is
  // already handled. While the list is open, Escape is caught first on the
  // wrapper's `window`: it closes the list and is marked handled, so the
  // overlay stays. The event's path, not its target, says whether it came from
  // inside: a shadow root retargets the event to its host. An Escape typed
  // while an input method composes text only cancels the composition.
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!open || !wrapper) return;
    const view = wrapper.ownerDocument.defaultView ?? window;
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || isComposing(event)) return;
      if (!event.composedPath().includes(wrapper)) return;
      event.preventDefault();
      setOpen(false);
    };
    view.addEventListener('keydown', closeOnEscape, { capture: true });
    return () => view.removeEventListener('keydown', closeOnEscape, { capture: true });
  }, [open]);

  const filtered = useMemo(
    () => (query ? normalized.filter((o) => filter(o, query)) : normalized),
    [normalized, query, filter],
  );

  const { cursor, setCursor, onKeyDown } = useKeyboardList({
    count: filtered.length,
    defaultCursor: 0,
    onSelect: (i) => {
      const item = filtered[i];
      if (item && !item.disabled) commit(item);
    },
  });

  useEffect(() => {
    setCursor(0);
  }, [query, setCursor]);

  function commit(option: NormalizedOption) {
    setValue(option.value);
    if (typeof option.label === 'string') setQuery(option.label);
    setOpen(false);
  }

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (!isComposing(event.nativeEvent)) setOpen(false);
      return;
    }
    if (!open) {
      // A closed list takes no keys, so Home/End move the caret and Enter is
      // left to the browser (it submits an enclosing form). ArrowDown opens the
      // list on its first option and ArrowUp on its last, as the WAI-ARIA
      // combobox pattern has it, wherever the highlight was when it closed.
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor(event.key === 'ArrowUp' ? Math.max(0, filtered.length - 1) : 0);
        setOpen(true);
      }
      return;
    }
    onKeyDown(event);
  };

  const loadingAnnouncement = typeof loadingText === 'string' ? loadingText : 'Loading';
  const rowClass = 'text-text-dim text-body-sm px-2 py-3 text-center';

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    if (wrapperRef.current && !wrapperRef.current.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative" style={{ width }}>
      <input
        ref={ref}
        {...controlProps}
        id={inputId}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={
          open && filtered.length > 0 ? `${listboxId}-option-${cursor}` : undefined
        }
        disabled={disabled}
        placeholder={placeholder}
        value={query ?? ''}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          if (value !== undefined) setValue('');
        }}
        onFocus={() => setOpen(true)}
        onBlur={handleBlur}
        onKeyDown={handleKey}
        className={cn(
          'bg-panel text-text text-body block w-full rounded-md border px-3 py-2 outline-none',
          'transition-[border,box-shadow] duration-(--duration-micro)',
          'placeholder:text-text-dim',
          'focus-visible:ring-[3px]',
          invalid
            ? 'border-err focus-visible:border-err focus-visible:ring-err/30'
            : 'border-border focus-visible:border-focus-ring focus-visible:ring-accent-dim',
          'disabled:cursor-not-allowed disabled:opacity-40',
        )}
      />
      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? 'Suggestions')}
          className={cn(
            'z-dropdown absolute top-full right-0 left-0 mt-1 max-h-[220px] overflow-auto',
            'border-border bg-panel rounded-md border p-1 shadow-lg',
          )}
        >
          {filtered.length === 0 && !loading ? (
            <li className={rowClass} role="presentation">
              {emptyState ?? 'No matches'}
            </li>
          ) : (
            filtered.map((option, i) => {
              const isActive = i === cursor;
              return (
                <li
                  key={option.value}
                  id={`${listboxId}-option-${i}`}
                  role="option"
                  aria-selected={isActive}
                  aria-disabled={option.disabled || undefined}
                  onMouseEnter={() => setCursor(i)}
                  onMouseDown={(e) => {
                    e.preventDefault(); // keep focus on input
                    if (!option.disabled) commit(option);
                  }}
                  className={cn(
                    'text-text text-body-sm cursor-pointer rounded-sm px-[10px] py-2',
                    // The background alone is too faint to see, so a ring in the
                    // focus colour, drawn inside the option, marks it too. Forced
                    // colours drop both; there `outline-hidden` draws an outline
                    // the browser repaints visibly, kept inside the scrolling
                    // list by the offset.
                    isActive &&
                      'bg-accent-dim text-accent-text ring-focus-ring ring-2 outline-hidden -outline-offset-2 ring-inset',
                    option.disabled && 'pointer-events-none opacity-40',
                  )}
                >
                  <div>{option.label}</div>
                  {option.description && (
                    <div className="text-text-dim text-caption">{option.description}</div>
                  )}
                </li>
              );
            })
          )}
          {loading && (
            <li className={rowClass} role="presentation">
              {loadingText}
            </li>
          )}
        </ul>
      )}
      {/* Mounted for the Combobox's lifetime so the loading text is announced
          when it arrives; the row above is presentational and not announced.
          It holds the text only while the list is open, so options that load
          as the page mounts are not announced to someone nowhere near them. */}
      <span role="status" className="sr-only">
        {loading && open ? loadingAnnouncement : null}
      </span>
      {name && <input type="hidden" name={name} value={value ?? ''} readOnly />}
    </div>
  );
});

Combobox.displayName = 'Combobox';
