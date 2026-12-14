'use client';

import { FilterBar, SearchInput, Select, Tag } from '@ship-it-ui/ui';
import { useEffect, useRef, useState } from 'react';

type FilterKey = 'search' | 'environment' | 'status';

const environments = [
  { value: '', label: 'All environments' },
  { value: 'prod', label: 'Production' },
  { value: 'staging', label: 'Staging' },
  { value: 'dev', label: 'Development' },
];

const statuses = [
  { value: '', label: 'All statuses' },
  { value: 'running', label: 'Running' },
  { value: 'paused', label: 'Paused' },
  { value: 'failed', label: 'Failed' },
];

function labelOf(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

export default function Example() {
  const [values, setValues] = useState<Record<FilterKey, string>>({
    search: '',
    environment: 'prod',
    status: 'running',
  });
  // Where focus goes once a removed tag has left the page.
  const focusNext = useRef<FilterKey | 'reset' | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLUListElement>(null);

  const setValue = (key: FilterKey, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  const active = [
    { key: 'search' as const, label: 'Search', value: values.search },
    {
      key: 'environment' as const,
      label: 'Environment',
      value: labelOf(environments, values.environment),
    },
    { key: 'status' as const, label: 'Status', value: labelOf(statuses, values.status) },
  ].filter((filter) => values[filter.key] !== '');

  function remove(key: FilterKey) {
    // The remove button that had focus goes with its tag, and focus would
    // drop to the page. Move it to the next tag's remove button, or the
    // previous one, or to Reset when no tag is left.
    const index = active.findIndex((filter) => filter.key === key);
    const neighbour = active[index + 1] ?? active[index - 1];
    focusNext.current = neighbour ? neighbour.key : 'reset';
    setValue(key, '');
  }

  // Runs after every render; acts only after a removal.
  useEffect(() => {
    const next = focusNext.current;
    if (next === null) return;
    focusNext.current = null;
    // The bar's Reset button is found by its label; the tag's by its filter.
    const target =
      next === 'reset'
        ? Array.from(barRef.current?.querySelectorAll('button') ?? []).find(
            (button) => button.textContent === 'Reset',
          )
        : tagsRef.current?.querySelector<HTMLButtonElement>(`[data-filter="${next}"] button`);
    target?.focus();
  });

  return (
    <div className="w-full">
      <FilterBar
        ref={barRef}
        activeCount={active.length}
        onReset={() => setValues({ search: '', environment: '', status: '' })}
      >
        <SearchInput
          placeholder="Search services"
          width={220}
          shortcut=""
          value={values.search}
          onChange={(event) => setValue('search', event.target.value)}
        />
        <Select
          aria-label="Environment"
          options={environments}
          value={values.environment}
          onValueChange={(value) => setValue('environment', value)}
        />
        <Select
          aria-label="Status"
          options={statuses}
          value={values.status}
          onValueChange={(value) => setValue('status', value)}
        />
      </FilterBar>
      {active.length > 0 && (
        <ul ref={tagsRef} aria-label="Active filters" className="mt-3 flex flex-wrap gap-2">
          {active.map((filter) => (
            <li key={filter.key} data-filter={filter.key}>
              <Tag onRemove={() => remove(filter.key)}>
                {filter.label}: {filter.value}
              </Tag>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
