'use client';

import { useFocusScopeBranch } from '@radix-ui/react-focus-scope';
import * as Popper from '@radix-ui/react-popper';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { caretDown as caretDownGlyph } from '@ship-it-ui/icons/glyphs';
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
import { createPortal, flushSync } from 'react-dom';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { isComposing, useEscapeWithin } from '../../hooks/useEscapeWithin';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { useKeyboardList } from '../../hooks/useKeyboardList';
import { cn } from '../../utils/cn';
import { FIELD_SIZE_CLASSES, type FieldSize } from '../../utils/field-size';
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
 * box clears it (`onValueChange('')`). After a pick `query` is `''`. In
 * controlled use pass `''`, not `undefined`, for "nothing selected".
 *
 * What the box shows is what a form submits. Typed text that was not picked is
 * settled when the user leaves the box, presses outside or submits the form: if
 * it is the label of exactly one enabled option, ignoring case and outer
 * spaces, that option is picked; otherwise the text is removed. Escape removes
 * it and never picks. Removing it puts the selected label back, also when
 * `options` no longer hold the selected option, or leaves the box empty when
 * nothing is selected. A selection with no label to show as text shows its raw
 * `value`. The browser window losing focus only closes the list, and so does a
 * swipe outside the box on a touch screen. `form.submit()` fires no `submit`
 * event, so it submits the selection and leaves the text. `requestSubmit()` in a
 * React effect settles the text only after the form is sent. A `value` the caller
 * applies late, such as from a timer, is not waited for.
 *
 * Focus, a click, typing, ArrowDown and ArrowUp open the list. While the label
 * is shown it opens with the selected option highlighted; otherwise ArrowUp
 * opens it on the last option and the rest on the first. A click also selects
 * the shown label, so typing replaces it.
 *
 * Keys reach the list only while it is open, and Enter then never submits an
 * enclosing form. On a closed list every key but ArrowDown and ArrowUp keeps its
 * native behaviour in the input (Home/End move the caret, Enter submits an
 * enclosing form). Keys pressed while an input method composes text are left to
 * it.
 *
 * When `options` change while the list is open, a highlight the user moved stays
 * on the same option. Otherwise the highlight is placed as when the list opens.
 *
 * A disabled Combobox submits nothing. One that is disabled while in use closes
 * its list, removes typed text and picks nothing.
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
       * whose `label` is not a string. Without it the box shows the `value`.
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
   * the user is typing a search, and the value itself when no label is known.
   * Pass `''`, not `undefined`, for "nothing selected".
   */
  value?: string;
  /** Default selected value (uncontrolled). */
  defaultValue?: string;
  /**
   * Fires with the option's `value` when an option is picked, and with `''`
   * when the user empties the box. Typing a search does not fire it. Leaving the
   * box or submitting its form picks the option whose label was typed in full.
   * To save on every change, set your own state here first, then call
   * `form.requestSubmit()`: the form sends the new value.
   */
  onValueChange?: (value: string) => void;
  /**
   * Controlled query: the text the user is searching for. The box shows it, and
   * it filters the list, while the user types or when nothing is selected. After
   * a pick it is `''`. Set it to `''` when `onQueryChange` says so: a caller that
   * keeps it with nothing selected keeps the box showing text that is not
   * submitted.
   */
  query?: string;
  /** Default query (uncontrolled). */
  defaultQuery?: string;
  /**
   * Fires whenever the query changes: as the user types, and with `''` when a
   * search ends by a pick, Escape, a press outside, leaving the box or
   * submitting its form.
   */
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  /** Custom matcher. Default: case-insensitive substring on label/description. */
  filter?: (option: NormalizedOption, query: string) => boolean;
  /** Empty-state node rendered when filtering yields nothing. */
  emptyState?: ReactNode;
  /** Pixel or CSS width of the wrapper. Default 260. */
  width?: number | string;
  /**
   * Classes for the outermost element, which `width` sizes. `width` is an inline
   * style, so it wins over a width class.
   */
  className?: string;
  /**
   * The box's height, side padding, text size and corners: those of a `Select`
   * or an `Input` of the same `size`. Without it the box keeps its own padding,
   * and is at least 52px high at touch density.
   */
  size?: FieldSize;
  disabled?: boolean;
  /**
   * Name under which the chosen option's value is submitted with a form. Typed
   * text is not submitted: it is settled first, unless the app calls
   * `form.submit()`, which fires no `submit` event. Use `form.requestSubmit()`,
   * from an event handler and not from a React effect. Nothing is submitted while
   * the Combobox is disabled.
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

/** The one enabled option whose text is `typed`, ignoring case and outer spaces. */
function optionNamed(options: NormalizedOption[], typed: string): NormalizedOption | undefined {
  const name = typed.trim().toLowerCase();
  if (!name) return undefined;
  const matches = options.filter((o) => !o.disabled && o.text?.trim().toLowerCase() === name);
  return matches.length === 1 ? matches[0] : undefined;
}

/** A pointer that moves less than this between press and release, in px, has clicked. */
const DRAG_THRESHOLD = 4;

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
    className,
    size,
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
  const [picked, setPicked] = useState<{ value: string; text?: string } | null>(null);
  // The current value and the last label known for it, for when `options` no
  // longer hold its option.
  const [shown, setShown] = useState<{ value?: string; text?: string }>({ value });

  const selected = value ? normalized.find((o) => o.value === value) : undefined;
  const selectedText =
    selected?.text ??
    [shown, picked].find((s) => s?.value === value && s?.text !== undefined)?.text;
  // Updated during render, so that no frame shows the box without its label.
  // Only strings are compared: a new `options` array alone sets nothing.
  if (shown.value !== value || shown.text !== selectedText) {
    setShown({ value, text: selectedText });
    if (shown.value !== value) setPicked(null);
  }
  // With no label to show, the raw value: a form must not submit it unseen.
  const selectionText = selectedText || value || undefined;
  const showsSelection = selectionText !== undefined && !searching;
  const filterQuery = showsSelection ? '' : (query ?? '');

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // The input's range and the pointer's place as a mouse button went down.
  const pressRef = useRef<{
    selectionStart: number | null;
    selectionEnd: number | null;
    x: number;
    y: number;
  } | null>(null);
  // A finger went down outside, and may yet scroll the page.
  const touchedOutsideRef = useRef(false);
  const [layer, setLayer] = useState<ListLayer | null>(null);

  // A Dialog or Drawer blocks wheel and touch scrolling outside its content,
  // except in elements registered with it as branches.
  const [layerElement, setLayerElement] = useState<HTMLDivElement | null>(null);
  useFocusScopeBranch(layerElement);

  // Ends a search: the typed text goes, and the box shows the selection.
  const endSearch = () => {
    setOpen(false);
    setSearching(false);
    setQuery('');
  };

  function commit(option: NormalizedOption) {
    // Read from the element: a `fieldset` around the box may have disabled it.
    if (wrapperRef.current?.querySelector('input:disabled')) {
      endSearch();
      return;
    }
    setPicked({ value: option.value, text: option.text });
    endSearch();
    // Last: `onValueChange` may submit the form, which renders what is set so far.
    setValue(option.value);
  }

  const showsUnpickedText = searching || (!showsSelection && !!query);

  // Ends a search the user left without a pick or Escape: the option the text
  // names is picked.
  const settleSearch = () => {
    // Focus may leave during a tap: its `click` must not settle a second time.
    touchedOutsideRef.current = false;
    // A `query` the caller has yet to empty is not reported again.
    if (!showsUnpickedText) {
      setOpen(false);
      return;
    }
    const named = optionNamed(normalized, query ?? '');
    if (named) commit(named);
    else endSearch();
  };

  // A box that is disabled while in use closes its list and picks nothing, as on
  // Escape. A layout effect, so that no frame shows the list of a disabled box.
  useIsomorphicLayoutEffect(() => {
    if (disabled && (open || searching)) endSearch();
  });

  // The list is outside the wrapper, so a press on either is inside. The path
  // is read, not the target, which a shadow root retargets to its host. No
  // dependency list: `settleSearch` is a new function on every render. Text that
  // was not picked may stay with the list closed: after the window has lost
  // focus, or until the `click` of a tap.
  useEffect(() => {
    if (!open && !showsUnpickedText) return;
    const onPointerDown = (event: PointerEvent) => {
      // A `query` the app set in a box the user is not in is left alone.
      const root = wrapperRef.current?.getRootNode() as Document | ShadowRoot | undefined;
      const hasFocus = !!wrapperRef.current?.contains(root?.activeElement ?? null);
      if (!open && !searching && !hasFocus) return;
      const path = event.composedPath();
      const isInside = [wrapperRef.current, listRef.current].some((el) => el && path.includes(el));
      // A finger that goes down may start to scroll, which leaves the focus in
      // the box. The `click` of a tap says that it did not.
      touchedOutsideRef.current = !isInside && event.pointerType === 'touch';
      if (touchedOutsideRef.current) setOpen(false);
      else if (!isInside) settleSearch();
    };
    const onClick = (event: globalThis.MouseEvent) => {
      // `detail` is 0 for a click made by a script.
      if (!touchedOutsideRef.current || event.detail === 0) return;
      settleSearch();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('click', onClick, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('click', onClick, { capture: true });
    };
  });

  const settleRef = useRef<(() => void) | null>(null);
  useIsomorphicLayoutEffect(() => {
    settleRef.current = showsUnpickedText ? settleSearch : null;
  });

  // Settles the text when the form is submitted while the box shows it. The
  // listener is on the root, in the capture phase, so it runs before React's
  // `onSubmit` and before the browser reads the form; `flushSync` has the hidden
  // input hold the new value by then. A `submit` event does not leave a shadow
  // root, so the root is the wrapper's own, read again when a list opens in
  // another container. The document is listened to as well, for a box that was
  // rendered in a fragment and then put on the page; where it is the root, the
  // second call adds nothing. The listener is not replaced on a render: settling
  // one Combobox renders the others of the form, and a listener added while the
  // event is dispatched is not called.
  const container = layer?.container;
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const roots = [wrapper.getRootNode(), wrapper.ownerDocument];
    const onSubmit = (event: Event) => {
      if (event.target !== wrapper.closest('form')) return;
      // Renders what the handler that submits has set, such as a pick when the
      // form is submitted from `onValueChange`.
      flushSync(() => {});
      if (settleRef.current) flushSync(settleRef.current);
    };
    roots.forEach((root) => root.addEventListener('submit', onSubmit, { capture: true }));
    return () =>
      roots.forEach((root) => root.removeEventListener('submit', onSubmit, { capture: true }));
  }, [container]);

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

  // The highlighted option as last rendered, and whether the user moved the
  // highlight there. `cursor` is only an index, and `options` may change under it.
  const [highlight, setHighlight] = useState<{ index: number; value?: string; moved: boolean }>({
    index: 0,
    moved: false,
  });
  const highlightAt = (index: number, moved = false) => {
    setCursor(index);
    setHighlight({ index, value: filtered[index]?.value, moved });
  };
  const indexOfValue = (wanted?: string) => filtered.findIndex((o) => o.value === wanted);

  // A new filter puts the highlight back on the first option. When `options`
  // change under an open list, a highlight the user moved stays on its option;
  // any other, or one whose option has gone, is placed as when the list opens.
  // Set during render: an effect would also run after mount, and undo the
  // highlight of a list that opened because the input was focused as it mounted.
  // Only strings are compared: a new `options` array alone sets nothing.
  const [prevFilterQuery, setPrevFilterQuery] = useState(filterQuery);
  if (filterQuery !== prevFilterQuery) {
    setPrevFilterQuery(filterQuery);
    highlightAt(0);
  } else if (open) {
    const isInPlace = filtered[highlight.index]?.value === highlight.value;
    if (isInPlace && cursor !== highlight.index) {
      highlightAt(cursor, true);
    } else if (!isInPlace || !highlight.moved) {
      const kept = highlight.moved ? indexOfValue(highlight.value) : -1;
      const index = kept >= 0 ? kept : Math.max(0, showsSelection ? indexOfValue(value) : -1);
      if (!isInPlace || index !== highlight.index) highlightAt(index, kept >= 0);
    }
  }

  // Every way of opening the list comes through here. It highlights the selected
  // option while its label is shown, and the option at `fallback` otherwise.
  const openList = (fallback = 0, labelShown = showsSelection) => {
    const index = labelShown ? indexOfValue(value) : -1;
    // ArrowUp chose the last option, so that highlight is the user's own.
    if (index >= 0) highlightAt(index);
    else highlightAt(fallback, fallback > 0);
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

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    // The key belongs to the input method, such as the Enter that confirms its text.
    if (isComposing(event.nativeEvent)) return;
    if (event.key === 'Escape') {
      // On an open list `useEscapeWithin` has ended the search and prevented the
      // default; a second call would report the emptied query twice.
      if (!event.defaultPrevented) endSearch();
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
    // would submit an enclosing form, not choose.
    if (event.key === 'Enter') event.preventDefault();
    onKeyDown(event);
  };

  const handleMouseDown = (event: MouseEvent<HTMLInputElement>) => {
    const { selectionStart, selectionEnd } = event.currentTarget;
    pressRef.current = { selectionStart, selectionEnd, x: event.clientX, y: event.clientY };
  };

  // A click inside a highlighted part of the label selects the whole label. Chrome
  // collapses such a range after the click event, where `handleClick` cannot see
  // it, so the default is prevented here. A drag, and a double-click, which
  // changes the range, are left alone.
  const handleMouseUp = (event: MouseEvent<HTMLInputElement>) => {
    const press = pressRef.current;
    if (event.button !== 0 || !press || !showsSelection) return;
    const input = event.currentTarget;
    const isSameRange =
      input.selectionStart !== input.selectionEnd &&
      input.selectionStart === press.selectionStart &&
      input.selectionEnd === press.selectionEnd;
    const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    if (!isSameRange || distance >= DRAG_THRESHOLD) return;
    event.preventDefault();
    input.select();
  };

  const handleClick = (event: MouseEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (!open) openList();
    // Done here and not on focus, as a browser places the caret after the focus
    // event of a mouse press. A range the user dragged is left alone.
    const input = event.currentTarget;
    if (showsSelection && input.selectionStart === input.selectionEnd) input.select();
  };

  const loadingAnnouncement = typeof loadingText === 'string' ? loadingText : 'Loading';
  const rowClass = 'text-text-dim text-body-sm px-2 py-3 text-center';

  // For the input and the list, which holds focus only when a script moves it there.
  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as Node | null;
    if (wrapperRef.current?.contains(next) || listRef.current?.contains(next)) return;
    // The window lost focus, not the element, which gets it back with the window.
    const root = event.currentTarget.getRootNode() as Document | ShadowRoot;
    if (root.activeElement === event.currentTarget) setOpen(false);
    else settleSearch();
  };

  return (
    <Popper.Root>
      <Popper.Anchor asChild>
        <div ref={wrapperRef} className={cn('relative', className)} style={{ width }}>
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
            value={showsSelection ? selectionText : (query ?? '')}
            onChange={(e) => {
              const text = e.target.value;
              setQuery(text);
              setSearching(true);
              openList(0, false);
              if (text !== '') return;
              if (value) {
                setValue('');
              } else {
                // The label of an option whose value is `''` must not come back.
                setShown({ value });
                setPicked(null);
              }
            }}
            onFocus={(event) => {
              // A closing overlay that gives focus back must not open the list.
              if (!isQuietFocus(event.currentTarget)) openList();
            }}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onClick={handleClick}
            onBlur={handleBlur}
            onKeyDown={handleKey}
            className={cn(
              'peer bg-panel text-text block w-full border outline-none',
              size
                ? [FIELD_SIZE_CLASSES[size], 'rounded-[var(--field-radius)]']
                : 'min-h-[var(--picker-min-h)] rounded-md py-2 ps-3 text-[length:var(--field-text-md)]',
              // Room for the arrow. After the size, whose side padding would replace it.
              'pe-[32px]',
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
            <Glyph icon={caretDownGlyph} size={12} />
          </span>
          {/* Mounted for the Combobox's lifetime so the loading text is announced
              when it arrives; the row in the list is presentational and not
              announced. It holds the text only while the list is open, so
              options that load as the page mounts are not announced to someone
              nowhere near them. */}
          <span role="status" className="sr-only">
            {loading && open ? loadingAnnouncement : null}
          </span>
          {name && (
            <input type="hidden" name={name} value={value ?? ''} disabled={disabled} readOnly />
          )}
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
              onBlur={handleBlur}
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
                        'text-text text-body-sm flex min-h-[var(--tap-min)] cursor-pointer flex-col justify-center rounded-sm px-[10px] py-2',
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
