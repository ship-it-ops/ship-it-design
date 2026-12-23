'use client';

import { FilterBar, SearchInput, Select } from '@ship-it-ui/ui';
import { useEffect, useState } from 'react';

const services = [
  { name: 'checkout-api', environment: 'prod', status: 'running' },
  { name: 'checkout-worker', environment: 'staging', status: 'running' },
  { name: 'search-indexer', environment: 'prod', status: 'paused' },
  { name: 'email-sender', environment: 'dev', status: 'failed' },
  { name: 'billing-api', environment: 'staging', status: 'paused' },
  { name: 'auth-gateway', environment: 'prod', status: 'running' },
];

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
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [environment, setEnvironment] = useState('');
  const [status, setStatus] = useState('');

  // Filter by the search once typing pauses, so the count, which the status
  // line reads out, does not change on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().toLowerCase()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const rows = services.filter(
    (service) =>
      service.name.includes(search) &&
      (environment === '' || service.environment === environment) &&
      (status === '' || service.status === status),
  );
  const activeCount = [query, environment, status].filter((value) => value !== '').length;

  return (
    <div className="w-full">
      <FilterBar
        activeCount={activeCount}
        onReset={() => {
          setQuery('');
          setSearch('');
          setEnvironment('');
          setStatus('');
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
        <Select
          aria-label="Environment"
          options={environments}
          value={environment}
          onValueChange={setEnvironment}
        />
        <Select aria-label="Status" options={statuses} value={status} onValueChange={setStatus} />
      </FilterBar>
      <ul className="border-border mt-3 rounded-md border">
        {rows.map((service) => (
          <li
            key={service.name}
            className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
          >
            <span className="text-text text-body font-mono">{service.name}</span>
            <span className="text-text-muted text-body-sm">
              {labelOf(environments, service.environment)} · {labelOf(statuses, service.status)}
            </span>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="text-text-muted text-body-sm px-3 py-2">No service matches.</li>
        )}
      </ul>
    </div>
  );
}
