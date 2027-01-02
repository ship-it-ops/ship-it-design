import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';
import { Field } from '../Field';

import { Radio, RadioGroup } from './Radio';

const planOptions = (
  <>
    <Radio value="monthly" label="Monthly" />
    <Radio value="yearly" label="Yearly" />
  </>
);

describe('Radio', () => {
  it('selects an option', async () => {
    const handle = vi.fn();
    render(
      <RadioGroup onValueChange={handle}>
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByLabelText('B'));
    expect(handle).toHaveBeenCalledWith('b');
  });

  // Radix shifts the native input it renders in a form by its own width, which puts it
  // outside the control. jsdom has no layout: the Chrome check `rtl-controls-fit` measures this.
  it('does not shift the hidden input it renders in a form', () => {
    const { container } = render(
      <form>
        <RadioGroup>{planOptions}</RadioGroup>
      </form>,
    );
    expect(container.querySelector('input')!.parentElement).toHaveClass(
      '[&>input]:transform-none!',
    );
  });

  it('does not select when disabled', async () => {
    const handle = vi.fn();
    render(
      <RadioGroup onValueChange={handle}>
        <Radio value="a" label="A" disabled />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByLabelText('A'));
    expect(handle).not.toHaveBeenCalled();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <RadioGroup defaultValue="a">
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </RadioGroup>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('RadioGroup reading direction', () => {
  it('is left-to-right with no provider and no dir on html', () => {
    render(<RadioGroup aria-label="Plan">{planOptions}</RadioGroup>);
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'ltr');
  });

  it('follows a DirectionProvider', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <RadioGroup aria-label="Plan">{planOptions}</RadioGroup>
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'rtl');
  });

  it("keeps a caller's dir inside a provider of the other direction", () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <RadioGroup dir="ltr" aria-label="Plan">
            {planOptions}
          </RadioGroup>
        </DirectionProvider>
      </div>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('dir', 'ltr');
  });

  // Three radios: the group wraps around, so with two either arrow reaches the other one.
  it('moves focus to the next radio with ArrowLeft in a right-to-left group', async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <RadioGroup aria-label="Plan">
            <Radio value="monthly" label="Monthly" />
            <Radio value="yearly" label="Yearly" />
            <Radio value="lifetime" label="Lifetime" />
          </RadioGroup>
        </DirectionProvider>
      </div>,
    );
    await user.tab();
    expect(screen.getByRole('radio', { name: 'Monthly' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Yearly' })).toHaveFocus();
  });
});

describe('RadioGroup in a Field', () => {
  // One of these renders logs a development warning on purpose; the spy that
  // counts it is restored here, not after the assertions.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is named by the label of a Field with group and described by its hint', () => {
    render(
      <Field group label="Plan" hint="You can change it later">
        <RadioGroup>{planOptions}</RadioGroup>
      </Field>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAccessibleName(/Plan/);
    expect(group).toHaveAccessibleDescription('You can change it later');
    const fieldId = screen.getByText('Plan').id.replace(/-label$/, '');
    expect(fieldId).not.toBe('');
    expect(group.id.startsWith(fieldId)).toBe(false);
  });

  it('is marked invalid and described by the error of the Field', () => {
    render(
      <Field group label="Plan" hint="You can change it later" error="Choose a plan">
        <RadioGroup>{planOptions}</RadioGroup>
      </Field>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('You can change it later Choose a plan');
  });

  it('is marked required by a required Field', () => {
    render(
      <Field group label="Plan" required>
        <RadioGroup>{planOptions}</RadioGroup>
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('keeps an aria-label of its own', () => {
    render(
      <Field group label="Plan">
        <RadioGroup aria-label="Billing plan">{planOptions}</RadioGroup>
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAccessibleName('Billing plan');
  });

  it('with required, is aria-required outside a Field', () => {
    render(
      <RadioGroup required aria-label="Plan">
        {planOptions}
      </RadioGroup>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('with required, is aria-required in a Field with group that is not required', () => {
    render(
      <Field group label="Plan">
        <RadioGroup required>{planOptions}</RadioGroup>
      </Field>,
    );
    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-required', 'true');
  });

  it('outside a Field, keeps its own id and ARIA props and adds none', () => {
    render(
      <>
        <span id="plan-note">Billed monthly</span>
        <RadioGroup id="plan" aria-label="Plan" aria-describedby="plan-note">
          {planOptions}
        </RadioGroup>
      </>,
    );
    const group = screen.getByRole('radiogroup');
    expect(group).toHaveAttribute('id', 'plan');
    expect(group).toHaveAccessibleName('Plan');
    expect(group).toHaveAccessibleDescription('Billed monthly');
    expect(group).not.toHaveAttribute('aria-labelledby');
    expect(group).not.toHaveAttribute('aria-invalid');
  });

  it('outside a Field, given no id or ARIA props, has none', () => {
    render(<RadioGroup>{planOptions}</RadioGroup>);
    const group = screen.getByRole('radiogroup');
    for (const name of [
      'id',
      'aria-label',
      'aria-labelledby',
      'aria-describedby',
      'aria-invalid',
    ]) {
      expect(group).not.toHaveAttribute(name);
    }
  });

  it('logs one warning in a Field without group', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(
      <Field label="Plan">
        <RadioGroup>{planOptions}</RadioGroup>
      </Field>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/without `group`/));
  });

  it('has no a11y violations in a Field with group', async () => {
    const { container } = render(
      <Field group label="Plan" hint="You can change it later" error="Choose a plan" required>
        <RadioGroup>{planOptions}</RadioGroup>
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
