'use client';

import { DataTable, cn, type DataTableColumn } from '@ship-it-ui/ui';

import { SCROLL_FOCUS_CLASS, useScrollsSideways } from './useScrollsSideways';

import docgen from '@/.generated/docgen.json';

interface PropEntry {
  name: string;
  type: string;
  defaultValue?: string;
  description?: string;
  required?: boolean;
}

type Docgen = Record<string, ReadonlyArray<PropEntry>>;

const DOCGEN = docgen as unknown as Docgen;

const columns: DataTableColumn<PropEntry>[] = [
  {
    key: 'name',
    header: 'Prop',
    width: 160,
    cell: (row) => (
      <span className="font-mono text-[12px]">
        {row.name}
        {row.required && <span className="text-err"> *</span>}
      </span>
    ),
  },
  {
    key: 'type',
    header: 'Type',
    width: 220,
    cell: (row) => <code className="text-text-muted text-[11px]">{row.type}</code>,
  },
  {
    key: 'defaultValue',
    header: 'Default',
    width: 100,
    cell: (row) => <code className="text-text-dim text-[11px]">{row.defaultValue ?? '—'}</code>,
  },
  {
    key: 'description',
    header: 'Description',
    cell: (row) => <span className="text-text-muted text-[12px]">{row.description ?? ''}</span>,
  },
];

export function PropsTable({ component }: { component: string }) {
  const [scrollerRef, scrolls] = useScrollsSideways();
  const props = DOCGEN[component];
  if (!props || props.length === 0) {
    return (
      <div className="text-text-muted my-4 text-[12px]">
        No props metadata for <code className="font-mono">{component}</code>.
      </div>
    );
  }
  const label = `Props for ${component}`;
  return (
    // The columns' fixed widths add up to more than a phone's width: the table
    // scrolls sideways inside this box instead of widening the page, and the
    // box takes focus while it scrolls. A group, not a region: a region is a
    // landmark.
    <div
      ref={scrollerRef}
      tabIndex={scrolls ? 0 : undefined}
      role={scrolls ? 'group' : undefined}
      aria-label={scrolls ? label : undefined}
      className={cn('my-6 overflow-x-auto', SCROLL_FOCUS_CLASS)}
    >
      <DataTable<PropEntry> data={props} columns={columns} rowKey={(r) => r.name} caption={label} />
    </div>
  );
}
