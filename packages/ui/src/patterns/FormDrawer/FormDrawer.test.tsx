import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState, type FormEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Radio, RadioGroup } from '../../components/Radio';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Select } from '../../components/Select';
import { Combobox } from '../Combobox';

import { FormDrawer, type FormDrawerProps } from './FormDrawer';

// The overlay has no role or name. Radix portals it straight into `body`
// beside the content, so it is the open element there that is not the dialog.
function getOverlay(): HTMLElement {
  const overlay = document.querySelector<HTMLElement>(
    'body > [data-state="open"]:not([role="dialog"])',
  );
  if (!overlay) throw new Error('Drawer overlay not found');
  return overlay;
}

// Type-level check, never called: `formProps` takes no `onSubmitCapture`. A
// capture handler that stopped the submit would keep the drawer's own handler,
// and its `preventDefault`, from running, and the native submit would leave
// the page. `typecheck` fails if the expected error stops happening.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function formPropsTakeNoOnSubmitCapture() {
  return (
    <FormDrawer
      title="Edit service"
      // @ts-expect-error `onSubmitCapture` is left out of `formProps`.
      formProps={{ onSubmitCapture: () => {} }}
    />
  );
}

/**
 * Moves fake time on by `ms` and lets React apply what the timers set. The
 * status region takes its first message 100ms after it mounts.
 */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function renderDrawer(props: Partial<FormDrawerProps> = {}) {
  const onOpenChange = vi.fn();
  const onSubmit = vi.fn();
  render(
    <FormDrawer
      open
      onOpenChange={onOpenChange}
      onSubmit={onSubmit}
      title="Edit service"
      {...props}
    >
      <Input aria-label="Name" />
    </FormDrawer>,
  );
  return { onOpenChange, onSubmit, field: screen.getByRole('textbox', { name: 'Name' }) };
}

describe('FormDrawer', () => {
  describe('submitting the form', () => {
    it('calls onSubmit once from the submit button, with the native submit prevented', async () => {
      const { onSubmit } = renderDrawer();
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      const event = onSubmit.mock.calls[0]?.[0] as FormEvent<HTMLFormElement>;
      expect(event.defaultPrevented).toBe(true);
    });

    it('calls onSubmit once on Enter in a field', async () => {
      const { onSubmit, field } = renderDrawer();
      await userEvent.type(field, 'checkout-api{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('never reaches the handler of a form it is rendered inside', async () => {
      // React passes events up through portals, so without stopping it the
      // drawer's submit would also reach this form.
      const outer = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
      const onSubmit = vi.fn();
      render(
        <form onSubmit={outer}>
          <FormDrawer open onOpenChange={() => {}} onSubmit={onSubmit} title="Edit service">
            <Input aria-label="Name" />
          </FormDrawer>
        </form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'x{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(2);
      expect(outer).not.toHaveBeenCalled();
    });

    it('is not submitted by a form in a Dialog opened from its body', async () => {
      // React passes events up through portals, so the submit of the dialog's
      // form arrives at the drawer's form too.
      const onSubmit = vi.fn();
      // jsdom does not implement a native submit and logs an error for one.
      const createCustomer = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
      render(
        <FormDrawer open onOpenChange={() => {}} onSubmit={onSubmit} title="Edit order">
          <Input aria-label="Name" />
          <Dialog open title="New customer">
            <form onSubmit={createCustomer}>
              <button type="submit">Create</button>
            </form>
          </Dialog>
        </FormDrawer>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Create' }));
      expect(createCustomer).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  describe('labels', () => {
    it('names the buttons Save and Cancel by default', () => {
      renderDrawer();
      expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit');
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'button');
    });

    it('takes submitLabel and cancelLabel', () => {
      renderDrawer({ submitLabel: 'Apply', cancelLabel: 'Discard' });
      expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
    });
  });

  it('names the header close button from closeLabel', () => {
    renderDrawer({ closeLabel: 'Shut' });
    expect(screen.getByRole('button', { name: 'Shut' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('disables the submit button with submitDisabled', () => {
    renderDrawer({ submitDisabled: true });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  describe('while submitting', () => {
    // A natively disabled button drops the focus of the user who pressed it,
    // so the submit button is only `aria-disabled` while submitting.
    it('keeps the submit button enabled but aria-disabled and busy, disables Cancel, and has no close button', () => {
      renderDrawer({ submitting: true });
      const submit = screen.getByRole('button', { name: 'Save' });
      expect(submit).not.toBeDisabled();
      expect(submit).toHaveAttribute('aria-disabled', 'true');
      expect(submit).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('keeps focus on the submit button and ignores a click on it', async () => {
      const { onOpenChange, onSubmit } = renderDrawer({ submitting: true });
      const submit = screen.getByRole('button', { name: 'Save' });
      await userEvent.click(submit);
      expect(submit).toHaveFocus();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('still disables the submit button natively with submitDisabled', () => {
      renderDrawer({ submitting: true, submitDisabled: true });
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    });

    it('does not close on Escape', async () => {
      const { onOpenChange, onSubmit } = renderDrawer({ submitting: true });
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('does not close on a click on the overlay', async () => {
      const { onOpenChange, onSubmit } = renderDrawer({ submitting: true });
      await userEvent.click(getOverlay());
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    // The submit button is not natively disabled, so Enter still submits the
    // form: the drawer's own submit handler is what ignores it.
    it('does not submit again on Enter in a field', async () => {
      const { onOpenChange, onSubmit, field } = renderDrawer({ submitting: true });
      await userEvent.type(field, 'x{Enter}');
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(onSubmit).not.toHaveBeenCalled();
    });

    // `submitting` disables only the drawer's own submit button, so a submit
    // button the caller adds is the way a second submit can still arrive.
    it('does not submit again from a submit button in footerStart', async () => {
      const { onSubmit } = renderDrawer({
        submitting: true,
        footerStart: <button type="submit">Save and add another</button>,
      });
      await userEvent.click(screen.getByRole('button', { name: 'Save and add another' }));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('control: a submit button in footerStart submits when not submitting', async () => {
      const { onSubmit } = renderDrawer({
        footerStart: <button type="submit">Save and add another</button>,
      });
      await userEvent.click(screen.getByRole('button', { name: 'Save and add another' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  describe('what it announces', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('has an empty status region while not submitting', () => {
      renderDrawer();
      advance(100);
      expect(screen.getByRole('status').textContent).toBe('');
    });

    it("says 'Saving your changes.' while submitting", () => {
      renderDrawer({ submitting: true });
      advance(100);
      expect(screen.getByRole('status')).toHaveTextContent('Saving your changes.');
    });

    it('says submittingLabel while submitting', () => {
      renderDrawer({ submitting: true, submittingLabel: 'Saving the service.' });
      advance(100);
      expect(screen.getByRole('status')).toHaveTextContent('Saving the service.');
    });

    // The region is in the page before its message changes, which is what
    // gets a status region announced reliably.
    it('fills the same status region when submitting starts, and empties it when it ends', () => {
      const props = { open: true, title: 'Edit service', onOpenChange: () => {} };
      const { rerender } = render(<FormDrawer {...props} />);
      advance(100);
      const region = screen.getByRole('status');
      expect(region.textContent).toBe('');
      rerender(<FormDrawer {...props} submitting />);
      expect(region).toHaveTextContent('Saving your changes.');
      rerender(<FormDrawer {...props} />);
      expect(region.textContent).toBe('');
    });
  });

  describe('closing when not submitting', () => {
    it('closes on Escape', async () => {
      const { onOpenChange } = renderDrawer();
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('closes on a click on the overlay', async () => {
      const { onOpenChange } = renderDrawer();
      await userEvent.click(getOverlay());
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('closes from the header close button', async () => {
      const { onOpenChange } = renderDrawer();
      await userEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('closes from Cancel, without submitting', async () => {
      const { onOpenChange, onSubmit } = renderDrawer();
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(onOpenChange).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  it('renders footerStart in the footer, before Cancel', () => {
    renderDrawer({ footerStart: <button type="button">Delete</button> });
    const remove = screen.getByRole('button', { name: 'Delete' });
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    expect(cancel.parentElement).toContainElement(remove);
    expect(remove.compareDocumentPosition(cancel) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('renders actions in the drawer, before the close button', () => {
    renderDrawer({ actions: <button type="button">Help</button> });
    const help = within(screen.getByRole('dialog')).getByRole('button', { name: 'Help' });
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.parentElement).toContainElement(help);
    expect(help.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  describe('the element around the fields', () => {
    function renderTwoFields(props: Partial<FormDrawerProps> = {}) {
      render(
        <FormDrawer open title="Edit service" {...props}>
          <Field label="Name" data-testid="name-field">
            <Input />
          </Field>
          <Field label="Owner" data-testid="owner-field">
            <Input />
          </Field>
        </FormDrawer>,
      );
      const parent = screen.getByTestId('name-field').parentElement;
      expect(screen.getByTestId('owner-field').parentElement).toBe(parent);
      return parent;
    }

    it('puts space between them by default', () => {
      expect(renderTwoFields()).toHaveClass('space-y-4');
    });

    it('takes bodyClassName in place of the default', () => {
      const parent = renderTwoFields({ bodyClassName: 'grid gap-2' });
      expect(parent).toHaveClass('grid', 'gap-2');
      expect(parent).not.toHaveClass('space-y-4');
    });
  });

  describe('submitVariant', () => {
    function renderDestructive(submitting: boolean) {
      render(
        <FormDrawer
          open
          title="Delete service"
          submitLabel="Delete"
          submitVariant="destructive"
          submitting={submitting}
        >
          <Button variant="destructive">Reference</Button>
        </FormDrawer>,
      );
      return screen.getByRole('button', { name: 'Delete' });
    }

    it('draws the submit button as a Button of that variant', () => {
      const submit = renderDestructive(false);
      expect(submit).toHaveClass(screen.getByRole('button', { name: 'Reference' }).className);
    });

    it('keeps the submit button busy and focused while submitting', async () => {
      const submit = renderDestructive(true);
      await userEvent.click(submit);
      expect(submit).toHaveClass(screen.getByRole('button', { name: 'Reference' }).className);
      expect(submit).toHaveAttribute('aria-disabled', 'true');
      expect(submit).toHaveAttribute('aria-busy', 'true');
      expect(submit).toHaveFocus();
    });
  });

  it('closes itself on Cancel when uncontrolled', async () => {
    const onOpenChange = vi.fn();
    render(
      <FormDrawer defaultOpen onOpenChange={onOpenChange} title="Edit service">
        <Input aria-label="Name" />
      </FormDrawer>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('forwards its ref to the drawer content', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <FormDrawer ref={ref} open title="Edit service">
        <Input aria-label="Name" />
      </FormDrawer>,
    );
    expect(ref.current).toBe(screen.getByRole('dialog'));
  });

  describe('side', () => {
    it('is pinned to the end side with no `side`, and not to the right', () => {
      renderDrawer();
      const drawer = screen.getByRole('dialog');
      expect(drawer).toHaveClass('end-0');
      expect(drawer).not.toHaveClass('right-0');
    });

    it.each([
      ['start', 'start-0'],
      ['end', 'end-0'],
      ['left', 'left-0'],
      ['right', 'right-0'],
    ] as const)('passes side="%s" on to the drawer', (side, pinned) => {
      renderDrawer({ side });
      expect(screen.getByRole('dialog')).toHaveClass(pinned);
    });
  });

  describe('theme', () => {
    it('writes theme="dark" as data-theme on the dialog', () => {
      renderDrawer({ theme: 'dark' });
      expect(screen.getByRole('dialog')).toHaveAttribute('data-theme', 'dark');
    });

    it('writes no data-theme without theme', () => {
      renderDrawer();
      expect(screen.getByRole('dialog')).not.toHaveAttribute('data-theme');
    });
  });

  describe('onCloseAutoFocus', () => {
    // The drawer is opened by a button of the caller's own, through state, so
    // Radix has no trigger of its own to return focus to. The caller's handler
    // sends focus to another button, so it cannot be mistaken for the default.
    function OpenedByButton({ redirectFocus }: { redirectFocus: boolean }) {
      const [open, setOpen] = useState(false);
      const otherRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open editor</button>
          <button ref={otherRef}>Elsewhere</button>
          <FormDrawer
            open={open}
            onOpenChange={setOpen}
            onSubmit={() => setOpen(false)}
            title="Edit service"
            onCloseAutoFocus={
              redirectFocus
                ? (event) => {
                    event.preventDefault();
                    otherRef.current?.focus();
                  }
                : undefined
            }
          >
            <Input aria-label="Name" />
          </FormDrawer>
        </>
      );
    }

    // Radix moves focus on close in a timeout after the content unmounts.
    async function openAndClose(close: () => Promise<unknown>) {
      const button = screen.getByRole('button', { name: 'Open editor' });
      await userEvent.click(button);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await close();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await new Promise((resolve) => setTimeout(resolve, 0));
      return button;
    }

    const cancel = () => userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    it.each([
      ['Cancel', cancel],
      ['Escape', () => userEvent.keyboard('{Escape}')],
      [
        'a save that closes it',
        () => userEvent.click(screen.getByRole('button', { name: 'Save' })),
      ],
    ])('lets the caller send focus to another element, after %s', async (_way, close) => {
      render(<OpenedByButton redirectFocus />);
      await openAndClose(close);
      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });

    it('control: without it, focus returns to the opener after Cancel', async () => {
      render(<OpenedByButton redirectFocus={false} />);
      const button = await openAndClose(cancel);
      expect(button).toHaveFocus();
    });
  });

  // The Select opens a layer of its own on top of the drawer's: Escape must
  // close the list and leave the drawer open.
  describe('with a Select as a field', () => {
    function renderWithSelect() {
      const onOpenChange = vi.fn();
      render(
        <FormDrawer open onOpenChange={onOpenChange} title="Edit service">
          <Select aria-label="Env" options={['A', 'B']} />
        </FormDrawer>,
      );
      return { onOpenChange, trigger: screen.getByRole('combobox', { name: 'Env' }) };
    }

    it('opens its list when its trigger is clicked', async () => {
      const { trigger } = renderWithSelect();
      await userEvent.click(trigger);
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
    });

    it('closes the list on a choice', async () => {
      const { onOpenChange, trigger } = renderWithSelect();
      await userEvent.click(trigger);
      await userEvent.click(await screen.findByRole('option', { name: 'B' }));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveTextContent('B');
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('closes the list on Escape without closing the drawer', async () => {
      const { onOpenChange, trigger } = renderWithSelect();
      await userEvent.click(trigger);
      await userEvent.click(await screen.findByRole('option', { name: 'B' }));

      await userEvent.click(trigger);
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('focus when it opens', () => {
    const name = () => screen.getByRole('textbox', { name: 'Name' });
    const owner = () => screen.getByRole('textbox', { name: 'Owner' });
    // jsdom has no layout, so this stands in for a field that is not displayed.
    const refuseFocus = (input: HTMLInputElement | null) => {
      if (input) input.focus = () => {};
    };

    it('goes to the first field', () => {
      render(
        <FormDrawer open title="Edit service">
          <a href="/help">Help</a>
          <Field label="Name">
            <Input />
          </Field>
          <Field label="Owner">
            <Input />
          </Field>
        </FormDrawer>,
      );
      expect(name()).toHaveFocus();
    });

    it('skips a disabled field', () => {
      render(
        <FormDrawer open title="Edit service">
          <Field label="Name">
            <Input disabled />
          </Field>
          <Field label="Owner">
            <Input />
          </Field>
        </FormDrawer>,
      );
      expect(owner()).toHaveFocus();
    });

    it.each([
      ['hidden', { hidden: true }],
      ['inert', { inert: true }],
      ['aria-hidden', { 'aria-hidden': true }],
    ])('skips a field inside an element that is %s', (_what, attributes) => {
      render(
        <FormDrawer open title="Edit service">
          <div {...attributes}>
            <Field label="Name">
              <Input />
            </Field>
          </div>
          <Field label="Owner">
            <Input />
          </Field>
        </FormDrawer>,
      );
      expect(owner()).toHaveFocus();
    });

    it('skips a hidden input and an element with tabindex="-1"', () => {
      render(
        <FormDrawer open title="Edit service">
          <input type="hidden" name="id" value="1" />
          <button type="button" tabIndex={-1}>
            Skipped
          </button>
          <Field label="Owner">
            <Input />
          </Field>
        </FormDrawer>,
      );
      expect(owner()).toHaveFocus();
    });

    it('goes to a Combobox that comes first and leaves its list closed', () => {
      render(
        <FormDrawer open title="Edit service">
          <Combobox aria-label="Region" options={['Europe', 'America']} />
          <Input aria-label="Name" />
        </FormDrawer>,
      );
      const combobox = screen.getByRole('combobox', { name: 'Region' });
      expect(combobox).toHaveFocus();
      expect(combobox).toHaveAttribute('aria-expanded', 'false');
    });

    describe('with a group of radios first', () => {
      const BILLING = [
        { value: 'monthly', label: 'Monthly' },
        { value: 'yearly', label: 'Yearly' },
      ];
      const kitRadios = BILLING.map((option) => <Radio key={option.value} {...option} />);

      it.each([
        ['RadioGroup', <RadioGroup key="group">{kitRadios}</RadioGroup>, 'Monthly'],
        [
          'RadioGroup with a checked radio',
          <RadioGroup key="group" defaultValue="yearly">
            {kitRadios}
          </RadioGroup>,
          'Yearly',
        ],
        ['SegmentedControl', <SegmentedControl key="group" options={BILLING} />, 'Monthly'],
        [
          'SegmentedControl with a checked option',
          <SegmentedControl key="group" options={BILLING} defaultValue="yearly" />,
          'Yearly',
        ],
      ])('goes into a %s', (_what, group, radio) => {
        render(
          <FormDrawer open title="Edit service">
            <Field group label="Billing">
              {group}
            </Field>
            <Input aria-label="Owner" />
          </FormDrawer>,
        );
        expect(screen.getByRole('radio', { name: radio })).toHaveFocus();
      });

      it.each([
        ['the checked one', false, 'Yearly'],
        ['the first when the checked one is disabled', true, 'Monthly'],
      ])('goes to %s of native radios', (_what, disabled, radio) => {
        render(
          <FormDrawer open title="Edit service">
            <input type="radio" name="billing" aria-label="Monthly" />
            <input type="radio" name="plan" aria-label="Team" defaultChecked />
            <input
              type="radio"
              name="billing"
              aria-label="Yearly"
              defaultChecked
              disabled={disabled}
            />
          </FormDrawer>,
        );
        expect(screen.getByRole('radio', { name: radio })).toHaveFocus();
      });

      it('goes to the first native radio when the checked one does not take focus', () => {
        render(
          <FormDrawer open title="Edit service">
            <input type="radio" name="billing" aria-label="Monthly" />
            <input
              type="radio"
              name="billing"
              aria-label="Yearly"
              defaultChecked
              ref={refuseFocus}
            />
            <Input aria-label="Owner" />
          </FormDrawer>,
        );
        expect(screen.getByRole('radio', { name: 'Monthly' })).toHaveFocus();
      });
    });

    it('skips a field that does not take focus when it is given it', () => {
      render(
        <FormDrawer open title="Edit service">
          <Input aria-label="Name" ref={refuseFocus} />
          <Input aria-label="Owner" />
        </FormDrawer>,
      );
      expect(owner()).toHaveFocus();
    });

    it('goes to the close button when there is no field', () => {
      render(
        <FormDrawer open title="Edit service">
          <p>Nothing to edit</p>
        </FormDrawer>,
      );
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
    });

    it('goes to the close button when there is only text, too long for the drawer', async () => {
      vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(1000);
      vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(300);
      try {
        render(
          <FormDrawer open title="Edit service">
            <p>Nothing to edit</p>
          </FormDrawer>,
        );
        expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
        await userEvent.tab();
        expect(screen.getByRole('group', { name: 'Edit service' })).toHaveFocus();
      } finally {
        vi.restoreAllMocks();
      }
    });

    it('stays on a field with autoFocus, and onOpenAutoFocus is not called', () => {
      const onOpenAutoFocus = vi.fn();
      render(
        <FormDrawer open title="Edit service" onOpenAutoFocus={onOpenAutoFocus}>
          <Input aria-label="Name" />
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- autoFocus is what this tests */}
          <Input aria-label="Owner" autoFocus />
        </FormDrawer>,
      );
      expect(owner()).toHaveFocus();
      expect(onOpenAutoFocus).not.toHaveBeenCalled();
    });

    it('goes to the first field when onOpenAutoFocus does not prevent the default', () => {
      const onOpenAutoFocus = vi.fn();
      render(
        <FormDrawer open title="Edit service" onOpenAutoFocus={onOpenAutoFocus}>
          <Input aria-label="Name" />
        </FormDrawer>,
      );
      expect(onOpenAutoFocus).toHaveBeenCalledOnce();
      expect(name()).toHaveFocus();
    });

    it('goes where an onOpenAutoFocus that prevents the default sends it', () => {
      const onOpenAutoFocus = vi.fn((event: Event) => {
        event.preventDefault();
        owner().focus();
      });
      render(
        <FormDrawer open title="Edit service" onOpenAutoFocus={onOpenAutoFocus}>
          <Input aria-label="Name" />
          <Input aria-label="Owner" />
        </FormDrawer>,
      );
      expect(onOpenAutoFocus).toHaveBeenCalledOnce();
      expect(owner()).toHaveFocus();
    });
  });

  it('has no a11y violations when open', async () => {
    render(
      <FormDrawer
        open
        onOpenChange={() => {}}
        title="Edit service"
        description="Changes apply on the next deploy"
        footerStart={<button type="button">Delete</button>}
      >
        <Field label="Name">
          <Input />
        </Field>
        <Field label="Environment">
          <Select options={['Production', 'Staging']} />
        </Field>
      </FormDrawer>,
    );
    // Radix portals the drawer outside the render root, so scan the document
    // body rather than the empty `container`.
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
