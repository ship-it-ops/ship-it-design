'use client';

import { useFocusScopeBranch } from '@radix-ui/react-focus-scope';
import * as Popper from '@radix-ui/react-popper';
import { IconGlyph } from '@ship-it-ui/icons';
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type AriaAttributes,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { isComposing, useEscapeWithin } from '../../hooks/useEscapeWithin';
import { useKeyboardList } from '../../hooks/useKeyboardList';
import { cn } from '../../utils/cn';
import { isQuietFocus } from '../../utils/quiet-focus';
import { scrollTopToReveal } from '../../utils/reveal-in-scroller';

/**
 * Combobox — text input with an attached, type-to-filter listbox. Implements
 * the WAI-ARIA combobox pattern (input owns focus; listbox is referenced via
 * aria-controls; highlighted option via aria-activedescendant).
 *
 * Selection (`value`) and the search text (`query`) are separate state. The box
 * shows the selected option's label unless the user is typing a search. Typing
 * opens and filters the list but does not change the selection; emptying the
 * box clears it (`onValueChange('')`). Escape, a press outside or leaving the
 * box puts the label back, also when `options` no longer hold the selected
 * option. A selection that never had a label to show, as text, could not be put
 * back, so typing clears it. After a pick `query` is `''`. In controlled use
 * pass `''`, not `undefined`, for "nothing selected".
 *
 * Focus, a click, typing, ArrowDown and ArrowUp open the list. While the label
 * is shown it opens with the selected option highlighted; otherwise ArrowUp
 * opens it on the last option and the rest on the first. A click also selects
 * the shown label, so typing replaces it.
 *
 * Keys reach the list only while it is open, and Enter then never submits an
 * enclosing form. On a closed list every key but ArrowDown and ArrowUp keeps its
 * native behaviour in the input (Home/End move the caret, Enter submits an
 * enclosing form).
 *
 * The list is drawn in a layer of its own at the end of `body` (or of the shadow
 * root the box is in), so nothing around the box clips or covers it. It opens
 * under the box, or above it when there is no room, and takes the nearest
 * `data-theme`, `data-density` and `dir` of the box. Focus never moves to it.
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
      /**
       * The text shown in the box when this option is selected, for an option
       * whose `label` is not a string.
       */
      textValue?: string;
      description?: ReactNode;
      /** Disable selection without removing the option from the list. */
      disabled?: boolean;
    };

export interface ComboboxProps {
  /** Available options. Strings are normalized to `{ value, label: value }`. */
  options: ReadonlyArray<ComboboxOption>;
  /**
   * Controlled selected option value. The box shows that option's label unless
   * the user is typing a search. Pass `''`, not `undefined`, for "nothing
   * selected".
   */
  value?: string;
  /** Default selected value (uncontrolled). */
  defaultValue?: string;
  /**
   * Fires with the option's `value` when an option is picked, and with `''`
   * when the user empties the box. Typing a search does not change the
   * selection, so it does not fire this, except with `''` when the selection has
   * no label that the box could show again.
   */
  onValueChange?: (value: string) => void;
  /**
   * Controlled query: the text the user is searching for. The box shows it, and
   * it filters the list, while the user types or when no selected label can be
   * shown. After a pick it is `''`.
   */
  query?: string;
  /** Default query (uncontrolled). */
  defaultQuery?: string;
  /**
   * Fires whenever the query changes: as the user types, and with `''` when a
   * search ends with a label to show, by a pick, Escape, a press outside or
   * leaving the box.
   */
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
  /** The text shown in the box when selected; absent when there is none. */
  text?: string;
  description?: ReactNode;
  searchText: string;
  disabled?: boolean;
}

function normalize(option: ComboboxOption): NormalizedOption {
  if (typeof option === 'string') {
    return { value: option, label: option, text: option, searchText: option.toLowerCase() };
  }
  const labelString =
    typeof option.label === 'string'
      ? option.label
      : typeof option.label === 'undefined'
        ? option.value
        : '';
  const descriptionString = typeof option.description === 'string' ? option.description : '';
  const label = option.label ?? option.value;
  return {
    value: option.value,
    label,
    text: option.textValue ?? (typeof label === 'string' ? label : undefined),
    description: option.description,
    searchText: `${labelString} ${descriptionString}`.toLowerCase(),
    disabled: option.disabled,
  };
}

/**
 * Where an open list is drawn, and the theme, density and direction of the
 * region around the box, each absent when the list inherits it where it is drawn.
 */
interface ListLayer {
  container: Element | ShadowRoot;
  theme?: string;
  density?: string;
  dir?: string;
}

function listLayerFor(wrapper: HTMLElement): ListLayer {
  const root = wrapper.getRootNode();
  const container = root instanceof ShadowRoot ? root : document.body;
  // An attribute on `html` or `body` is not copied: the list inherits from it
  // there, and a copy would set the theme's tokens again on the layer, over any
  // the page overrides on `:root`.
  const fromRegion = (attribute: string) => {
    const region = wrapper.closest(`[${attribute}]`);
    if (!region || region.contains(container)) return undefined;
    return region.getAttribute(attribute) ?? undefined;
  };
  const dir = fromRegion('dir');
  return {
    container,
    theme: fromRegion('data-theme'),
    density: fromRegion('data-density'),
    // `auto` on the list would follow the text of its options, not the region's.
    dir: dir === 'auto' ? getComputedStyle(wrapper).direction : dir,
  };
}

const defaultFilter = (option: NormalizedOption, query: string) =>
  option.searchText.includes(query.toLowerCase());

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

  const [query, setQuery] = useControllableState<string>({
    value: queryProp,
    defaultValue: defaultQuery ?? '',
    onChange: onQueryChange,
  });

  // The user is typing a search, so the box shows `query`, not the selection.
  const [searching, setSearching] = useState(false);
  // The last pick's text, until `value` changes: a controlled `value` may follow
  // the pick only after `options` have dropped the picked option.
  const [picked, setPicked] = useState<{ value: string; text: string } | null>(null);
  // The current value and the last text shown for it, for when `options` no
  // longer hold its option.
  const [shown, setShown] = useState<{ value?: string; text?: string }>({ value });

  const selected = value ? normalized.find((o) => o.value === value) : undefined;
  const selectedText = selected?.text ?? [shown, picked].find((s) => s?.value === value)?.text;
  // Updated during render, so that no frame shows the box without its label.
  // Only strings are compared: a new `options` array alone sets nothing.
  if (shown.value !== value || shown.text !== selectedText) {
    setShown({ value, text: selectedText });
    if (shown.value !== value) setPicked(null);
  }
  const showsSelection = selectedText !== undefined && !searching;
  const filterQuery = showsSelection ? '' : (query ?? '');

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [layer, setLayer] = useState<ListLayer | null>(null);

  // A Dialog or Drawer blocks wheel and touch scrolling outside its content,
  // except in elements registered with it as branches.
  const [layerElement, setLayerElement] = useState<HTMLDivElement | null>(null);
  useFocusScopeBranch(layerElement);

  // Ends a search without a pick: the selection stands and its label returns.
  // With no label to show, the typed text stays.
  const endSearch = () => {
    setOpen(false);
    setSearching(false);
    if (selectedText !== undefined) setQuery('');
  };

  // The list is outside the wrapper, so a press on either is inside. The path
  // is read, not the target, which a shadow root retargets to its host. No
  // dependency list: `endSearch` is a new function on every render.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const path = event.composedPath();
      const isInside = [wrapperRef.current, listRef.current].some((el) => el && path.includes(el));
      if (!isInside) endSearch();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  });

  // A Dialog or Drawer closes on an Escape it catches on `document` in the
  // capture phase, before the input's own key handler runs, unless the key is
  // already handled. While the list is open, `useEscapeWithin` catches Escape
  // first: it closes the list and is marked handled, so the overlay stays.
  useEscapeWithin(wrapperRef, endSearch, open);
  useEscapeWithin(listRef, endSearch, open);

  const filtered = useMemo(
    () => (filterQuery ? normalized.filter((o) => filter(o, filterQuery)) : normalized),
    [normalized, filterQuery, filter],
  );

  const { cursor, setCursor, onKeyDown } = useKeyboardList({
    count: filtered.length,
    defaultCursor: 0,
    onSelect: (i) => {
      const item = filtered[i];
      if (item && !item.disabled) commit(item);
    },
  });

  // A new filter puts the highlight back on the first option. Reset during
  // render: an effect would also run after mount, and undo the highlight of a
  // list that opened because the input was focused as it mounted.
  const [prevFilterQuery, setPrevFilterQuery] = useState(filterQuery);
  if (filterQuery !== prevFilterQuery) {
    setPrevFilterQuery(filterQuery);
    setCursor(0);
  }

  // Every way of opening the list comes through here. It highlights the selected
  // option while its label is shown, and the option at `fallback` otherwise.
  const openList = (fallback = 0, labelShown = showsSelection) => {
    const index = labelShown ? filtered.findIndex((o) => o.value === value) : -1;
    setCursor(index >= 0 ? index : fallback);
    if (wrapperRef.current) setLayer(listLayerFor(wrapperRef.current));
    setOpen(true);
  };

  // Keeps the highlighted option in view. The option is found through the list,
  // as `document.getElementById` finds nothing inside a shadow root.
  const revealActiveOption = useCallback(() => {
    const list = listRef.current;
    const option = list?.children[cursor] as HTMLElement | undefined;
    if (!list || !option) return;
    list.scrollTop = scrollTopToReveal(
      list.scrollTop,
      list.clientHeight,
      option.offsetTop,
      option.offsetHeight,
    );
  }, [cursor]);
  useEffect(() => {
    if (open) revealActiveOption();
  }, [revealActiveOption, open, filterQuery]);

  function commit(option: NormalizedOption) {
    setValue(option.value);
    setPicked(option.text !== undefined ? { value: option.value, text: option.text } : null);
    setSearching(false);
    if (option.text !== undefined) setQuery('');
    setOpen(false);
  }

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      // On an open list `useEscapeWithin` has ended the search and prevented the
      // default; a second call would report the emptied query twice.
      if (!event.defaultPrevented && !isComposing(event.nativeEvent)) endSearch();
      return;
    }
    if (!open) {
      // A closed list takes no keys, so Home/End move the caret and Enter is
      // left to the browser (it submits an enclosing form). With no selection
      // shown, ArrowDown opens the list on its first option and ArrowUp on its
      // last, as the WAI-ARIA combobox pattern has it, wherever the highlight
      // was when it closed.
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        openList(event.key === 'ArrowUp' ? Math.max(0, filtered.length - 1) : 0);
      }
      return;
    }
    // `useKeyboardList` ignores keys while the list has no options, so Enter
    // would submit an enclosing form with text that is not the selection.
    if (event.key === 'Enter') event.preventDefault();
    onKeyDown(event);
  };

  const handleClick = (event: MouseEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (!open) openList();
    // Done here and not on focus, as a browser places the caret after the focus
    // event of a mouse press. A range the user dragged is left alone.
    const input = event.currentTarget;
    if (showsSelection && input.selectionStart === input.selectionEnd) input.select();
  };

  // Chrome collapses a range that is already selected after the click event,
  // where `handleClick` cannot see it. A label that is selected in full stays so.
  const handleMouseUp = (event: MouseEvent<HTMLInputElement>) => {
    const { selectionStart, selectionEnd, value: text } = event.currentTarget;
    if (showsSelection && selectionStart === 0 && selectionEnd === text.length) {
      event.preventDefault();
    }
  };

  const loadingAnnouncement = typeof loadingText === 'string' ? loadingText : 'Loading';
  const rowClass = 'text-text-dim text-body-sm px-2 py-3 text-center';

  const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
    const next = event.relatedTarget as Node | null;
    if (!wrapperRef.current?.contains(next) && !listRef.current?.contains(next)) endSearch();
  };

  return (
    <Popper.Root>
      <Popper.Anchor asChild>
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
            value={showsSelection ? selectedText : (query ?? '')}
            onChange={(e) => {
              const text = e.target.value;
              setQuery(text);
              setSearching(true);
              openList(0, false);
              // Without a label to put back, the box would go on showing the typed
              // text while a form submits the selection.
              if (value && (text === '' || selectedText === undefined)) setValue('');
            }}
            onFocus={(event) => {
              // A closing overlay that gives focus back must not open the list.
              if (!isQuietFocus(event.currentTarget)) openList();
            }}
            onMouseUp={handleMouseUp}
            onClick={handleClick}
            onBlur={handleBlur}
            onKeyDown={handleKey}
            className={cn(
              'peer bg-panel text-text text-body block w-full rounded-md border py-2 ps-3 pe-[32px] outline-none',
              'transition-[border,box-shadow] duration-(--duration-micro)',
              'placeholder:text-text-dim',
              'focus-visible:ring-[3px]',
              invalid
                ? 'border-err focus-visible:border-err focus-visible:ring-err/30'
                : 'border-border focus-visible:border-focus-ring focus-visible:ring-accent-dim',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
          />
          <span
            aria-hidden
            className="text-text-dim pointer-events-none absolute end-3 top-1/2 inline-flex -translate-y-1/2 peer-disabled:opacity-40"
          >
            <IconGlyph name="caretDown" size={12} />
          </span>
          {/* Mounted for the Combobox's lifetime so the loading text is announced
              when it arrives; the row in the list is presentational and not
              announced. It holds the text only while the list is open, so
              options that load as the page mounts are not announced to someone
              nowhere near them. */}
          <span role="status" className="sr-only">
            {loading && open ? loadingAnnouncement : null}
          </span>
          {name && <input type="hidden" name={name} value={value ?? ''} readOnly />}
        </div>
      </Popper.Anchor>
      {open &&
        layer &&
        createPortal(
          <Popper.Content
            ref={setLayerElement}
            side="bottom"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            // A list opened on a selection far down is measured before it is placed.
            onPlaced={revealActiveOption}
            data-theme={layer.theme}
            data-density={layer.density}
            // Radix copies it to its positioning wrapper, whose direction decides
            // which edge of the box the list is aligned with.
            dir={layer.dir}
            className="z-popover"
            // A modal sets `pointer-events: none` on `body`, which the list would inherit.
            style={{ pointerEvents: 'auto' }}
          >
            <ul
              ref={listRef}
              id={listboxId}
              role="listbox"
              aria-labelledby={ariaLabelledBy}
              aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? 'Suggestions')}
              // Chrome makes a scrolling element a Tab stop unless it has a tabindex.
              tabIndex={-1}
              // Keeps focus in the input wherever the list is pressed: an option,
              // a disabled option, which lets the press through, or the padding.
              onMouseDown={(e) => e.preventDefault()}
              className={cn(
                // The list must stay positioned: an option's `offsetTop`, which
                // scrolling to the highlight uses, is measured from the nearest
                // positioned ancestor. The height falls back to 220px until the
                // layer is placed and Radix sets the space available.
                'relative max-h-[min(220px,var(--radix-popper-available-height,220px))] w-[var(--radix-popper-anchor-width)] overflow-auto',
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
                      onMouseDown={() => {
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
          </Popper.Content>,
          layer.container,
        )}
    </Popper.Root>
  );
});

Combobox.displayName = 'Combobox';
