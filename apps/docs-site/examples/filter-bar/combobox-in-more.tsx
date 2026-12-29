'use client';

import { Combobox, FilterBar, MoreFilters, SearchInput } from '@ship-it-ui/ui';
import { useEffect, useState } from 'react';

const repositories = Array.from(
  { length: 12 },
  (_, index) => `repo-${String(index + 1).padStart(2, '0')}`,
);

const services = [
  { name: 'checkout-api', repository: 'repo-12' },
  { name: 'checkout-worker', repository: 'repo-12' },
  { name: 'search-indexer', repository: 'repo-07' },
  { name: 'email-sender', repository: 'repo-01' },
];

export default function Example() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  // Kept here, in the page: the popover's content is removed while it is closed.
  const [repository, setRepository] = useState('repo-12');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().toLowerCase()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const rows = services.filter(
    (service) =>
      service.name.includes(search) && (repository === '' || service.repository === repository),
  );
  const moreCount = repository === '' ? 0 : 1;
  const activeCount = (query === '' ? 0 : 1) + moreCount;

  return (
    <div className="w-full">
      <FilterBar
        label="Repository filters"
        activeCount={activeCount}
        onReset={() => {
          setQuery('');
          setSearch('');
          setRepository('');
        }}
        status={rows.length === 1 ? '1 result' : `${rows.length} results`}
      >
        <SearchInput
          placeholder="Search services"
          width={220}
          shortcut=""
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <MoreFilters count={moreCount}>
          <Combobox
            aria-label="Repository"
            placeholder="All repositories"
            options={repositories}
            value={repository}
            onValueChange={setRepository}
            width="100%"
          />
        </MoreFilters>
      </FilterBar>
      <ul className="border-border mt-3 rounded-md border">
        {rows.map((service) => (
          <li
            key={service.name}
            className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
          >
            <span className="text-text text-body font-mono">{service.name}</span>
            <span className="text-text-muted text-body-sm">{service.repository}</span>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="text-text-muted text-body-sm px-3 py-2">No service matches.</li>
        )}
      </ul>
    </div>
  );
}
