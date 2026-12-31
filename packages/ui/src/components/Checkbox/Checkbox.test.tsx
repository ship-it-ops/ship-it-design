import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';
import { Input } from '../Input';

import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('renders with label', () => {
    render(<Checkbox label="Accept terms" />);
    expect(screen.getByLabelText('Accept terms')).toBeInTheDocument();
  });

  it('toggles on click', async () => {
    const handle = vi.fn();
    render(<Checkbox label="x" onCheckedChange={handle} />);
    await userEvent.click(screen.getByLabelText('x'));
    expect(handle).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', async () => {
    const handle = vi.fn();
    render(<Checkbox label="x" disabled onCheckedChange={handle} />);
    await userEvent.click(screen.getByLabelText('x'));
    expect(handle).not.toHaveBeenCalled();
  });

  it('renders the indeterminate dash when checked="indeterminate"', () => {
    render(<Checkbox label="x" checked="indeterminate" />);
    expect(screen.getByText('−')).toBeInTheDocument();
  });

  // Radix shifts the native input it renders in a form by its own width, which puts it
  // outside the control. jsdom has no layout: the Chrome check `rtl-controls-fit` measures this.
  it('does not shift the hidden input it renders in a form', () => {
    const { container } = render(
      <form>
        <Checkbox label="Accept terms" />
      </form>,
    );
    expect(container.querySelector('input')!.parentElement).toHaveClass(
      '[&>input]:transform-none!',
    );
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Checkbox label="Accept" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('in a Field', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('without a name takes the label, the messages and the state of the field', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = render(
        <Field label="Deploy on merge" hint="Runs on main" error="Not allowed yet" required>
          <Checkbox />
        </Field>,
      );
      const toggle = screen.getByRole('checkbox', { name: /Deploy on merge/ });
      expect(toggle).toHaveAccessibleDescription('Runs on main Not allowed yet');
      expect(toggle).toHaveAttribute('aria-invalid', 'true');
      expect(toggle).toHaveAttribute('aria-required', 'true');
      expect(toggle).toHaveClass(
        'border-err',
        'data-[state=checked]:border-err',
        'data-[state=indeterminate]:border-err',
      );
      expect(toggle).not.toHaveClass('border-border-strong');
      expect(toggle).not.toHaveClass('data-[state=checked]:border-primary');

      expect(toggle).not.toBeChecked();
      await userEvent.click(screen.getByText('Deploy on merge'));
      expect(toggle).toBeChecked();
      expect(warn).not.toHaveBeenCalled();
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each([{ group: true }, { group: false }])(
      'two with words of their own share a field (group=$group)',
      async ({ group }) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const { container } = render(
          <Field label="Updates" hint="Pick any" group={group} required>
            <Checkbox label="Email me" />
            <Checkbox label="Text me" />
          </Field>,
        );
        const email = screen.getByRole('checkbox', { name: /^Updates.*Email me$/ });
        const text = screen.getByRole('checkbox', { name: /^Updates.*Text me$/ });
        expect(email.id).not.toBe('');
        expect(text.id).not.toBe('');
        expect(email.id).not.toBe(text.id);
        for (const toggle of [email, text]) {
          expect(toggle).toHaveAccessibleDescription('Pick any');
          if (group) expect(toggle).not.toHaveAttribute('aria-required');
          else expect(toggle).toHaveAttribute('aria-required', 'true');
        }

        await userEvent.click(screen.getByText('Text me'));
        expect(text).toBeChecked();
        expect(email).not.toBeChecked();
        expect(warn).not.toHaveBeenCalled();
        expect(await axe(container)).toHaveNoViolations();
      },
    );

    it('with an aria-label keeps its name and leaves the id to the Input beside it', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Webhook" error="Unreachable" controlId="webhook">
          <Input />
          <Checkbox aria-label="Enabled" />
        </Field>,
      );
      expect(screen.getByRole('textbox', { name: 'Webhook' })).toHaveAttribute('id', 'webhook');
      const toggle = screen.getByRole('checkbox', { name: 'Enabled' });
      expect(toggle.id).not.toBe('webhook');
      expect(toggle).toHaveAccessibleDescription('Unreachable');
      expect(warn).not.toHaveBeenCalled();
    });

    it('takes the props of a render prop', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Deploy on merge" hint="Runs on main" controlId="deploy">
          {(p) => <Checkbox {...p} />}
        </Field>,
      );
      const toggle = screen.getByRole('checkbox', { name: 'Deploy on merge' });
      expect(toggle).toHaveAttribute('id', 'deploy');
      expect(toggle).toHaveAccessibleDescription('Runs on main');
      expect(warn).not.toHaveBeenCalled();
    });

    it("with an id that is not the field's is left alone", () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Webhook" error="Unreachable" required>
          <Input />
          <Checkbox id="own" label="Enabled" />
        </Field>,
      );
      const toggle = screen.getByRole('checkbox', { name: 'Enabled' });
      expect(toggle).toHaveAttribute('id', 'own');
      expect(toggle).toHaveAccessibleDescription('');
      expect(toggle).not.toHaveAttribute('aria-invalid');
      expect(toggle).not.toHaveAttribute('aria-required');
      expect(toggle).not.toHaveClass('border-err');
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
