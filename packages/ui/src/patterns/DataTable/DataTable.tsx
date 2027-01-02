'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { sort as sortGlyph } from '@ship-it-ui/icons/glyphs';
import {
  type MouseEvent,
  type Ref,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

import { useDirection } from '../../components/DirectionProvider';
import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { Anchor } from '../../components/LinkProvider';
import { Skeleton } from '../../components/Skeleton';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { useControllableState } from '../../hooks/useControllableState';
import { useScrollTabStop } from '../../hooks/useScrollTabStop';
import { cn } from '../../utils/cn';
import { forwardClickToControl } from '../../utils/forward-click';
import { focusQuietly } from '../../utils/quiet-focus';
import { TAP_AREA } from '../../utils/tap-area';

import { DataTableSortSelect } from './DataTableSortSelect';

/**
 * DataTable — generic, sortable, selectable table. The component is a
 * "headless-with-defaults": you bring your data and column definitions, the
 * table handles sort state, selection (with indeterminate "select-all"),
 * sticky header, and basic ARIA.
 *
 * Sort: if a column declares an `accessor`, clicking its header toggles the
 * direction. Selection: pass `selectable` to render a checkbox column with a
 * select-all in the header. Row links: pass `rowHref` to make one cell of each
 * row a link to the row's record and a click on the row follow it. Rows that
 * open a drawer or a dialog: pass `onRowOpen`, which puts a button there
 * instead. Loading: pass `loading` to keep the header and show placeholder
 * rows.
 */

export interface DataTableColumn<T> {
  /** Stable id used for sorting state. */
  key: string;
  /** Header content. */
  header: ReactNode;
  /**
   * The column's name as text, for a `header` that is not a string. A sort
   * select lists the column by it; the header itself is unchanged.
   */
  label?: string;
  /**
   * What each direction of a sort on this column is called, such as "Oldest
   * first" and "Newest first". A sort select then lists the column as these
   * two options, one per direction, in place of one option with its name.
   */
  sortLabels?: { asc: string; desc: string };
  /**
   * Custom cell renderer. Defaults to the accessor's stringified value, or an
   * empty cell when that value is blank.
   */
  cell?: (row: T) => ReactNode;
  /**
   * Returns the sort key for `row`. When omitted, the column is not sortable.
   * `null`, `undefined`, `''` and `NaN` are blank and sort last in both
   * directions.
   */
  accessor?: (row: T) => string | number | null | undefined;
  /**
   * Where the text of the column's header and cells sits. `'start'` and
   * `'end'` follow the reading direction: the start is the left of a
   * left-to-right page and the right of a right-to-left one. `'left'` and
   * `'right'` always mean that side. Default `'start'`.
   */
  align?: 'left' | 'right' | 'center' | 'start' | 'end';
  /** CSS width — string or number (px). */
  width?: number | string;
  /**
   * Hides the column's header cell and every body cell below this breakpoint,
   * with CSS only. A hidden header cannot be clicked to sort, so give a table
   * with a sortable column like this `sortSelect`, which shows a sort control
   * above the table on small screens.
   */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface DataTableSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface DataTableProps<T> {
  data: ReadonlyArray<T>;
  columns: ReadonlyArray<DataTableColumn<T>>;
  /** Returns a stable id for `row`. Required for selection + React keys. */
  rowKey: (row: T) => string;
  /** Controlled sort state. */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort | null) => void;
  /**
   * Shows a `DataTableSortSelect` above the table while a sortable column is
   * hidden by its `hideBelow`, so that the table can still be sorted by it. It
   * uses the table's own sort state, controlled or not. Nothing shows when no
   * sortable column has `hideBelow`. Default `false`.
   */
  sortSelect?: boolean;
  /**
   * What sorting text tells apart. `'variant'` orders words that differ only
   * in case or accents, so "emile" comes before "Émile". `'base'` ignores case
   * and accents: such words are equal and keep the order they came in.
   * Default `'variant'`.
   */
  sortSensitivity?: 'variant' | 'base';
  /** Show the leading checkbox column. */
  selectable?: boolean;
  /** Controlled selection. */
  selected?: ReadonlySet<string>;
  defaultSelected?: ReadonlyArray<string>;
  onSelectionChange?: (selection: ReadonlySet<string>) => void;
  /** Rendered when `data` is empty. */
  emptyState?: ReactNode;
  /** Sticky table header (requires the table to live in a scroll container). */
  stickyHeader?: boolean;
  /** Caption for screen readers. */
  caption?: ReactNode;
  /**
   * How large the text and the padding of the cells are. This is a look, not
   * density: touch sizes come from `data-density`. Default `'md'`.
   */
  size?: 'md' | 'lg';
  /**
   * Takes the outer padding off the first and last cell of each row, header
   * included, so that the table's text lines up with a heading above it. When
   * `hideBelow` hides the first or last column, the next one that shows takes
   * its place. Default `false`.
   */
  flush?: boolean;
  /** Classes of the `<table>`, with or without `overflow="scroll"`. */
  className?: string;
  /**
   * What a table wider than its place does. `'visible'` adds nothing around
   * the table, which then runs past its container. `'scroll'` puts it in a box
   * that scrolls sideways, so the page does not; give the table a `min-w-*`
   * class in `className` so that its cells keep their width. While the box
   * overflows and holds nothing that takes focus, it is a Tab stop named by
   * `caption`, or "Table" without one. Default `'visible'`.
   */
  overflow?: 'visible' | 'scroll';
  /**
   * Classes of the box that scrolls, with `overflow="scroll"`: a `max-h-*`
   * class makes it scroll downwards too, which `stickyHeader` needs there.
   */
  scrollerClassName?: string;
  /**
   * Returns the address of `row`'s record, or `undefined` for a row that
   * leads nowhere. For a row with an address, the content of one cell (see
   * `rowLinkColumn`) becomes a real link to it, rendered with `Anchor` so an
   * app's `LinkProvider` routes it, and a mouse click elsewhere in the row
   * follows that link. A click on the selection cell or on a control in a
   * cell, a click with a modifier key and a click that ends a text selection
   * do not. Keyboard users reach the link with Tab; the row stays a plain
   * table row.
   *
   * The link's text is the cell's content and gives the link its accessible
   * name, so the column must show text: a table whose first column is an
   * avatar or an icon should name a text column with `rowLinkColumn`. A row
   * whose link cell is blank gets no link and is not clickable. The column
   * must not render a link of its own, since a link inside a link is invalid.
   */
  rowHref?: (row: T) => string | undefined;
  /**
   * Called with the row when the user opens it, for rows that open a drawer
   * or a dialog; use `rowHref` when the record has an address. The content of
   * one cell of every row (see `rowLinkColumn`) becomes a button, and a mouse
   * click elsewhere in the row presses it, with the same exceptions as
   * `rowHref`. The button has focus when this is called, so an overlay opened
   * here returns focus to it.
   *
   * The button's text is the cell's content and gives it its accessible name.
   * A row whose cell is blank gets no button and is not clickable. The column
   * must not render a link or a button of its own. Ignored when `rowHref` is
   * passed too.
   */
  onRowOpen?: (row: T) => void;
  /**
   * The `key` of the column whose cells hold the `rowHref` links or the
   * `onRowOpen` buttons. By default, the first column without `hideBelow`,
   * since a column that can be hidden takes the only link with it on a small
   * screen; the first column when every column has `hideBelow`. A key that
   * names no column falls back to that default.
   *
   * The column must show text, which becomes the accessible name of the link
   * or button: a table whose first column is an avatar or an icon should name
   * a text column here. It must not render a link of its own, nor a button
   * with `onRowOpen`, since one inside the other is invalid.
   */
  rowLinkColumn?: string;
  /**
   * The rows are not here yet: the table keeps its header and shows
   * placeholder rows in place of its rows and its empty state, and its
   * select-all checkbox is disabled. Set it only while there is nothing to
   * show, because it replaces the rows. The table does not announce it: for a
   * screen reader to be told, put the table inside a `DataState`, whose docs
   * page shows how. Default `false`.
   */
  loading?: boolean;
  /** How many placeholder rows show while `loading`. Default `5`. */
  loadingRows?: number;
  /**
   * Read by assistive technology in the first placeholder row while
   * `loading`, so a screen-reader user who moves into the table hears why it
   * has no data. Defaults to the `loading` word of the nearest
   * `LabelsProvider`, else `'Reading your world.'`, the voice guide's line for
   * loading.
   */
  loadingLabel?: string;
}

const alignClass = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
  start: 'text-start',
  end: 'text-end',
} as const;

/** A `hideBelow` column's classes, written out in full so Tailwind generates them. */
const hideBelowClass = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
} as const;

/** The breakpoints of `hideBelow`, from the widest to the narrowest. */
const BREAKPOINTS = ['xl', 'lg', 'md', 'sm'] as const;

/** Hides the sort select from a breakpoint up, written out in full so Tailwind generates them. */
const hideFromClass = {
  sm: 'sm:hidden',
  md: 'md:hidden',
  lg: 'lg:hidden',
  xl: 'xl:hidden',
} as const;

/**
 * The breakpoint from which every sortable column shows: the widest
 * `hideBelow` among them, or `undefined` when none has one.
 */
function sortableShownFrom<T>(columns: ReadonlyArray<DataTableColumn<T>>) {
  return BREAKPOINTS.find((breakpoint) =>
    columns.some((col) => col.accessor && col.hideBelow === breakpoint),
  );
}

type TableSize = NonNullable<DataTableProps<unknown>['size']>;

/** The text size of the table; its header cells set their own. */
const tableTextClass = { md: 'text-body-sm', lg: 'text-body' } as const;

/** The padding of each kind of cell, per size. */
const headerPadding = { md: 'px-3 py-2', lg: 'px-4 py-2' } as const;
const bodyPadding = { md: 'px-3 py-[10px]', lg: 'px-4 py-[14px]' } as const;
const emptyPadding = { md: 'px-3 py-8', lg: 'px-4 py-8' } as const;

/**
 * The least height of a header cell, and of a body cell beside a checkbox: a
 * cell's `height` is a minimum and includes its padding. It is `auto` at
 * comfortable density.
 */
const TAP_HEIGHT = 'h-[var(--tap-min)]';

/**
 * The label around a selection checkbox, which takes the taps near it. It has
 * no text, so the checkbox is named by its `aria-label`.
 */
const checkLabelClass = cn('relative inline-flex cursor-pointer items-center', TAP_AREA);

/**
 * The tap area of a sort button, behind the header's text, which may hold a
 * tooltip or another target for the pointer.
 */
const SORT_TAP_AREA = cn('relative isolate after:-z-1', TAP_AREA);

/**
 * Moves the tap area of a short sort button from its middle to its end edge, for
 * a button at the end of a flush table: a centred area would reach past the
 * table, and make its box scroll.
 */
const TAP_AREA_FROM_THE_END = 'after:end-0 after:start-auto after:translate-x-0';

/** The classes of both kinds of selection checkbox. */
const checkboxClass = 'size-[var(--table-check-size)] cursor-pointer accent-[var(--color-primary)]';

/** The classes that take the padding off one side of a cell. */
const noPadding = { start: 'ps-0', end: 'pe-0' } as const;

/**
 * The classes that give a side the padding of its size back from a breakpoint
 * up, written out in full so Tailwind generates them.
 */
const paddingFrom = {
  start: {
    md: { sm: 'sm:ps-3', md: 'md:ps-3', lg: 'lg:ps-3', xl: 'xl:ps-3' },
    lg: { sm: 'sm:ps-4', md: 'md:ps-4', lg: 'lg:ps-4', xl: 'xl:ps-4' },
  },
  end: {
    md: { sm: 'sm:pe-3', md: 'md:pe-3', lg: 'lg:pe-3', xl: 'xl:pe-3' },
    lg: { sm: 'sm:pe-4', md: 'md:pe-4', lg: 'lg:pe-4', xl: 'xl:pe-4' },
  },
} as const;

/**
 * The classes that make one side of a cell flush while it is at the edge of
 * the table. `outer` are the columns between the cell and that edge: the cell
 * is at the edge while all of them are hidden, so never when one has no
 * `hideBelow`, and otherwise below the narrowest of their breakpoints. CSS's
 * `first:` and `last:` cannot tell, as they count hidden cells.
 */
function flushClass<T>(
  side: 'start' | 'end',
  size: TableSize,
  outer: ReadonlyArray<DataTableColumn<T>>,
): string | undefined {
  if (outer.some((col) => !col.hideBelow)) return undefined;
  const from = BREAKPOINTS.filter((breakpoint) =>
    outer.some((col) => col.hideBelow === breakpoint),
  ).pop();
  return cn(noPadding[side], from && paddingFrom[side][size][from]);
}

/** The classes of a body cell of `col`, shared by its data cells and its placeholder cells. */
function bodyCellClass<T>(col: DataTableColumn<T>, size: TableSize, flushEdges?: string): string {
  return cn(
    bodyPadding[size],
    flushEdges,
    alignClass[col.align ?? 'start'],
    col.hideBelow && hideBelowClass[col.hideBelow],
  );
}

/**
 * Puts a placeholder bar on the side of the cell its column aligns to. A bar
 * with no margin sits at the start.
 */
const placeholderAlignClass = {
  left: 'mr-auto',
  right: 'ml-auto',
  center: 'mx-auto',
  start: undefined,
  end: 'ms-auto',
} as const;

/**
 * Widths the placeholder bars take in turn, so the rows do not look like
 * bars. Picked from the row and column indexes, never at random, so the
 * server and the client render the same.
 */
const PLACEHOLDER_WIDTHS = ['60%', '80%', '70%'] as const;

/**
 * Stable empty-set fallback for unset controlled `selected`. Using a single
 * frozen instance keeps `.has(id)` lookups cheap and avoids referential churn
 * in render-derived memos.
 */
const EMPTY_SET: ReadonlySet<string> = new Set();

/** A sort key, as a column's `accessor` returns it. */
type SortValue = string | number | null | undefined;

/** Text that is a plain number: an optional sign, digits, and an optional decimal part. */
const PLAIN_NUMBER = /^\s*[-+]?\d+(\.\d+)?\s*$/;

/**
 * Compares text with runs of digits as whole numbers ("Unit 9" before
 * "Unit 10"). Sensitivity stays at the default so case and accents order as
 * `localeCompare` orders them.
 */
const textCollator = new Intl.Collator(undefined, { numeric: true });

/** `textCollator` without case and accents, for `sortSensitivity="base"`. */
const baseTextCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** `null`, `undefined`, `''` and `NaN` are blank. */
function isBlank(value: SortValue): boolean {
  return value == null || value === '' || Number.isNaN(value);
}

/** The value of a finite number or of plain-number text; `null` for anything else. */
function toPlainNumber(value: SortValue): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && PLAIN_NUMBER.test(value)) return Number(value);
  return null;
}

/**
 * Orders two sort keys for `direction`. Blanks come after every other value
 * in both directions and are equal to each other; two plain numbers compare
 * by value; a plain number comes before other text; and two other texts
 * compare with `collator`.
 */
function compareSortValues(
  a: SortValue,
  b: SortValue,
  direction: DataTableSort['direction'],
  collator: Intl.Collator,
): number {
  const aBlank = isBlank(a);
  const bBlank = isBlank(b);
  if (aBlank || bBlank) return aBlank === bBlank ? 0 : aBlank ? 1 : -1;
  const factor = direction === 'asc' ? 1 : -1;
  const aNumber = toPlainNumber(a);
  const bNumber = toPlainNumber(b);
  if (aNumber !== null && bNumber !== null) return (aNumber - bNumber) * factor;
  // Comparing a plain number with other text as text would not agree with the
  // rule above: 1.10 is before 1.5 by value, while as text 1.5 is before
  // 1.7-beta and 1.7-beta before 1.10. The rows would then come out in an
  // order that depends on the order they arrived in.
  if (aNumber !== null || bNumber !== null) return (aNumber !== null ? -1 : 1) * factor;
  return collator.compare(String(a), String(b)) * factor;
}

/** What a column with an `accessor` and no `cell` prints: nothing for a blank. */
function defaultCellText(value: SortValue): string | null {
  return isBlank(value) ? null : String(value);
}

/** What a body cell shows: the column's `cell`, or the text of its `accessor`. */
function cellContent<T>(col: DataTableColumn<T>, row: T): ReactNode {
  if (col.cell) return col.cell(row);
  return col.accessor ? defaultCellText(col.accessor(row)) : null;
}

/** Content that renders nothing, which would leave a row link empty and nameless. */
function isEmptyContent(content: ReactNode): boolean {
  return content == null || content === false || content === '';
}

/** A row link keeps the row's text colour and shows the focus ring. */
const rowLinkClass =
  'text-inherit no-underline hover:underline focus-visible:ring-focus-ring rounded-xs outline-none focus-visible:ring-[3px]';

/**
 * A row button looks like a row link. By default a button centres its text,
 * grows with its content and, around truncated text, makes the row taller;
 * these keep the cell's alignment, width and height.
 */
const rowButtonClass = cn(rowLinkClass, 'max-w-full cursor-pointer align-top [text-align:inherit]');

/** What a row's cell holds: a link with `rowHref`, a button with `onRowOpen`. */
type RowControl = 'link' | 'button';

/**
 * The key of the first column without `hideBelow`, which shows at every
 * width, or of the first column when every column has one.
 */
function firstShownColumnKey<T>(columns: ReadonlyArray<DataTableColumn<T>>): string | undefined {
  return (columns.find((col) => !col.hideBelow) ?? columns[0])?.key;
}

/**
 * The key of the column whose cells hold the row links: `rowLinkColumn` when
 * it names a column; otherwise the first column without `hideBelow`, or the
 * first column when every column has one.
 */
function linkColumnKey<T>(
  columns: ReadonlyArray<DataTableColumn<T>>,
  rowLinkColumn: string | undefined,
): string | undefined {
  if (rowLinkColumn !== undefined && columns.some((col) => col.key === rowLinkColumn)) {
    return rowLinkColumn;
  }
  return firstShownColumnKey(columns);
}

/** What is wrong with where the row links or buttons go, as `[id, message]` pairs. */
function rowLinkColumnProblems<T>(
  columns: ReadonlyArray<DataTableColumn<T>>,
  rowLinkColumn: string | undefined,
  control: RowControl,
): Array<[id: string, message: string]> {
  if (rowLinkColumn === undefined) {
    if (columns.length === 0 || !columns.every((col) => col.hideBelow)) return [];
    return [
      [
        'every-column-hidden',
        `[DataTable] Every column has \`hideBelow\`, so the row ${control}s go in the first column and disappear with it on a small screen. Leave one text column without \`hideBelow\`.`,
      ],
    ];
  }
  const named = columns.find((col) => col.key === rowLinkColumn);
  if (!named) {
    return [
      [
        'unknown-link-column',
        `[DataTable] \`rowLinkColumn\` is "${rowLinkColumn}", which names no column, so the row ${control}s go in the default column.`,
      ],
    ];
  }
  if (!named.hideBelow) return [];
  return [
    [
      'hidden-link-column',
      `[DataTable] \`rowLinkColumn\` names "${rowLinkColumn}", a column with \`hideBelow\`, so the row ${control}s disappear with it on a small screen.`,
    ],
  ];
}

/** What the cell of a row link or button must not render, and the warning when it does. */
const nestedControl = {
  link: {
    selector: '[data-row-link] a',
    warning:
      '[DataTable] A row link contains another link, and a link inside a link is invalid. The column that holds the row links must not render a link of its own.',
  },
  button: {
    selector: '[data-row-link] :is(a, button)',
    warning:
      '[DataTable] A row button contains a link or another button, and a control inside a button is invalid. The column that holds the row buttons must not render a control of its own.',
  },
} as const;

const BOTH_PROPS_WARNING =
  '[DataTable] `rowHref` and `onRowOpen` are both set, so the rows are links and `onRowOpen` is never called. Pass only one of them.';

/**
 * Whether a rendered row link or button has nothing to name it: no text, no
 * image with alt text and no element with `aria-label`. An image with `alt=""`
 * is decorative and names nothing.
 */
function hasNoName(control: Element): boolean {
  return (
    (control.textContent ?? '').trim() === '' &&
    control.querySelector('img[alt]:not([alt=""]), [aria-label]') === null
  );
}

/**
 * Clicks the row's link or button for a plain primary click anywhere else in
 * the row, through its own `click()`, so an app's router handles it as it
 * handles a click on the link. A near miss on the selection checkbox, in the
 * `[data-row-select]` cell, must not open the row.
 */
function forwardRowClick(event: MouseEvent<HTMLTableRowElement>) {
  forwardClickToControl(event, { control: '[data-row-link]', skip: '[data-row-select]' });
}

/** The button of a row that opens something, around the content of its cell. */
function RowButton({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      data-row-link=""
      className={rowButtonClass}
      onClick={(event) => {
        // React also sends here a click on something the cell portals out,
        // such as a tooltip.
        if (!event.currentTarget.contains(event.target as Node)) return;
        // Safari does not focus a button on a click, and an overlay returns
        // focus to what has it on opening. A button that has focus already, from
        // the keyboard or a click passed on from the row, keeps its ring or its
        // lack of one.
        if (event.currentTarget !== document.activeElement) {
          focusQuietly(event.currentTarget, {
            preventScroll: true,
            // A pointer click has a `detail` of 1 or more, and draws no ring.
            ...(event.detail > 0 && { focusVisible: false }),
          });
        }
        onOpen();
      }}
    >
      {children}
    </button>
  );
}

/**
 * The mark of a sortable header: an arrow while the column is sorted, a quiet
 * icon while it is not. The slot has one width for both, so sorting moves
 * nothing. The header's `aria-sort` says the same to assistive technology.
 */
function SortMark({ direction }: { direction: DataTableSort['direction'] | undefined }) {
  return (
    // The zero-width space gives the slot a text baseline when it holds the icon.
    // Before the header's text the slot sets the button's baseline, and the
    // icon's own would make the header row taller than the arrow's does.
    <span
      aria-hidden
      className="inline-flex w-[12px] shrink-0 items-center justify-center before:content-['\200B']"
    >
      {direction === undefined ? (
        <Glyph icon={sortGlyph} size={11} className="text-text-dim" />
      ) : direction === 'asc' ? (
        '↑'
      ) : (
        '↓'
      )}
    </span>
  );
}

// Note: this is a generic component. The forwardRef helper loses the generic
// type, so we keep it as a plain function and accept an optional ref via props.
export function DataTable<T>(props: DataTableProps<T> & { ref?: Ref<HTMLTableElement> }) {
  const {
    data,
    columns,
    rowKey,
    sort: sortProp,
    defaultSort,
    onSortChange,
    sortSelect = false,
    sortSensitivity = 'variant',
    selectable,
    selected: selectedProp,
    defaultSelected,
    onSelectionChange,
    emptyState,
    stickyHeader,
    caption,
    size = 'md',
    flush = false,
    className,
    overflow = 'visible',
    scrollerClassName,
    rowHref,
    onRowOpen,
    rowLinkColumn,
    loading = false,
    loadingRows = 5,
    loadingLabel,
    ref,
  } = props;
  const labels = useDefaultLabels();
  const loadingText = loadingLabel === undefined ? labels.loading : loadingLabel;
  const direction = useDirection();
  // The side the end of a line is on: a column aligned to it ends the line.
  const physicalEnd = direction === 'rtl' ? 'left' : 'right';

  const [sort, setSort] = useControllableState<DataTableSort | null>({
    value: sortProp,
    defaultValue: defaultSort ?? null,
    onChange: onSortChange,
  });

  const [selected, setSelected] = useControllableState<ReadonlySet<string>>({
    value: selectedProp,
    defaultValue: new Set(defaultSelected ?? []),
    onChange: onSelectionChange,
  });

  const sortableMap = useMemo(() => {
    const m = new Map<string, DataTableColumn<T>>();
    for (const c of columns) if (c.accessor) m.set(c.key, c);
    return m;
  }, [columns]);

  const sortedData = useMemo(() => {
    if (!sort) return [...data];
    const col = sortableMap.get(sort.key);
    if (!col || !col.accessor) return [...data];
    const collator = sortSensitivity === 'base' ? baseTextCollator : textCollator;
    return [...data].sort((a, b) =>
      compareSortValues(col.accessor!(a), col.accessor!(b), sort.direction, collator),
    );
  }, [data, sort, sortableMap, sortSensitivity]);

  // The ids the select-all checkbox works over. While loading, the rows in
  // `data` are not on screen, so it works over none: it is unchecked, not
  // indeterminate, and cannot select or clear rows the user cannot see.
  const allIds = useMemo(
    () => (loading ? [] : sortedData.map(rowKey)),
    [loading, sortedData, rowKey],
  );
  const selectedSet = selected ?? EMPTY_SET;
  const allSelected = allIds.length > 0 && allIds.every((id) => selectedSet.has(id));
  const someSelected = !allSelected && allIds.some((id) => selectedSet.has(id));

  const headerCheckRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (headerCheckRef.current) headerCheckRef.current.indeterminate = someSelected;
  }, [someSelected]);

  const hasRowHref = rowHref !== undefined;
  const hasBoth = hasRowHref && onRowOpen !== undefined;
  // What the rows hold; `rowHref` wins over `onRowOpen`.
  const rowControl: RowControl | undefined = hasRowHref ? 'link' : onRowOpen && 'button';

  // The index of the column whose cells hold the row links or buttons; -1
  // without either or without columns, which leaves every row plain.
  const linkKey = rowControl ? linkColumnKey(columns, rowLinkColumn) : undefined;
  const linkIndex = columns.findIndex((col) => col.key === linkKey);

  // The cell of the first placeholder row that holds the loading label: the
  // selection cell when there is one; otherwise the first column without
  // `hideBelow`, which shows at every width, or the first column when every
  // column has one.
  const loadingLabelKey = selectable ? undefined : firstShownColumnKey(columns);

  // Development warnings about the row links or buttons, each logged once per
  // table. The nested and unnamed checks read the DOM, where a cell's own
  // link or its text ends up however the cell renders it. They run after
  // every render, as rows change.
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const warnedRef = useRef(new Set<string>());
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' || !rowControl) return;
    const warned = warnedRef.current;
    const problems = rowLinkColumnProblems(columns, rowLinkColumn, rowControl);
    if (hasBoth) problems.push(['both-props', BOTH_PROPS_WARNING]);
    const body = bodyRef.current;
    if (body?.querySelector(nestedControl[rowControl].selector)) {
      problems.push(['nested-control', nestedControl[rowControl].warning]);
    }
    if (body && Array.from(body.querySelectorAll('[data-row-link]')).some(hasNoName)) {
      problems.push([
        'unnamed-control',
        `[DataTable] A row ${rowControl} shows no text, so it has no name for assistive technology. \`rowLinkColumn\` should name a column that shows text.`,
      ]);
    }
    for (const [id, message] of problems) {
      if (warned.has(id)) continue;
      warned.add(id);
      console.warn(message);
    }
  });

  // With `flush`, the edge classes of each column's cells and of the selection
  // cells. A selection cell is always the first, so it alone is flush there.
  const flushEdges = columns.map((_, index) =>
    flush
      ? cn(
          !selectable && flushClass('start', size, columns.slice(0, index)),
          flushClass('end', size, columns.slice(index + 1)),
        )
      : undefined,
  );
  const selectFlushEdges = flush
    ? cn(noPadding.start, flushClass('end', size, columns))
    : undefined;

  // Whether a column can be the last one that shows, with no padding after it.
  const endsFlush = columns.map(
    (_, index) => flush && flushClass('end', size, columns.slice(index + 1)) !== undefined,
  );

  const tapHeight = selectable && TAP_HEIGHT;

  const scrolls = overflow === 'scroll';
  const captionId = useId();
  // Without a scroller the hook's ref is attached to nothing, and it does nothing.
  const tabStop = useScrollTabStop(caption ? captionId : undefined, 'Table');

  const toggleSort = (key: string) => {
    const col = sortableMap.get(key);
    if (!col) return;
    setSort((prev) => {
      if (prev?.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev ?? []);
      if (allSelected) {
        for (const id of allIds) next.delete(id);
      } else {
        for (const id of allIds) next.add(id);
      }
      return next;
    });
  };

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev ?? []);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const table = (
    <table
      ref={ref}
      aria-busy={loading || undefined}
      className={cn(tableTextClass[size], 'relative w-full border-collapse', className)}
    >
      {caption && (
        <caption id={scrolls ? captionId : undefined} className="sr-only">
          {caption}
        </caption>
      )}
      <thead
        className={cn(
          'bg-panel-2',
          stickyHeader && 'z-raised sticky top-0',
          // An element sticks inside its scroller's padding: at 0, rows would
          // show in the 3px above the header.
          stickyHeader && scrolls && '-top-[3px]',
        )}
      >
        <tr>
          {selectable && (
            <th
              scope="col"
              className={cn(
                'border-border w-8 border-b text-start',
                TAP_HEIGHT,
                headerPadding[size],
                selectFlushEdges,
              )}
            >
              {/* The label's tap area lies over the checkbox, so it sets the cursor too. */}
              <label className={cn(checkLabelClass, loading && 'cursor-not-allowed')}>
                <input
                  ref={headerCheckRef}
                  type="checkbox"
                  aria-label="Select all rows"
                  checked={allSelected}
                  disabled={loading}
                  onChange={toggleAll}
                  className={cn(checkboxClass, 'disabled:cursor-not-allowed')}
                />
              </label>
            </th>
          )}
          {columns.map((col, index) => {
            const sortable = !!col.accessor;
            const isSorted = sort?.key === col.key;
            const ariaSort = !sortable
              ? undefined
              : isSorted
                ? sort?.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none';
            const align = col.align ?? 'start';
            // Whether the column's text ends at the end of the line.
            const endsTheLine = align === 'end' || align === physicalEnd;
            const mark = <SortMark direction={isSorted ? sort?.direction : undefined} />;
            return (
              <th
                key={col.key}
                scope="col"
                aria-sort={ariaSort}
                style={col.width != null ? { width: col.width } : undefined}
                className={cn(
                  'border-border text-eyebrow border-b font-mono font-medium tracking-[1.4px] uppercase select-none',
                  TAP_HEIGHT,
                  headerPadding[size],
                  flushEdges[index],
                  alignClass[align],
                  sortable && 'cursor-pointer',
                  isSorted ? 'text-accent-text' : 'text-text-dim',
                  col.hideBelow && hideBelowClass[col.hideBelow],
                )}
              >
                {sortable ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={cn(
                      'focus-visible:ring-focus-ring text-eyebrow inline-flex cursor-pointer items-center gap-1 font-mono font-medium tracking-[1.4px] uppercase outline-none focus-visible:ring-[3px]',
                      SORT_TAP_AREA,
                      endsFlush[index] && TAP_AREA_FROM_THE_END,
                    )}
                  >
                    {/* Before text that ends the line, so the header ends where its numbers end. */}
                    {endsTheLine && mark}
                    {col.header}
                    {!endsTheLine && mark}
                  </button>
                ) : (
                  col.header
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody ref={bodyRef}>
        {loading &&
          Array.from({ length: loadingRows }, (_, rowIndex) => (
            <tr key={rowIndex} className="border-border border-b last:border-0">
              {selectable && (
                <td className={cn(TAP_HEIGHT, bodyPadding[size], selectFlushEdges)}>
                  {rowIndex === 0 && <VisuallyHidden>{loadingText}</VisuallyHidden>}
                </td>
              )}
              {columns.map((col, colIndex) => (
                <td
                  key={col.key}
                  className={cn(tapHeight, bodyCellClass(col, size, flushEdges[colIndex]))}
                >
                  <Skeleton
                    shape="line"
                    width={PLACEHOLDER_WIDTHS[(rowIndex + colIndex) % PLACEHOLDER_WIDTHS.length]}
                    className={placeholderAlignClass[col.align ?? 'start']}
                  />
                  {rowIndex === 0 && col.key === loadingLabelKey && (
                    <VisuallyHidden>{loadingText}</VisuallyHidden>
                  )}
                </td>
              ))}
            </tr>
          ))}
        {!loading && sortedData.length === 0 && (
          <tr>
            <td
              colSpan={columns.length + (selectable ? 1 : 0)}
              className={cn(
                'text-text-dim text-center',
                tapHeight,
                emptyPadding[size],
                flush && [noPadding.start, noPadding.end],
              )}
            >
              {emptyState ?? 'No data'}
            </td>
          </tr>
        )}
        {!loading &&
          sortedData.map((row) => {
            const id = rowKey(row);
            const isSelected = selectedSet.has(id);
            const href = rowHref?.(row);
            const contents = columns.map((col) => cellContent(col, row));
            // A blank cell would hold an empty link or button with no name, so
            // its row is treated as one that opens nothing.
            const opens =
              (href !== undefined || rowControl === 'button') &&
              !isEmptyContent(contents[linkIndex]);
            return (
              // A mouse click anywhere in such a row clicks its link or button;
              // keyboard users and assistive technology use that itself.
              <tr
                key={id}
                data-state={isSelected ? 'selected' : undefined}
                onClick={opens ? forwardRowClick : undefined}
                className={cn(
                  'border-border border-b transition-colors duration-(--duration-micro) last:border-0',
                  isSelected ? 'bg-accent-dim/50' : 'hover:bg-panel-2',
                  opens && 'cursor-pointer',
                )}
              >
                {selectable && (
                  <td
                    data-row-select={rowControl ? '' : undefined}
                    className={cn(TAP_HEIGHT, bodyPadding[size], selectFlushEdges)}
                  >
                    <label className={checkLabelClass}>
                      <input
                        type="checkbox"
                        aria-label={`Select row ${id}`}
                        checked={isSelected}
                        onChange={() => toggleRow(id)}
                        className={checkboxClass}
                      />
                    </label>
                  </td>
                )}
                {columns.map((col, index) => {
                  const content = contents[index];
                  return (
                    <td
                      key={col.key}
                      className={cn(tapHeight, bodyCellClass(col, size, flushEdges[index]))}
                    >
                      {opens && index === linkIndex ? (
                        href !== undefined ? (
                          <Anchor href={href} data-row-link="" className={rowLinkClass}>
                            {content}
                          </Anchor>
                        ) : (
                          <RowButton onOpen={() => onRowOpen?.(row)}>{content}</RowButton>
                        )
                      ) : (
                        content
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
      </tbody>
    </table>
  );

  if (!scrolls && !sortSelect) return table;
  const selectHiddenFrom = sortSelect ? sortableShownFrom(columns) : undefined;
  return (
    <div className="w-full min-w-0">
      {selectHiddenFrom && (
        <DataTableSortSelect
          columns={columns}
          sort={sort}
          onSortChange={setSort}
          className={cn('mb-[12px]', hideFromClass[selectHiddenFrom])}
        />
      )}
      {scrolls ? (
        <div
          {...tabStop}
          className={cn(
            // The start, top and bottom hold the 3px focus ring of a row link, which
            // the box would cut off. Not the end: a negative margin there widens the
            // page when the table reaches the window's edge.
            'relative -my-[3px] -ms-[3px] overflow-x-auto py-[3px] ps-[3px]',
            stickyHeader && 'scroll-pt-[52px]',
            tabStop.className,
            scrollerClassName,
          )}
        >
          {table}
        </div>
      ) : (
        table
      )}
    </div>
  );
}
