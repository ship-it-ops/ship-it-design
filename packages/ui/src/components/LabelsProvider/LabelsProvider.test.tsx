import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { Alert } from '../../patterns/Alert';
import { Banner } from '../../patterns/Banner';
import { FormDrawer } from '../../patterns/FormDrawer';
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

interface Case {
  name: string;
  labelKey: keyof DefaultLabels;
  builtIn: string;
  /** The component, given `word` as its own prop. */
  element: (word?: string) => ReactElement;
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
];

describe.each(cases)('$name', ({ labelKey, builtIn, element, show, expectWord }) => {
  const renderShown = async (ui: ReactElement) => {
    render(ui);
    await show?.();
  };

  it('shows the built-in word with no provider and no prop', async () => {
    await renderShown(element());
    expectWord(builtIn);
  });

  it("shows the provider's word", async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>{element()}</LabelsProvider>,
    );
    expectWord('From provider');
  });

  it("shows its own prop over the provider's word", async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>
        {element('From prop')}
      </LabelsProvider>,
    );
    expectWord('From prop');
  });

  it('keeps an empty string given as its prop', async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'From provider' }}>{element('')}</LabelsProvider>,
    );
    expectWord('');
  });

  it('keeps an empty string given to the provider', async () => {
    await renderShown(<LabelsProvider labels={{ [labelKey]: '' }}>{element()}</LabelsProvider>);
    expectWord('');
  });

  it('shows the word of the nearest provider that sets it', async () => {
    await renderShown(
      <LabelsProvider labels={{ [labelKey]: 'Outermost' }}>
        <LabelsProvider labels={{ [labelKey]: 'Outer' }}>
          <LabelsProvider labels={{ [labelKey]: undefined }}>{element()}</LabelsProvider>
        </LabelsProvider>
      </LabelsProvider>,
    );
    expectWord('Outer');
  });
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
