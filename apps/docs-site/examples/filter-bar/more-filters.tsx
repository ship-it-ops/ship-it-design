'use client';

import { Field, FilterBar, MoreFilters, SearchInput, Select } from '@ship-it-ui/ui';
import { useEffect, useState } from 'react';

const services = [
  { name: 'checkout-api', environment: 'prod', status: 'running', region: 'eu', team: 'payments' },
  {
    name: 'checkout-worker',
    environment: 'staging',
    status: 'running',
    region: 'us',
    team: 'payments',
  },
  { name: 'search-indexer', environment: 'prod', status: 'paused', region: 'us', team: 'search' },
  { name: 'email-sender', environment: 'dev', status: 'failed', region: 'eu', team: 'platform' },
  { name: 'billing-api', environment: 'staging', status: 'paused', region: 'eu', team: 'payments' },
  { name: 'auth-gateway', environment: 'prod', status: 'running', region: 'us', team: 'platform' },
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

const regions = [
  { value: '', label: 'All regions' },
  { value: 'eu', label: 'Europe' },
  { value: 'us', label: 'Americas' },
];

const teams = [
  { value: '', label: 'All teams' },
  { value: 'payments', label: 'Payments' },
  { value: 'search', label: 'Search' },
  { value: 'platform', label: 'Platform' },
];

function labelOf(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

export default function Example() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [environment, setEnvironment] = useState('');
  const [status, setStatus] = useState('');
  // The filters behind More filters keep their values here, in the page: the
  // popover's content is removed while it is closed.
  const [region, setRegion] = useState('');
  const [team, setTeam] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().toLowerCase()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const rows = services.filter(
    (service) =>
      service.name.includes(search) &&
      (environment === '' || service.environment === environment) &&
      (status === '' || service.status === status) &&
      (region === '' || service.region === region) &&
      (team === '' || service.team === team),
  );
  const moreCount = [region, team].filter((value) => value !== '').length;
  const activeCount =
    [query, environment, status].filter((value) => value !== '').length + moreCount;

  return (
    <div className="w-full">
      <FilterBar
        activeCount={activeCount}
        onReset={() => {
          setQuery('');
          setSearch('');
          setEnvironment('');
          setStatus('');
          setRegion('');
          setTeam('');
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
        <MoreFilters count={moreCount}>
          <Field label="Region">
            <Select options={regions} value={region} onValueChange={setRegion} />
          </Field>
          <Field label="Team">
            <Select options={teams} value={team} onValueChange={setTeam} />
          </Field>
        </MoreFilters>
      </FilterBar>
      <ul className="border-border mt-3 rounded-md border">
        {rows.map((service) => (
          <li
            key={service.name}
            className="border-border flex items-center justify-between gap-3 border-b px-3 py-2 last:border-b-0"
          >
            <span className="text-text text-body font-mono">{service.name}</span>
            <span className="text-text-muted text-body-sm">
              {[
                labelOf(environments, service.environment),
                labelOf(statuses, service.status),
                labelOf(regions, service.region),
                labelOf(teams, service.team),
              ].join(' · ')}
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
