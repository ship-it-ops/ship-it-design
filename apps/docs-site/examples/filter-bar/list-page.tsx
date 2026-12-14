'use client';

import {
  Badge,
  Button,
  DataState,
  EmptyState,
  Field,
  FilterBar,
  LinkProvider,
  MoreFilters,
  RecordRow,
  SearchInput,
  Select,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useEffect, useRef, useState } from 'react';

type Status = 'running' | 'paused' | 'failed';

interface Service {
  id: string;
  name: string;
  owner: string;
  status: Status;
  deployed: string;
}

const services: ReadonlyArray<Service> = [
  { id: 's1', name: 'checkout-api', owner: 'payments', status: 'running', deployed: '2h ago' },
  { id: 's2', name: 'billing-worker', owner: 'payments', status: 'paused', deployed: '1d ago' },
  { id: 's3', name: 'search-indexer', owner: 'search', status: 'running', deployed: '3d ago' },
  { id: 's4', name: 'email-sender', owner: 'platform', status: 'failed', deployed: '20m ago' },
];

const statuses = [
  { value: '', label: 'All statuses' },
  { value: 'running', label: 'Running' },
  { value: 'paused', label: 'Paused' },
  { value: 'failed', label: 'Failed' },
];

const owners = [
  { value: '', label: 'All owners' },
  { value: 'payments', label: 'Payments' },
  { value: 'search', label: 'Search' },
  { value: 'platform', label: 'Platform' },
];

const badgeVariant = { running: 'ok', paused: 'warn', failed: 'err' } as const;

const emptyLabel = 'No service matches these filters';

function labelOf(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

// Stands in for an app's router link, so the preview shows the record a row
// opens instead of leaving the page. An app defines its own adapter once, at
// module scope, and wraps the whole app in `LinkProvider`.
const OpenContext = createContext<(href: string) => void>(() => {});

const PreviewLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function PreviewLink(
  { href, onClick, children, ...props },
  ref,
) {
  const open = useContext(OpenContext);
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // Like a router link, leave a modified click to the browser.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(href);
      }}
    >
      {children}
    </a>
  );
});

export default function Example() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  // The owner filter sits behind More filters, whose content is removed while
  // the popover is closed, so its value is kept here.
  const [owner, setOwner] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  // The record a row opened, shown as the current one.
  const [opened, setOpened] = useState<string | null>(null);

  // Filter by a copy of the search taken once typing pauses. The status line
  // is announced each time it changes, and a count that changed on every
  // keystroke would be read out on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().toLowerCase()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const rows = services.filter(
    (service) =>
      service.name.includes(search) &&
      (status === '' || service.status === status) &&
      (owner === '' || service.owner === owner),
  );
  const moreCount = owner === '' ? 0 : 1;
  const activeCount = [query, status, owner].filter((value) => value !== '').length;
  // Empty, not "0 services", when nothing matches: `DataState` announces the
  // empty state itself, and both changing at once would be read out twice. The
  // region stays in the page, so the next count is still read.
  const resultStatus =
    rows.length === 0 ? '' : rows.length === 1 ? '1 service' : `${rows.length} services`;

  function reset() {
    setQuery('');
    setSearch('');
    setStatus('');
    setOwner('');
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <FilterBar activeCount={activeCount} onReset={reset} status={resultStatus}>
        <SearchInput
          ref={searchRef}
          placeholder="Search services"
          width={220}
          shortcut=""
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select aria-label="Status" options={statuses} value={status} onValueChange={setStatus} />
        <MoreFilters count={moreCount}>
          <Field label="Owner">
            <Select options={owners} value={owner} onValueChange={setOwner} />
          </Field>
        </MoreFilters>
      </FilterBar>
      <DataState
        empty={rows.length === 0}
        emptyLabel={emptyLabel}
        emptyState={
          <EmptyState
            icon="⌕"
            title={emptyLabel}
            description="Try another search, or clear the filters to see every service."
            action={
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  reset();
                  // This button disappears with the empty state once the list
                  // comes back, and the keyboard user's focus would drop to
                  // the page. Move it to the search field instead.
                  searchRef.current?.focus();
                }}
              >
                Clear filters
              </Button>
            }
          />
        }
      >
        <OpenContext.Provider value={setOpened}>
          <LinkProvider component={PreviewLink}>
            <ul className="border-border divide-border m-0 list-none divide-y overflow-hidden rounded-[var(--card-radius)] border p-0">
              {rows.map((service) => {
                const href = `/services/${service.id}`;
                return (
                  <li key={service.id}>
                    <RecordRow
                      title={service.name}
                      href={href}
                      current={opened === href}
                      subtitle={labelOf(owners, service.owner)}
                      status={
                        <Badge variant={badgeVariant[service.status]} size="sm" dot>
                          {labelOf(statuses, service.status)}
                        </Badge>
                      }
                      meta={service.deployed}
                    />
                  </li>
                );
              })}
            </ul>
          </LinkProvider>
        </OpenContext.Provider>
      </DataState>
    </div>
  );
}
