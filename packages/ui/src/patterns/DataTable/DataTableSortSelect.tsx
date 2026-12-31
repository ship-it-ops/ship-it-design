'use client';

import { Glyph } from '@ship-it-ui/icons/glyph';
import { down as downGlyph, sort as sortGlyph, up as upGlyph } from '@ship-it-ui/icons/glyphs';

import { IconButton } from '../../components/Button/IconButton';
import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { Select, type SelectOption } from '../../components/Select/Select';
import { cn } from '../../utils/cn';

import type { DataTableColumn, DataTableSort } from './DataTable';

/**
 * DataTableSortSelect — sorts a `DataTable` from outside the table: a select
 * of its sortable columns and a button that flips the direction. A column with
 * `hideBelow` loses its clickable header on small screens, and the table's
 * `sortSelect` shows this control above the table there. Use it yourself to
 * put it elsewhere, such as in a toolbar: show it only on small screens
 * (typically with `className="md:hidden"`) and drive the table with the same
 * controlled `sort` and `onSortChange`.
 *
 * Like `DataTable`, this is a generic component, and the `forwardRef` helper
 * loses the generic type, so it is a plain function: it takes no ref and
 * spreads no other props, since it renders two controls in a row that only
 * `className` styles.
 *
 * The name of the direction button is the `sortAscending` or `sortDescending`
 * word of the nearest `LabelsProvider`, else "Sort ascending" or "Sort
 * descending".
 */

export interface DataTableSortSelectProps<T> {
  /**
   * The table's columns. Each column with an `accessor` becomes an option,
   * named by its `label`, by its `header` when that is a string, or by its
   * `key`. A column with `sortLabels` becomes two, one per direction.
   */
  columns: ReadonlyArray<DataTableColumn<T>>;
  /** The table's sort state; `null` when nothing is sorted. */
  sort: DataTableSort | null;
  /**
   * Called with the next sort state. A chosen column keeps the current
   * direction, or sorts `asc` when nothing was sorted; an option from
   * `sortLabels` sets its own direction; the default order gives `null`.
   */
  onSortChange: (sort: DataTableSort | null) => void;
  /**
   * Accessible name of the select. Defaults to the `sortBy` word of the nearest
   * `LabelsProvider`, else `'Sort by'`.
   */
  label?: string;
  /**
   * Label of the option that clears the sort. Defaults to the `defaultOrder`
   * word of the nearest `LabelsProvider`, else `'Default order'`.
   */
  unsortedLabel?: string;
  /** Class for the row that holds the select and the direction button. */
  className?: string;
}

/** One option of the select. */
interface SortChoice {
  label: string;
  /** The column it sorts by; `null` clears the sort. */
  key: string | null;
  /** The direction it sets. Without one, the current direction stays. */
  direction?: DataTableSort['direction'];
}

/** The options of a sortable column: one per direction with `sortLabels`, otherwise one. */
function columnChoices<T>({ key, header, label, sortLabels }: DataTableColumn<T>): SortChoice[] {
  if (sortLabels) {
    return [
      { label: sortLabels.asc, key, direction: 'asc' },
      { label: sortLabels.desc, key, direction: 'desc' },
    ];
  }
  return [{ label: label ?? (typeof header === 'string' ? header : key), key }];
}

export function DataTableSortSelect<T>({
  columns,
  sort,
  onSortChange,
  label,
  unsortedLabel,
  className,
}: DataTableSortSelectProps<T>) {
  const labels = useDefaultLabels();
  const sortable = columns.filter((col) => col.accessor);
  // The table ignores a sort on a column that cannot sort, so this shows it as unsorted too.
  const activeSort = sort && sortable.some((col) => col.key === sort.key) ? sort : null;
  const choices: SortChoice[] = [
    { label: unsortedLabel === undefined ? labels.defaultOrder : unsortedLabel, key: null },
    ...sortable.flatMap(columnChoices),
  ];
  // An option's value is its index in `choices`: a column's key may hold any
  // character, so a key and a direction joined in one value could be misread.
  const options: SelectOption[] = choices.map((choice, index) => ({
    value: String(index),
    label: choice.label,
  }));
  const activeIndex = activeSort
    ? choices.findIndex(
        ({ key, direction }) =>
          key === activeSort.key && (!direction || direction === activeSort.direction),
      )
    : 0;
  const nextDirection = activeSort?.direction === 'desc' ? 'asc' : 'desc';

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Select
        aria-label={label === undefined ? labels.sortBy : label}
        options={options}
        value={String(activeIndex)}
        onValueChange={(value) => {
          const choice = choices[Number(value)];
          if (!choice) return;
          const { key, direction = activeSort?.direction ?? 'asc' } = choice;
          onSortChange(key === null ? null : { key, direction });
        }}
      />
      <IconButton
        // The glyph shows the current direction, as the sorted header's arrow does.
        icon={
          <Glyph
            icon={!activeSort ? sortGlyph : activeSort.direction === 'asc' ? upGlyph : downGlyph}
          />
        }
        aria-label={nextDirection === 'asc' ? labels.sortAscending : labels.sortDescending}
        disabled={!activeSort}
        onClick={() => {
          if (activeSort) onSortChange({ key: activeSort.key, direction: nextDirection });
        }}
      />
    </div>
  );
}
