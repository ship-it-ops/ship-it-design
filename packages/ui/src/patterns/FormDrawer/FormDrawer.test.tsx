import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field';
import { Input } from '../../components/Input';
import { Select } from '../../components/Select';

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

  it('disables the submit button with submitDisabled', () => {
    renderDrawer({ submitDisabled: true });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  describe('while submitting', () => {
    it('disables the submit button and marks it busy, disables Cancel, and has no close button', () => {
      renderDrawer({ submitting: true });
      const submit = screen.getByRole('button', { name: 'Save' });
      expect(submit).toBeDisabled();
      expect(submit).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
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
