import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Card } from '../Card';
import { Field } from '../Field';

import { Input } from './Input';

/** The element that wraps the `<input>` and carries its border. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

/** The control a `Field` with `label="Email"` and `error="Required"` binds. */
function expectBoundWithError(input: HTMLElement) {
  expect(input).toHaveAccessibleName(/Email/);
  expect(input).toHaveAccessibleDescription('Required');
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(wrapperOf(input)).toHaveClass('border-err');
}

describe('Input', () => {
  it('renders a placeholder', () => {
    render(<Input placeholder="org.example.com" />);
    expect(screen.getByPlaceholderText('org.example.com')).toBeInTheDocument();
  });

  it('fires onChange as the user types', async () => {
    const handle = vi.fn();
    render(<Input placeholder="x" onChange={(e) => handle(e.target.value)} />);
    await userEvent.type(screen.getByPlaceholderText('x'), 'abc');
    expect(handle).toHaveBeenLastCalledWith('abc');
  });

  it('marks aria-invalid when error', () => {
    render(<Input placeholder="x" error />);
    expect(screen.getByPlaceholderText('x')).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders icon and trailing slots', () => {
    render(
      <Input
        placeholder="x"
        icon={<span data-testid="lead">@</span>}
        trailing={<span data-testid="trail">.com</span>}
      />,
    );
    expect(screen.getByTestId('lead')).toBeInTheDocument();
    expect(screen.getByTestId('trail')).toBeInTheDocument();
  });

  it('puts inputClassName on the input, over its own classes, and className on the box', () => {
    render(<Input aria-label="Colour" className="w-40" inputClassName="font-mono" />);
    const input = screen.getByRole('textbox', { name: 'Colour' });
    expect(input).toHaveClass('font-mono');
    expect(input).not.toHaveClass('font-sans');
    expect(input).not.toHaveClass('w-40');
    expect(wrapperOf(input)).toHaveClass('w-40', 'font-sans');
    expect(wrapperOf(input)).not.toHaveClass('font-mono');
  });

  it('blocks typing when disabled', async () => {
    render(<Input placeholder="x" disabled />);
    const input = screen.getByPlaceholderText('x');
    await userEvent.type(input, 'abc');
    expect(input).toHaveValue('');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <>
        <label htmlFor="email">Email</label>
        <Input id="email" placeholder="me@org.com" />
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the forced-colours focus outline on its frame, not on the input inside it', () => {
    render(<Input aria-label="Email" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(wrapperOf(input)).toHaveClass('focus-within:ring-[3px]', 'focus-within:outline-hidden');
    expect(input).toHaveClass('forced-colors:!outline-none');
  });

  describe('a press on the box', () => {
    it('focuses the input and prevents the default, so a focused input does not blur', () => {
      render(<Input aria-label="Email" />);
      const input = screen.getByRole('textbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input))).toBe(false);
      expect(input).toHaveFocus();
    });

    it('focuses the input on a press on its icon', () => {
      render(<Input aria-label="Email" icon={<span>@</span>} />);
      expect(fireEvent.mouseDown(screen.getByText('@'))).toBe(false);
      expect(screen.getByRole('textbox', { name: 'Email' })).toHaveFocus();
    });

    it('does nothing with another mouse button', () => {
      render(<Input aria-label="Email" />);
      const input = screen.getByRole('textbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input), { button: 2 })).toBe(true);
      expect(input).not.toHaveFocus();
    });

    it('leaves a press on the input itself to the browser', () => {
      render(<Input aria-label="Email" />);
      expect(fireEvent.mouseDown(screen.getByRole('textbox', { name: 'Email' }))).toBe(true);
    });

    it('leaves a press on a trailing button to the button', () => {
      render(<Input aria-label="Email" trailing={<button type="button">Clear</button>} />);
      expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Clear' }))).toBe(true);
      expect(screen.getByRole('textbox', { name: 'Email' })).not.toHaveFocus();
    });

    it('does nothing when disabled', () => {
      render(<Input aria-label="Email" disabled />);
      const input = screen.getByRole('textbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input))).toBe(true);
      expect(input).not.toHaveFocus();
    });

    it('does nothing in a disabled fieldset', () => {
      render(
        <fieldset disabled>
          <Input aria-label="Email" />
        </fieldset>,
      );
      expect(fireEvent.mouseDown(wrapperOf(screen.getByRole('textbox', { name: 'Email' })))).toBe(
        true,
      );
    });

    it('stretches the input to the height of the box', () => {
      render(<Input aria-label="Email" />);
      expect(screen.getByRole('textbox', { name: 'Email' })).toHaveClass('self-stretch');
    });

    it('does not fire a clickable card around the field', async () => {
      const user = userEvent.setup();
      const onCardClick = vi.fn();
      render(
        <Card onClick={onCardClick}>
          <Input aria-label="Email" />
        </Card>,
      );
      const wrapper = wrapperOf(screen.getByRole('textbox', { name: 'Email' }));
      expect(wrapper).toHaveAttribute('data-interactive');
      await user.click(wrapper);
      expect(onCardClick).not.toHaveBeenCalled();
    });
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Email" error="Required">
          <Input placeholder="me@org.com" />
        </Field>,
      );
      expectBoundWithError(screen.getByRole('textbox', { name: /Email/ }));
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Email" required>
          <Input />
        </Field>,
      );
      expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Email" hint="We never share it">
          <Input />
        </Field>,
      );
      const input = screen.getByRole('textbox', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('We never share it');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(wrapperOf(input)).not.toHaveClass('border-err');
    });

    it('keeps aria-invalid from its own error prop in a field without an error', () => {
      render(
        <Field label="Email">
          <Input error />
        </Field>,
      );
      const input = screen.getByRole('textbox', { name: /Email/ });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(wrapperOf(input)).toHaveClass('border-err');
    });

    it("keeps aria-invalid from its own error prop when a render prop's undefined aria-invalid is spread onto it", () => {
      render(<Field label="Email">{(p) => <Input error {...p} />}</Field>);
      expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    });

    it('binds through a render prop that spreads the props onto it as it does as a plain child', () => {
      render(
        <Field label="Email" error="Required">
          {(p) => <Input placeholder="me@org.com" {...p} />}
        </Field>,
      );
      expectBoundWithError(screen.getByRole('textbox', { name: /Email/ }));
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Email" error="Required">
          <Input placeholder="me@org.com" />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when aria-invalid', () => {
      render(<Input aria-label="Email" aria-invalid />);
      expect(wrapperOf(screen.getByRole('textbox', { name: 'Email' }))).toHaveClass('border-err');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<Input aria-label="Email" />);
      expect(wrapperOf(screen.getByRole('textbox', { name: 'Email' }))).not.toHaveClass(
        'border-err',
      );
    });
  });
});
