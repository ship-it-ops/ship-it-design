import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { AlertDialog, Dialog, Drawer } from '../Dialog';
import { DirectionProvider } from '../DirectionProvider';

import { toast, ToastProvider, useToast, type ToastInput, type ToastVariant } from './Toast';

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
    // The accent edge is on the start side, where the glyph is.
    expect(root).toHaveClass('border-s-[2px]', 'border-s-info');
    expect(root).not.toHaveClass('border-l-[2px]');
    expect(root).not.toHaveClass('border-l-info');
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

  describe('reading direction', () => {
    /** The list the toasts are drawn in, inside the region Radix names. */
    const viewport = () =>
      within(screen.getByRole('region', { name: 'Notifications (F8)' })).getByRole('list');

    async function raisedToast() {
      await userEvent.click(screen.getByText('fire'));
      return (await screen.findByText('Hello')).closest('li');
    }

    it('puts the toasts in the end corner, not the right one', () => {
      render(<ToastProvider>app</ToastProvider>);
      expect(viewport()).toHaveClass('end-5', 'bottom-5');
      expect(viewport()).not.toHaveClass('right-5');
    });

    it('is swiped to the right with no provider and no dir on html', async () => {
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      expect(await raisedToast()).toHaveAttribute('data-swipe-direction', 'right');
    });

    it('is swiped to the left under a right-to-left DirectionProvider', async () => {
      render(
        <div dir="rtl">
          <DirectionProvider dir="rtl">
            <ToastProvider>
              <Trigger />
            </ToastProvider>
          </DirectionProvider>
        </div>,
      );
      expect(await raisedToast()).toHaveAttribute('data-swipe-direction', 'left');
    });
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

  describe('under a dialog', () => {
    /** Raises a toast with an "Undo" button, and opens a modal dialog. */
    function ToastThenDialog({ onUndo }: { onUndo: () => void }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Raise
            label="raise"
            input={{ title: 'Saved', action: <button onClick={onUndo}>Undo</button> }}
          />
          <button onClick={() => setOpen(true)}>open dialog</button>
          <Dialog open={open} onOpenChange={setOpen} title="Settings" />
        </>
      );
    }

    it('gives a toast pointer events of its own', async () => {
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText('fire'));
      const root = (await screen.findByText('Hello')).closest('li');
      expect(root?.style.pointerEvents).toBe('auto');
    });

    it('takes a click on the action of a toast that was showing, and leaves the dialog open', async () => {
      const onUndo = vi.fn();
      render(
        <ToastProvider>
          <ToastThenDialog onUndo={onUndo} />
        </ToastProvider>,
      );
      await clickAll('raise', 'open dialog');
      expect(await screen.findByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
      // By text: the open dialog hides the rest of the page from role queries.
      await userEvent.click(screen.getByText('Undo'));
      expect(onUndo).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
    });
  });

  describe('reached by keyboard from a modal', () => {
    /** Radix moves focus in zero-delay timers. */
    const settleFocus = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

    const viewport = () => screen.getByText('Save failed').closest('ol');

    type Modal = 'dialog' | 'alert dialog' | 'drawer';

    /** A page button that opens the modal, and a "Save" in it that raises a toast that stays. */
    function SaveInModal({ modal, onRetry }: { modal: Modal; onRetry?: () => void }) {
      const { toast } = useToast();
      const [open, setOpen] = useState(false);
      const [saving, setSaving] = useState(false);
      const save = () =>
        toast({
          variant: 'err',
          title: 'Save failed',
          duration: 0,
          action: <button onClick={onRetry}>Retry</button>,
        });
      const shared = { open, onOpenChange: setOpen, title: 'Settings' };
      const body = (
        <>
          <button onClick={save}>Save</button>
          {!saving && (
            <button
              onClick={() => {
                save();
                setSaving(true);
              }}
            >
              Save and go
            </button>
          )}
        </>
      );
      return (
        <>
          <button onClick={() => setOpen(true)}>open</button>
          {modal === 'dialog' && <Dialog {...shared}>{body}</Dialog>}
          {modal === 'alert dialog' && <AlertDialog {...shared}>{body}</AlertDialog>}
          {modal === 'drawer' && <Drawer {...shared}>{body}</Drawer>}
        </>
      );
    }

    async function openAndSave(modal: Modal, onRetry?: () => void) {
      render(
        <ToastProvider>
          <SaveInModal modal={modal} onRetry={onRetry} />
        </ToastProvider>,
      );
      await clickAll('open', 'Save');
      await screen.findByText('Save failed');
      expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    }

    const queryModal = (modal: Modal) =>
      screen.queryByRole(modal === 'alert dialog' ? 'alertdialog' : 'dialog', { name: 'Settings' });

    it.each<Modal>(['dialog', 'alert dialog', 'drawer'])(
      'moves to the toasts on F8 and back into an open %s on Escape',
      async (modal) => {
        const onRetry = vi.fn();
        await openAndSave(modal, onRetry);

        await userEvent.keyboard('[F8]');
        await settleFocus();
        expect(viewport()).toHaveFocus();

        // The toast itself is the first stop, its action the second.
        await userEvent.tab();
        await userEvent.tab();
        await settleFocus();
        expect(screen.getByText('Retry')).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(onRetry).toHaveBeenCalledTimes(1);

        await userEvent.keyboard('{Escape}');
        await settleFocus();
        expect(queryModal(modal)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
        expect(screen.getByText('Save failed')).toBeInTheDocument();

        await userEvent.keyboard('[F8]');
        await settleFocus();
        await userEvent.keyboard('{Escape}');
        await settleFocus();
        expect(queryModal(modal)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
      },
    );

    it('returns on Escape after Tab has gone past the last button of the toasts', async () => {
      await openAndSave('dialog');
      await userEvent.keyboard('[F8]');
      for (let presses = 0; presses < 6; presses += 1) await userEvent.tab();
      await settleFocus();
      expect(viewport()).toContainElement(document.activeElement as HTMLElement);
      await userEvent.keyboard('{Escape}');
      await settleFocus();
      expect(queryModal('dialog')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    });

    it('returns to the dialog itself when the control focus came from has gone', async () => {
      render(
        <ToastProvider>
          <SaveInModal modal="dialog" />
        </ToastProvider>,
      );
      await clickAll('open', 'Save and go');
      await screen.findByText('Save failed');
      await userEvent.keyboard('[F8]');
      await settleFocus();
      expect(viewport()).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      await settleFocus();
      expect(queryModal('dialog')).toHaveFocus();
    });

    it('opens and closes a dialog with no provider around it', async () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<Dialog open onOpenChange={onOpenChange} title="Settings" />);
      expect(await screen.findByRole('dialog', { name: 'Settings' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
      rerender(<Dialog open={false} onOpenChange={onOpenChange} title="Settings" />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('leaves F8 and Escape to Radix when no modal is open, also after one has closed', async () => {
      render(
        <ToastProvider>
          <SaveInModal modal="dialog" />
        </ToastProvider>,
      );
      await clickAll('open', 'Save');
      await screen.findByText('Save failed');
      await userEvent.keyboard('[F8]{Escape}');
      // Back in the dialog. The toast, raised after it, is the top layer.
      await userEvent.keyboard('{Escape}{Escape}');
      await waitFor(() => expect(queryModal('dialog')).not.toBeInTheDocument());
      await settleFocus();
      act(() => {
        toast({ title: 'Save failed', duration: 0 });
      });
      await screen.findByText('Save failed');
      await userEvent.keyboard('[F8]');
      expect(viewport()).toHaveFocus();
      await userEvent.tab();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByText('Save failed')).not.toBeInTheDocument();
    });
  });

  describe('duration', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });

    it('keeps a toast with duration 0 until it is dismissed', () => {
      render(
        <ToastProvider>
          <Raise label="raise" input={{ title: 'Stays', duration: 0 }} />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByText('raise'));
      advance(10_000);
      expect(screen.getByText('Stays')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(screen.queryByText('Stays')).not.toBeInTheDocument();
    });

    it('takes the duration of its variant, and 4000 for a variant not listed', () => {
      render(
        <ToastProvider durations={{ ok: 1000 }}>
          <VariantTrigger variant="ok" />
          <VariantTrigger variant="warn" />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByText('fire ok'));
      fireEvent.click(screen.getByText('fire warn'));
      advance(1500);
      expect(screen.queryByText('A ok toast')).not.toBeInTheDocument();
      expect(screen.getByText('A warn toast')).toBeInTheDocument();
      advance(3000);
      expect(screen.queryByText('A warn toast')).not.toBeInTheDocument();
    });

    it('prefers the duration of the toast to that of its variant', () => {
      render(
        <ToastProvider durations={{ ok: 1000 }}>
          <Raise label="raise" input={{ variant: 'ok', title: 'Longer', duration: 8000 }} />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByText('raise'));
      advance(7500);
      expect(screen.getByText('Longer')).toBeInTheDocument();
      advance(1000);
      expect(screen.queryByText('Longer')).not.toBeInTheDocument();
    });

    it('removes a toast that closes on its own before one whose variant stays', () => {
      render(
        <ToastProvider max={2} durations={{ err: 0 }}>
          <VariantTrigger variant="err" />
          <VariantTrigger variant="ok" />
          <VariantTrigger variant="info" />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByText('fire err'));
      fireEvent.click(screen.getByText('fire ok'));
      fireEvent.click(screen.getByText('fire info'));
      expect(screen.getByText('A err toast')).toBeInTheDocument();
      expect(screen.queryByText('A ok toast')).not.toBeInTheDocument();
      expect(screen.getByText('A info toast')).toBeInTheDocument();
    });

    it('keeps the same toast function when durations changes, and applies the new ones', () => {
      const seen: unknown[] = [];
      function RecordToast() {
        const { toast } = useToast();
        useEffect(() => {
          seen.push(toast);
        });
        return null;
      }
      const app = (ok: number) => (
        <ToastProvider durations={{ ok }}>
          <RecordToast />
          <VariantTrigger variant="ok" />
        </ToastProvider>
      );
      const { rerender } = render(app(8000));
      rerender(app(1000));
      expect(seen).toHaveLength(2);
      expect(seen[1]).toBe(seen[0]);
      fireEvent.click(screen.getByText('fire ok'));
      advance(1500);
      expect(screen.queryByText('A ok toast')).not.toBeInTheDocument();
    });
  });

  describe('labels', () => {
    it('names the dismiss button with dismissLabel', async () => {
      render(
        <ToastProvider dismissLabel="Close message">
          <Trigger />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText('fire'));
      expect(await screen.findByRole('button', { name: 'Close message' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument();
    });

    it('names the region of the toasts with viewportLabel, with its key filled in', () => {
      render(<ToastProvider viewportLabel="Messages ({hotkey})">app</ToastProvider>);
      expect(screen.getByRole('region', { name: 'Messages (F8)' })).toBeInTheDocument();
    });

    it('announces label before the toast', async () => {
      render(
        <ToastProvider label="Message">
          <Trigger />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText('fire'));
      await waitFor(() => expect(isAnnounced('Message Hello', 'polite')).toBe(true));
    });

    it('keeps the default labels when none is given', async () => {
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText('fire'));
      expect(await screen.findByRole('button', { name: 'Dismiss' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Notifications (F8)' })).toBeInTheDocument();
      await waitFor(() => expect(isAnnounced('Notification Hello', 'polite')).toBe(true));
    });
  });
});

describe('toast()', () => {
  beforeEach(() => {
    // `toast()` keeps its store on `globalThis`; start every test with no
    // toast held over from another.
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('@ship-it-ui/ui/toast-store')];
  });

  /** Raises a toast titled `title` with `toast()` from its own mount effect. */
  function RaiseOnMount({ title }: { title: string }) {
    useEffect(() => {
      toast({ title });
    }, [title]);
    return null;
  }

  it('shows a toast in the mounted provider', async () => {
    render(<ToastProvider>app</ToastProvider>);
    act(() => {
      toast({ title: 'Saved from outside' });
    });
    expect(await screen.findByText('Saved from outside')).toBeInTheDocument();
  });

  it('shows a toast raised before any provider mounts once one does', async () => {
    toast({ title: 'Raised early' });
    render(<ToastProvider>app</ToastProvider>);
    expect(await screen.findByText('Raised early')).toBeInTheDocument();
  });

  it('shows a toast a child raises in its mount effect in the provider around it', async () => {
    // A provider mounted earlier would receive the toast if the child's effect
    // ran before the provider around it had subscribed.
    const earlier = render(<ToastProvider>earlier</ToastProvider>);
    const around = render(
      <ToastProvider>
        <RaiseOnMount title="Raised on mount" />
      </ToastProvider>,
    );
    expect(await within(around.container).findByText('Raised on mount')).toBeInTheDocument();
    expect(within(earlier.container).queryByText('Raised on mount')).not.toBeInTheDocument();
  });

  it('shows a toast only in the later-mounted of two providers', async () => {
    const earlier = render(<ToastProvider>earlier</ToastProvider>);
    const later = render(<ToastProvider>later</ToastProvider>);
    act(() => {
      toast({ title: 'Shown once' });
    });
    expect(await within(later.container).findByText('Shown once')).toBeInTheDocument();
    expect(within(earlier.container).queryByText('Shown once')).not.toBeInTheDocument();
  });

  it('keeps the later-mounted provider in front when the earlier one changes max', async () => {
    const earlier = render(<ToastProvider max={5}>earlier</ToastProvider>);
    const later = render(<ToastProvider>later</ToastProvider>);
    earlier.rerender(<ToastProvider max={3}>earlier</ToastProvider>);
    act(() => {
      toast({ title: 'Still the later one' });
    });
    expect(await within(later.container).findByText('Still the later one')).toBeInTheDocument();
    expect(within(earlier.container).queryByText('Still the later one')).not.toBeInTheDocument();
  });

  it('removes a toast with toast.dismiss(id)', async () => {
    render(<ToastProvider>app</ToastProvider>);
    let id = '';
    act(() => {
      id = toast({ title: 'Soon gone', duration: 0 });
    });
    expect(await screen.findByText('Soon gone')).toBeInTheDocument();
    act(() => {
      toast.dismiss(id);
    });
    await waitFor(() => expect(screen.queryByText('Soon gone')).not.toBeInTheDocument());
  });

  it('keeps a toast raised with useToast() when toast() raises another', async () => {
    render(
      <ToastProvider>
        <Raise label="raise" input={{ title: 'From the hook' }} />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('raise'));
    act(() => {
      toast({ title: 'From the function' });
    });
    expect(await screen.findByText('From the function')).toBeInTheDocument();
    expect(screen.getByText('From the hook')).toBeInTheDocument();
  });

  it('applies the provider cap to toasts raised with toast()', async () => {
    render(<ToastProvider max={1}>app</ToastProvider>);
    act(() => {
      toast({ title: 'First' });
      toast({ title: 'Second' });
    });
    expect(await screen.findByText('Second')).toBeInTheDocument();
    expect(screen.queryByText('First')).not.toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    render(
      <ToastProvider>
        <main>app</main>
      </ToastProvider>,
    );
    act(() => {
      toast({ variant: 'ok', title: 'Saved from outside' });
    });
    await screen.findByText('Saved from outside');
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
