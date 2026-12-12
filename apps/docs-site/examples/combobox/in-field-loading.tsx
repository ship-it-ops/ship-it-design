import { useEffect, useState } from 'react';
import { Combobox, Field } from '@ship-it-ui/ui';

const REPOS = [
  'repo:shipit-api',
  'repo:shipit-web',
  'repo:shipit-ingest',
  'repo:shipit-graph',
  'repo:shipit-cli',
  'repo:shipit-docs',
];

export default function Example() {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Stand-in for a request: the results for the query arrive after a short delay.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setOptions(REPOS.filter((repo) => repo.includes(query.toLowerCase())));
      setLoading(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="w-64">
      <Field label="Repository" hint="Results load as you type.">
        {(p) => (
          <Combobox
            options={options}
            loading={loading}
            onQueryChange={(next) => {
              setQuery(next);
              setLoading(true);
            }}
            placeholder="Search repos…"
            width="100%"
            {...p}
          />
        )}
      </Field>
    </div>
  );
}
