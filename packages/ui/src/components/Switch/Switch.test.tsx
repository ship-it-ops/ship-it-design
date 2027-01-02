import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { FLIP_IN_RTL } from '../../utils/direction';
import { Field } from '../Field';
import { Input } from '../Input';

import { Switch } from './Switch';

describe('Switch', () => {
  it('toggles on click', async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(<Switch label="Auto-refresh" onCheckedChange={handle} />);
    await user.click(screen.getByLabelText('Auto-refresh'));
    expect(handle).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(<Switch label="Auto-refresh" disabled onCheckedChange={handle} />);
    await user.click(screen.getByLabelText('Auto-refresh'));
    expect(handle).not.toHaveBeenCalled();
  });

  it('renders without a label', () => {
    render(<Switch aria-label="solo" />);
    expect(screen.getByRole('switch', { name: 'solo' })).toBeInTheDocument();
  });

  // Radix shifts the native input it renders in a form by its own width, which puts it
  // outside the control. jsdom has no layout: the Chrome check `rtl-controls-fit` measures this.
  it('does not shift the hidden input it renders in a form', () => {
    const { container } = render(
      <form>
        <Switch label="Auto-refresh" />
      </form>,
    );
    expect(container.querySelector('input')!.parentElement).toHaveClass(
      '[&>input]:transform-none!',
    );
  });

  // The track looks the same mirrored, so mirroring it only turns the thumb's
  // travel around: in right-to-left the thumb rests at the right and moves left.
  it('mirrors the track in right-to-left, and leaves the thumb its left and its travel', () => {
    render(<Switch label="Auto-refresh" />);
    const track = screen.getByRole('switch', { name: 'Auto-refresh' });
    expect(track).toHaveClass(FLIP_IN_RTL);
    const thumb = track.querySelector('span')!;
    expect(thumb).toHaveClass(
      'left-[1px]',
      'data-[state=checked]:translate-x-[var(--switch-travel-md)]',
    );
    expect(thumb).not.toHaveClass(FLIP_IN_RTL);
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Switch label="Auto-refresh" />);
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
          <Switch />
        </Field>,
      );
      const toggle = screen.getByRole('switch', { name: /Deploy on merge/ });
      expect(toggle).toHaveAccessibleDescription('Runs on main Not allowed yet');
      expect(toggle).toHaveAttribute('aria-invalid', 'true');
      expect(toggle).toHaveAttribute('aria-required', 'true');
      expect(toggle).toHaveClass('border-err', 'data-[state=checked]:border-err');
      expect(toggle).not.toHaveClass('border-border');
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
            <Switch label="Email me" />
            <Switch label="Text me" />
          </Field>,
        );
        const email = screen.getByRole('switch', { name: /^Updates.*Email me$/ });
        const text = screen.getByRole('switch', { name: /^Updates.*Text me$/ });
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
          <Switch aria-label="Enabled" />
        </Field>,
      );
      expect(screen.getByRole('textbox', { name: 'Webhook' })).toHaveAttribute('id', 'webhook');
      const toggle = screen.getByRole('switch', { name: 'Enabled' });
      expect(toggle.id).not.toBe('webhook');
      expect(toggle).toHaveAccessibleDescription('Unreachable');
      expect(warn).not.toHaveBeenCalled();
    });

    it('takes the props of a render prop', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Deploy on merge" hint="Runs on main" controlId="deploy">
          {(p) => <Switch {...p} />}
        </Field>,
      );
      const toggle = screen.getByRole('switch', { name: 'Deploy on merge' });
      expect(toggle).toHaveAttribute('id', 'deploy');
      expect(toggle).toHaveAccessibleDescription('Runs on main');
      expect(warn).not.toHaveBeenCalled();
    });

    it("with an id that is not the field's is left alone", () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Field label="Webhook" error="Unreachable" required>
          <Input />
          <Switch id="own" label="Enabled" />
        </Field>,
      );
      const toggle = screen.getByRole('switch', { name: 'Enabled' });
      expect(toggle).toHaveAttribute('id', 'own');
      expect(toggle).toHaveAccessibleDescription('');
      expect(toggle).not.toHaveAttribute('aria-invalid');
      expect(toggle).not.toHaveAttribute('aria-required');
      expect(toggle).not.toHaveClass('border-err');
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
