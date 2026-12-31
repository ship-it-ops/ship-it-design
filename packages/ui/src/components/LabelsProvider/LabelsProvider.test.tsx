import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { Alert } from '../../patterns/Alert';
import { Banner } from '../../patterns/Banner';
import { DataState } from '../../patterns/DataState';
import {
  DataTable,
  DataTableSortSelect,
  type DataTableColumn,
  type DataTableSort,
} from '../../patterns/DataTable';
import { ErrorState } from '../../patterns/ErrorState';
import { FormDrawer } from '../../patterns/FormDrawer';
import { LoadingState } from '../../patterns/LoadingState';
import { Dialog, Drawer } from '../Dialog';
import { TextLink } from '../TextLink';
import { ToastProvider, useToast } from '../Toast';

import { LabelsProvider, useDefaultLabels, type DefaultLabels } from './LabelsProvider';

const BUILT_IN: DefaultLabels = {
  loading: 'Reading your world.',
  loaded: 'Loaded.',
  empty: 'Nothing to show',
  errorTitle: 'We lost the thread.',
  reference: 'Reference',
  retry: 'Retry',
  close: 'Close',
  dismiss: 'Dismiss',
  externalLink: 'opens in a new tab',
  sortBy: 'Sort by',
  defaultOrder: 'Default order',
  sortAscending: 'Sort ascending',
  sortDescending: 'Sort descending',
};

function RaiseToast() {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: 'Saved' })}>raise</button>;
}

const raiseToast = () => userEvent.click(screen.getByRole('button', { name: 'raise' }));

const noop = () => {};

/** Finds the one icon button, whose only name is its `aria-label`. */
const expectButtonLabel = (word: string) => {
  const labelled = screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-label'));
  expect(labelled).toHaveLength(1);
  expect(labelled[0]).toHaveAttribute('aria-label', word);
};

interface Service {
  name: string;
}

const columns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Name', accessor: (row) => row.name, hideBelow: 'md' },
];

const services: Service[] = [{ name: 'api' }, { name: 'web' }];

const sortSelect = (
  sort: DataTableSort | null,
  words: { label?: string; unsortedLabel?: string } = {},
) => <DataTableSortSelect columns={columns} sort={sort} onSortChange={noop} {...words} />;

/** Content with nothing to focus, so `DataState` announces that it loaded. */
function RetriedState({ loadedLabel }: { loadedLabel?: string }) {
  const [failed, setFailed] = useState(true);
  return (
    <DataState error={failed} onRetry={() => setFailed(false)} loadedLabel={loadedLabel}>
      <p>Content</p>
    </DataState>
  );
}

/** Waits until a status region takes its text, a tenth of a second after it mounts. */
const statusRegionReady = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });

/** The word is in the state `DataState` shows and in its announcement. */
const expectShownAndAnnounced = (word: string) => {
  const status = screen.getByRole('status');
  expect(status.textContent).toBe(word);
  expect(status.nextElementSibling?.textContent).toBe(word);
};

interface Case {
  name: string;
  labelKey: keyof DefaultLabels;
  builtIn: string;
  /** The component, given `word` as its own prop. */
  element: (word?: string) => ReactElement;
  /** Whether the component has a prop of its own for the word. Default `true`. */
  hasProp?: boolean;
  /** What to do after the render for the word to show. */
  show?: () => Promise<void>;
  expectWord: (word: string) => void;
}

const cases: Case[] = [
  {
    name: 'Dialog',
    labelKey: 'close',
    builtIn: 'Close',
    element: (word) => (
      <Dialog open title="Title" closeButton closeLabel={word}>
        Body
      </Dialog>
    ),
    expectWord: expectButtonLabel,
  },
  {
    name: 'Drawer',
    labelKey: 'close',
    builtIn: 'Close',
    element: (word) => (
      <Drawer open title="Title" closeLabel={word}>
        Body
      </Drawer>
    ),
    expectWord: expectButtonLabel,
  },
  {
    name: 'FormDrawer',
    labelKey: 'close',
    builtIn: 'Close',
    element: (word) => (
      <FormDrawer open onOpenChange={noop} title="Title" onSubmit={noop} closeLabel={word}>
        Body
      </FormDrawer>
    ),
    expectWord: expectButtonLabel,
  },
  {
    name: 'Alert',
    labelKey: 'dismiss',
    builtIn: 'Dismiss',
    element: (word) => <Alert title="Title" onDismiss={noop} dismissLabel={word} />,
    expectWord: expectButtonLabel,
  },
  {
    name: 'Banner',
    labelKey: 'dismiss',
    builtIn: 'Dismiss',
    element: (word) => (
      <Banner onDismiss={noop} dismissLabel={word}>
        Body
      </Banner>
    ),
    expectWord: expectButtonLabel,
  },
  {
    // The provider goes around this element, so it is outside `ToastProvider`.
    name: 'a toast',
    labelKey: 'dismiss',
    builtIn: 'Dismiss',
    element: (word) => (
      <ToastProvider dismissLabel={word}>
        <RaiseToast />
      </ToastProvider>
    ),
    show: raiseToast,
    expectWord: expectButtonLabel,
  },
  {
    name: 'TextLink',
    labelKey: 'externalLink',
    builtIn: 'opens in a new tab',
    element: (word) => (
      <TextLink href="https://example.com" external externalLabel={word}>
        Docs
      </TextLink>
    ),
    expectWord: (word) =>
      expect(screen.getByRole('link', { name: `Docs (${word})` })).toBeInTheDocument(),
  },
  {
    name: 'LoadingState',
    labelKey: 'loading',
    builtIn: 'Reading your world.',
    element: (word) => <LoadingState label={word} />,
    expectWord: (word) => expect(screen.getByRole('status').textContent).toBe(word),
  },
  {
    name: 'DataState, loading',
    labelKey: 'loading',
    builtIn: 'Reading your world.',
    element: (word) => <DataState loading loadingLabel={word} />,
    show: statusRegionReady,
    expectWord: expectShownAndAnnounced,
  },
  {
    name: 'DataState, empty',
    labelKey: 'empty',
    builtIn: 'Nothing to show',
    element: (word) => <DataState empty emptyLabel={word} />,
    show: statusRegionReady,
    expectWord: expectShownAndAnnounced,
  },
  {
    name: 'DataState, loaded after a retry',
    labelKey: 'loaded',
    builtIn: 'Loaded.',
    element: (word) => <RetriedState loadedLabel={word} />,
    show: async () => {
      await statusRegionReady();
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    },
    expectWord: (word) => expect(screen.getByRole('status').textContent).toBe(word),
  },
  {
    name: 'DataTable, loading',
    labelKey: 'loading',
    builtIn: 'Reading your world.',
    element: (word) => (
      <DataTable
        data={services}
        columns={columns}
        rowKey={(row) => row.name}
        loading
        loadingLabel={word}
      />
    ),
    expectWord: (word) => expect(screen.getAllByRole('row')[1]?.textContent).toBe(word),
  },
  {
    name: 'ErrorState, title',
    labelKey: 'errorTitle',
    builtIn: 'We lost the thread.',
    element: (word) => <ErrorState title={word} />,
    expectWord: (word) => expect(screen.getByRole('heading').textContent).toBe(word),
  },
  {
    name: 'ErrorState, reference',
    labelKey: 'reference',
    builtIn: 'Reference',
    element: (word) => <ErrorState title="Title" reference="req_1" referenceLabel={word} />,
    expectWord: (word) => expect(screen.getByRole('alert').textContent).toBe(`Title${word}: req_1`),
  },
  {
    name: 'ErrorState, retry',
    labelKey: 'retry',
    builtIn: 'Retry',
    element: (word) => <ErrorState onRetry={noop} retryLabel={word} />,
    expectWord: (word) => expect(screen.getByRole('button').textContent).toBe(word),
  },
  {
    name: 'DataTableSortSelect, name',
    labelKey: 'sortBy',
    builtIn: 'Sort by',
    element: (word) => sortSelect(null, { label: word }),
    expectWord: (word) => expect(screen.getByRole('combobox')).toHaveAttribute('aria-label', word),
  },
  {
    name: 'DataTableSortSelect, no sort',
    labelKey: 'defaultOrder',
    builtIn: 'Default order',
    element: (word) => sortSelect(null, { unsortedLabel: word }),
    expectWord: (word) => expect(screen.getByRole('combobox').textContent).toBe(word),
  },
  {
    name: 'DataTableSortSelect, sorted descending',
    labelKey: 'sortAscending',
    builtIn: 'Sort ascending',
    element: () => sortSelect({ key: 'name', direction: 'desc' }),
    hasProp: false,
    expectWord: (word) =>
      expect(screen.getByRole('combobox').nextElementSibling).toHaveAttribute('aria-label', word),
  },
  {
    name: 'DataTableSortSelect, sorted ascending',
    labelKey: 'sortDescending',
    builtIn: 'Sort descending',
    element: () => sortSelect({ key: 'name', direction: 'asc' }),
    hasProp: false,
    expectWord: (word) =>
      expect(screen.getByRole('combobox').nextElementSibling).toHaveAttribute('aria-label', word),
  },
];

const casesWithProp = cases.filter(({ hasProp = true }) => hasProp);

/** Renders `ui` and does what the case needs for its word to show. */
const renderShown = async (ui: ReactElement, show: Case['show']) => {
  render(ui);
  await show?.();
};

describe.each(cases)('$name', ({ labelKey, builtIn, element, show, expectWord }) => {
  it('shows the built-in word with no provider and no prop', async () => {
    await renderShown(element(), show);
    expectWord(builtIn);
  });

  it("shows the provider's word", async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>{element()}</LabelsProvider>,
      show,
    );
    expectWord('From provider');
  });

  it('keeps an empty string given to the provider', async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: '' }}>{element()}</LabelsProvider>,
      show,
    );
    expectWord('');
  });

  it('shows the word of the nearest provider that sets it', async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'Outermost' }}>
        <LabelsProvider labels={{ [labelKey]: 'Outer' }}>
          <LabelsProvider labels={{ [labelKey]: undefined }}>{element()}</LabelsProvider>
        </LabelsProvider>
      </LabelsProvider>,
      show,
    );
    expectWord('Outer');
  });
});

describe.each(casesWithProp)('$name, given its own prop', (testCase) => {
  const { labelKey, element, show, expectWord } = testCase;

  it("shows its own prop over the provider's word", async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>
        {element('From prop')}
      </LabelsProvider>,
      show,
    );
    expectWord('From prop');
  });

  it('keeps an empty string given as its prop', async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>{element('')}</LabelsProvider>,
      show,
    );
    expectWord('');
  });
});

it('shows no title in an ErrorState given null, whatever the provider says', () => {
  render(
    <LabelsProvider labels={{ errorTitle: 'From provider' }}>
      <ErrorState title={null} description="Try later." />
    </LabelsProvider>,
  );
  expect(screen.getByRole('alert').textContent).toBe('Try later.');
});

it("gives the sort select inside a DataTable the provider's words", async () => {
  const user = userEvent.setup();
  render(
    <LabelsProvider
      labels={{
        sortBy: 'Trier par',
        defaultOrder: 'Ordre initial',
        sortAscending: 'Tri croissant',
        sortDescending: 'Tri décroissant',
      }}
    >
      <DataTable
        data={services}
        columns={columns}
        rowKey={(row) => row.name}
        defaultSort={{ key: 'name', direction: 'asc' }}
        sortSelect
      />
    </LabelsProvider>,
  );

  await user.click(screen.getByRole('button', { name: 'Tri décroissant' }));
  expect(screen.getByRole('button', { name: 'Tri croissant' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Tri décroissant' })).not.toBeInTheDocument();

  await user.click(screen.getByRole('combobox', { name: 'Trier par' }));
  const options = within(await screen.findByRole('listbox')).getAllByRole('option');
  expect(options.map((option) => option.textContent)).toEqual(['Ordre initial', 'Name']);
});

describe('useDefaultLabels', () => {
  it('returns the built-in words with no provider', () => {
    const { result } = renderHook(() => useDefaultLabels());
    expect(result.current).toEqual(BUILT_IN);
  });

  it("adds a provider's words to those of the provider around it", () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <LabelsProvider labels={{ close: 'Fermer', retry: 'Réessayer' }}>
        <LabelsProvider labels={{ close: 'Quitter', retry: undefined, empty: '' }}>
          {children}
        </LabelsProvider>
      </LabelsProvider>
    );
    const { result } = renderHook(() => useDefaultLabels(), { wrapper });
    expect(result.current).toEqual({
      ...BUILT_IN,
      close: 'Quitter',
      retry: 'Réessayer',
      empty: '',
    });
  });

  it('returns the same object when the provider re-renders with the same labels', () => {
    const labels = { close: 'Fermer' };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <LabelsProvider labels={labels}>{children}</LabelsProvider>
    );
    const { result, rerender } = renderHook(() => useDefaultLabels(), { wrapper });
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it('follows a change of labels', () => {
    const Word = () => <p>{useDefaultLabels().close}</p>;
    const { rerender } = render(
      <LabelsProvider labels={{ close: 'Fermer' }}>
        <Word />
      </LabelsProvider>,
    );
    rerender(
      <LabelsProvider labels={{ close: 'Cerrar' }}>
        <Word />
      </LabelsProvider>,
    );
    expect(screen.getByText('Cerrar')).toBeInTheDocument();
  });
});
