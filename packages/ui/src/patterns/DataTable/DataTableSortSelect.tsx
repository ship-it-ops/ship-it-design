'use client';

import { IconGlyph } from '@ship-it-ui/icons';

import { IconButton } from '../../components/Button/IconButton';
import { Select, type SelectOption } from '../../components/Select/Select';
import { cn } from '../../utils/cn';

import type { DataTableColumn, DataTableSort } from './DataTable';

/**
 * DataTableSortSelect — sorts a `DataTable` from outside the table: a select
 * of its sortable columns and a button that flips the direction. A column with
 * `hideBelow` loses its clickable header on small screens; place this control
 * beside the table, show it only there (typically with `className="md:hidden"`)
 * and drive the table with the same controlled `sort` and `onSortChange`.
 *
 * Like `DataTable`, this is a generic component, and the `forwardRef` helper
 * loses the generic type, so it is a plain function: it takes no ref and
 * spreads no other props, since it renders two controls in a row that only
 * `className` styles.
 */

export interface DataTableSortSelectProps<T> {
  /**
   * The table's columns. Each column with an `accessor` becomes an option,
   * labelled by its `header`, or by its `key` when the header is not a string.
   */
  columns: ReadonlyArray<DataTableColumn<T>>;
  /** The table's sort state; `null` when nothing is sorted. */
  sort: DataTableSort | null;
  /**
   * Called with the next sort state. A chosen column keeps the current
   * direction, or sorts `asc` when nothing was sorted; the default order
   * gives `null`.
   */
  onSortChange: (sort: DataTableSort | null) => void;
  /** Accessible name of the select. */
  label?: string;
  /** Label of the option that clears the sort. */
  unsortedLabel?: string;
  /** Class for the row that holds the select and the direction button. */
  className?: string;
}

export function DataTableSortSelect<T>({
  columns,
  sort,
  onSortChange,
  label = 'Sort by',
  unsortedLabel = 'Default order',
  className,
}: DataTableSortSelectProps<T>) {
  const sortable = columns.filter((col) => col.accessor);
  // The table ignores a sort on a column that cannot sort, so this shows it as unsorted too.
  const activeSort = sort && sortable.some((col) => col.key === sort.key) ? sort : null;
  const options: SelectOption[] = [
    { value: '', label: unsortedLabel },
    ...sortable.map((col) => ({
      value: col.key,
      label: typeof col.header === 'string' ? col.header : col.key,
    })),
  ];
  const nextDirection = activeSort?.direction === 'desc' ? 'asc' : 'desc';

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Select
        aria-label={label}
        options={options}
        value={activeSort?.key ?? ''}
        onValueChange={(key) =>
          onSortChange(key === '' ? null : { key, direction: activeSort?.direction ?? 'asc' })
        }
      />
      <IconButton
        // The glyph shows the current direction, as the sorted header's arrow does.
        icon={
          <IconGlyph name={!activeSort ? 'sort' : activeSort.direction === 'asc' ? 'up' : 'down'} />
        }
        aria-label={nextDirection === 'asc' ? 'Sort ascending' : 'Sort descending'}
        disabled={!activeSort}
        onClick={() => {
          if (activeSort) onSortChange({ key: activeSort.key, direction: nextDirection });
        }}
      />
    </div>
  );
}
