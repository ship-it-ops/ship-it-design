import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ToastProvider, useToast, type ToastInput, type ToastVariant } from './Toast';

function Trigger() {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: 'Hello', description: 'World' })}>fire</button>;
}

function InfoTrigger() {
  const { toast } = useToast();
  return <button onClick={() => toast({ variant: 'info', title: 'Heads up' })}>fire info</button>;
}

function VariantTrigger({ variant }: { variant: ToastVariant }) {
  const { toast } = useToast();
  return (
    <button onClick={() => toast({ variant, title: `A ${variant} toast` })}>fire {variant}</button>
  );
}

/** A button that raises `input` as a toast when clicked. */
function Raise({ label, input }: { label: string; input: ToastInput }) {
  const { toast } = useToast();
  return <button onClick={() => toast(input)}>{label}</button>;
}

/** The classes on `element` that set a text colour or size. */
const textClasses = (element: Element | null | undefined) =>
  Array.from(element?.classList ?? []).filter((name) => name.startsWith('text-'));

/**
 * Whether `text` is in a live region of the given politeness. Radix announces
 * each toast through a visually hidden region it portals into the body.
 */
const isAnnounced = (text: string, politeness: 'assertive' | 'polite') =>
  Array.from(document.body.querySelectorAll(`[aria-live="${politeness}"]`)).some((region) =>
    region.textContent?.includes(text),
  );

/** Clicks each button, by its text, in order. */
async function clickAll(...labels: string[]) {
  for (const label of labels) {
    await userEvent.click(screen.getByText(label));
  }
}

describe('Toast', () => {
  it('shows toast on demand', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire'));
    expect(await screen.findByText('Hello')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { baseElement } = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    // Fire the toast first — without this, axe runs against an empty Radix
    // viewport and never evaluates the live region, dismiss button, or contrast.
    await userEvent.click(screen.getByText('fire'));
    await screen.findByText('Hello');
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('draws the info variant with the info role', async () => {
    render(
      <ToastProvider>
        <InfoTrigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire info'));
    const title = await screen.findByText('Heads up');
    const root = title.closest('li');
    expect(root).toHaveClass('border-l-info');
    const glyph = root?.querySelector('.text-info');
    const icon = glyph?.querySelector('svg');
    expect(icon).toBeInTheDocument();
    expect(textClasses(icon)).toEqual([]);
    expect(glyph).not.toHaveTextContent('ℹ');
  });

  it.each<ToastVariant>(['default', 'info', 'ok', 'warn', 'err'])(
    'draws the %s variant glyph as an icon hidden from screen readers',
    async (variant) => {
      render(
        <ToastProvider>
          <VariantTrigger variant={variant} />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText(`fire ${variant}`));
      const title = await screen.findByText(`A ${variant} toast`);
      const glyph = title.closest('li')?.querySelector(':scope > span');
      expect(glyph).toHaveAttribute('aria-hidden', 'true');
      const icon = glyph?.querySelector('svg');
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(glyph?.textContent).toBe('');
    },
  );

  it('has no a11y violations (info variant)', async () => {
    const { baseElement } = render(
      <ToastProvider>
        <InfoTrigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire info'));
    await screen.findByText('Heads up');
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('announces an error toast assertively', async () => {
    render(
      <ToastProvider>
        <Raise label="raise" input={{ variant: 'err', title: 'Sync failed' }} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('raise'));
    await waitFor(() => expect(isAnnounced('Sync failed', 'assertive')).toBe(true));
    expect(isAnnounced('Sync failed', 'polite')).toBe(false);
  });

  it('announces an ok toast politely', async () => {
    render(
      <ToastProvider>
        <Raise label="raise" input={{ variant: 'ok', title: 'Schema saved' }} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('raise'));
    await waitFor(() => expect(isAnnounced('Schema saved', 'polite')).toBe(true));
    expect(isAnnounced('Schema saved', 'assertive')).toBe(false);
  });

  describe('max', () => {
    it('removes the oldest toast when one more would pass the cap', async () => {
      render(
        <ToastProvider max={2}>
          <Raise label="raise 1" input={{ title: 'First' }} />
          <Raise label="raise 2" input={{ title: 'Second' }} />
          <Raise label="raise 3" input={{ title: 'Third' }} />
        </ToastProvider>,
      );
      await clickAll('raise 1', 'raise 2', 'raise 3');
      expect(await screen.findByText('Third')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
      expect(screen.queryByText('First')).not.toBeInTheDocument();
    });

    it('keeps a toast with duration 0 and removes the oldest that closes on its own', async () => {
      render(
        <ToastProvider max={2}>
          <Raise label="raise 1" input={{ title: 'First', duration: 0 }} />
          <Raise label="raise 2" input={{ title: 'Second' }} />
          <Raise label="raise 3" input={{ title: 'Third' }} />
        </ToastProvider>,
      );
      await clickAll('raise 1', 'raise 2', 'raise 3');
      expect(await screen.findByText('Third')).toBeInTheDocument();
      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.queryByText('Second')).not.toBeInTheDocument();
    });

    it('removes the oldest toast when every toast has duration 0', async () => {
      render(
        <ToastProvider max={2}>
          <Raise label="raise 1" input={{ title: 'First', duration: 0 }} />
          <Raise label="raise 2" input={{ title: 'Second', duration: 0 }} />
          <Raise label="raise 3" input={{ title: 'Third', duration: 0 }} />
        </ToastProvider>,
      );
      await clickAll('raise 1', 'raise 2', 'raise 3');
      expect(await screen.findByText('Third')).toBeInTheDocument();
      expect(screen.getByText('Second')).toBeInTheDocument();
      expect(screen.queryByText('First')).not.toBeInTheDocument();
    });

    it('removes nothing when a toast replaces another by its id', async () => {
      render(
        <ToastProvider max={2}>
          <Raise label="raise 1" input={{ title: 'First' }} />
          <Raise label="raise 2" input={{ id: 'save', title: 'Saving' }} />
          <Raise label="raise again" input={{ id: 'save', title: 'Saved' }} />
        </ToastProvider>,
      );
      await clickAll('raise 1', 'raise 2', 'raise again');
      expect(await screen.findByText('Saved')).toBeInTheDocument();
      expect(screen.getByText('First')).toBeInTheDocument();
      expect(screen.queryByText('Saving')).not.toBeInTheDocument();
    });

    it('shows five toasts by default', async () => {
      const titles = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];
      render(
        <ToastProvider>
          {titles.map((title) => (
            <Raise key={title} label={`raise ${title}`} input={{ title }} />
          ))}
        </ToastProvider>,
      );
      await clickAll(...titles.map((title) => `raise ${title}`));
      expect(await screen.findByText('Six')).toBeInTheDocument();
      expect(screen.queryByText('One')).not.toBeInTheDocument();
      for (const title of titles.slice(1)) {
        expect(screen.getByText(title)).toBeInTheDocument();
      }
    });

    it('treats a max below 1 as 1', async () => {
      render(
        <ToastProvider max={0}>
          <Raise label="raise 1" input={{ title: 'First' }} />
          <Raise label="raise 2" input={{ title: 'Second' }} />
        </ToastProvider>,
      );
      await clickAll('raise 1', 'raise 2');
      expect(await screen.findByText('Second')).toBeInTheDocument();
      expect(screen.queryByText('First')).not.toBeInTheDocument();
    });
  });
});
