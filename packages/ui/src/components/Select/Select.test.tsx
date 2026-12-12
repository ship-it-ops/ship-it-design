import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field/Field';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from './Select';

/** The trigger a `Field` with `label="Status"` and `error="Choose one"` binds. */
function expectBoundWithError(trigger: HTMLElement) {
  expect(trigger).toHaveAccessibleName(/Status/);
  expect(trigger).toHaveAccessibleDescription('Choose one');
  expect(trigger).toHaveAttribute('aria-invalid', 'true');
  expect(trigger).toHaveClass('border-err');
}

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
];

async function choose(label: string) {
  await userEvent.click(screen.getByRole('combobox'));
  await userEvent.click(await screen.findByRole('option', { name: label }));
}

describe('Select', () => {
  it('renders a combobox role with placeholder', () => {
    render(<Select options={['A', 'B']} placeholder="Choose" />);
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows the preselected value', () => {
    render(<Select options={['A', 'B']} defaultValue="B" />);
    expect(screen.getByText('B')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Select aria-label="Env" options={['A', 'B']} placeholder="Choose" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('an option whose value is the empty string', () => {
    it('renders without throwing', () => {
      expect(() =>
        render(<Select aria-label="Status" options={statusOptions} placeholder="Choose" />),
      ).not.toThrow();
      expect(screen.getByRole('combobox')).toHaveTextContent('Choose');
    });

    it('shows its label in the trigger when value is ""', () => {
      render(<Select aria-label="Status" options={statusOptions} value="" placeholder="Choose" />);
      expect(screen.getByRole('combobox')).toHaveTextContent('All');
      expect(screen.getByRole('combobox')).not.toHaveTextContent('Choose');
    });

    it('shows its label in the trigger when defaultValue is ""', () => {
      render(
        <Select aria-label="Status" options={statusOptions} defaultValue="" placeholder="Choose" />,
      );
      expect(screen.getByRole('combobox')).toHaveTextContent('All');
      expect(screen.getByRole('combobox')).not.toHaveTextContent('Choose');
    });

    it('reports "" when it is chosen and the real value for any other option', async () => {
      const onValueChange = vi.fn();
      render(
        <Select
          aria-label="Status"
          options={statusOptions}
          defaultValue="active"
          onValueChange={onValueChange}
        />,
      );

      await choose('All');
      expect(onValueChange).toHaveBeenLastCalledWith('');
      expect(screen.getByRole('combobox')).toHaveTextContent('All');

      await choose('Paused');
      expect(onValueChange).toHaveBeenLastCalledWith('paused');
      expect(screen.getByRole('combobox')).toHaveTextContent('Paused');

      expect(onValueChange.mock.calls).toEqual([[''], ['paused']]);
    });

    it('round-trips through a controlled value', async () => {
      function Controlled() {
        const [status, setStatus] = useState('paused');
        return (
          <>
            <Select
              aria-label="Status"
              options={statusOptions}
              value={status}
              onValueChange={setStatus}
            />
            <output data-testid="status">{JSON.stringify(status)}</output>
          </>
        );
      }
      render(<Controlled />);

      await choose('All');
      expect(screen.getByTestId('status')).toHaveTextContent('""');
      expect(screen.getByRole('combobox')).toHaveTextContent('All');

      await choose('Active');
      expect(screen.getByTestId('status')).toHaveTextContent('"active"');
      expect(screen.getByRole('combobox')).toHaveTextContent('Active');
    });

    it('submits "" under its name when chosen, and the real value otherwise', async () => {
      render(
        <form data-testid="form">
          <Select aria-label="Status" name="status" options={statusOptions} defaultValue="" />
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;

      // The whole form submits exactly one entry: the stand-in never reaches it.
      expect([...new FormData(form).entries()]).toEqual([['status', '']]);

      await choose('Active');
      expect([...new FormData(form).entries()]).toEqual([['status', 'active']]);

      await choose('All');
      expect([...new FormData(form).entries()]).toEqual([['status', '']]);
    });

    it('submits nothing under its name when disabled', () => {
      render(
        <form data-testid="form">
          <Select
            aria-label="Status"
            name="status"
            options={statusOptions}
            defaultValue=""
            disabled
          />
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;
      expect(new FormData(form).get('status')).toBeNull();
      expect([...new FormData(form).entries()]).toEqual([]);
    });

    it('has no a11y violations while open', async () => {
      render(<Select aria-label="Status" options={statusOptions} defaultValue="" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      // The content is portalled out of `container`, so scan the body. The
      // `region` rule judges whether a page puts its content in landmarks; that
      // is the page's job, not a component's.
      expect(
        await axe(document.body, { rules: { region: { enabled: false } } }),
      ).toHaveNoViolations();
    });
  });

  describe('without an option whose value is the empty string', () => {
    it('still shows its placeholder when value is ""', () => {
      render(<Select aria-label="Env" options={['A', 'B']} value="" placeholder="Choose" />);
      expect(screen.getByRole('combobox')).toHaveTextContent('Choose');
    });

    it('submits through Radix as before', () => {
      const { container } = render(
        <form data-testid="form">
          <Select aria-label="Env" name="env" options={['A', 'B']} required />
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;

      expect(container.querySelector('select[name="env"]')).toBeInTheDocument();
      expect(container.querySelector('input[type="hidden"]')).not.toBeInTheDocument();
      // Nothing chosen: Radix's blank option submits "" and `required` blocks the form.
      expect(new FormData(form).get('env')).toBe('');
      expect(form.checkValidity()).toBe(false);
    });

    it('submits the chosen value through Radix', async () => {
      render(
        <form data-testid="form">
          <Select aria-label="Env" name="env" options={['A', 'B']} />
        </form>,
      );
      const form = screen.getByTestId('form') as HTMLFormElement;

      await choose('B');
      expect([...new FormData(form).entries()]).toEqual([['env', 'B']]);
    });
  });

  describe('field wiring', () => {
    it('puts id, aria-describedby and aria-invalid on the trigger', () => {
      render(
        <Select options={['A', 'B']} id="env-select" aria-describedby="env-hint" aria-invalid />,
      );
      const trigger = screen.getByRole('combobox');
      expect(trigger).toHaveAttribute('id', 'env-select');
      expect(trigger).toHaveAttribute('aria-describedby', 'env-hint');
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
    });

    it('is labelled and described by a Field', () => {
      render(
        <Field label="Environment" hint="Where the build runs" error={undefined}>
          {(p) => <Select options={['A', 'B']} {...p} />}
        </Field>,
      );
      const trigger = screen.getByRole('combobox', { name: 'Environment' });
      expect(trigger).toHaveAccessibleDescription('Where the build runs');
      expect(trigger).not.toHaveAttribute('aria-invalid');
    });

    it('is marked invalid by a Field with an error', () => {
      render(
        <Field label="Environment" error="Pick an environment">
          {(p) => <Select options={['A', 'B']} {...p} />}
        </Field>,
      );
      const trigger = screen.getByRole('combobox', { name: 'Environment' });
      expect(trigger).toHaveAttribute('aria-invalid', 'true');
      expect(trigger).toHaveAccessibleDescription('Pick an environment');
    });
  });

  describe('as a plain child of a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Status" error="Choose one">
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      expectBoundWithError(screen.getByRole('combobox'));
    });

    it('keeps its error tone while open', async () => {
      render(
        <Field label="Status" error="Choose one">
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      const trigger = screen.getByRole('combobox');
      await userEvent.click(trigger);
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      expect(trigger).toHaveAttribute('data-state', 'open');
      // jsdom applies no styles, so the class that colours the open trigger is asserted.
      expect(trigger).toHaveClass('data-[state=open]:border-err');
      expect(trigger).not.toHaveClass('data-[state=open]:border-focus-ring');
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Status" required>
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      expect(screen.getByRole('combobox', { name: /Status/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Status" hint="Shown on the card">
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      const trigger = screen.getByRole('combobox', { name: /Status/ });
      expect(trigger).toHaveAccessibleDescription('Shown on the card');
      expect(trigger).not.toHaveAttribute('aria-invalid');
      expect(trigger).not.toHaveClass('border-err');
    });

    it('keeps aria-required from its own required in a field that is not required', () => {
      render(
        <Field label="Status">
          <Select options={['Active', 'Paused']} required />
        </Field>,
      );
      expect(screen.getByRole('combobox', { name: /Status/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('binds a hand-composed SelectRoot and SelectTrigger', () => {
      render(
        <Field label="Status" error="Choose one">
          <SelectRoot>
            <SelectTrigger>
              <SelectValue placeholder="Choose" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
            </SelectContent>
          </SelectRoot>
        </Field>,
      );
      expectBoundWithError(screen.getByRole('combobox'));
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Status" hint="Shown on the card" error="Choose one" required>
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no a11y violations while open', async () => {
      render(
        <Field label="Status" hint="Shown on the card" error="Choose one" required>
          <Select options={['Active', 'Paused']} />
        </Field>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      // The content is portalled out of `container`, so scan the body. The
      // `region` rule judges whether a page puts its content in landmarks; that
      // is the page's job, not a component's.
      expect(
        await axe(document.body, { rules: { region: { enabled: false } } }),
      ).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when given aria-invalid', () => {
      render(<Select aria-label="Status" options={['Active', 'Paused']} aria-invalid />);
      const trigger = screen.getByRole('combobox', { name: 'Status' });
      expect(trigger).toHaveClass('border-err');
      expect(trigger).not.toHaveClass('border-border');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<Select aria-label="Status" options={['Active', 'Paused']} />);
      const trigger = screen.getByRole('combobox', { name: 'Status' });
      expect(trigger).not.toHaveClass('border-err');
      expect(trigger).toHaveClass('border-border');
    });

    it('shows the error tone on a hand-composed SelectTrigger given aria-invalid', () => {
      render(
        <SelectRoot>
          <SelectTrigger aria-label="Status" aria-invalid>
            <SelectValue placeholder="Choose" />
          </SelectTrigger>
        </SelectRoot>,
      );
      expect(screen.getByRole('combobox', { name: 'Status' })).toHaveClass('border-err');
    });

    it('marks the trigger aria-required when required', () => {
      render(<Select aria-label="Status" options={['Active', 'Paused']} required />);
      expect(screen.getByRole('combobox', { name: 'Status' })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });
  });
});
