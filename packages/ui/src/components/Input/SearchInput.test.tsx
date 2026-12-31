import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Card } from '../Card';
import { Field } from '../Field';
import { Select } from '../Select';

import { SearchInput } from './SearchInput';

/** The element that wraps the `<input>` and carries its border. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

/** The class that sets an element's height, such as `h-[var(--field-h-md)]`. */
const heightClassOf = (element: HTMLElement) =>
  Array.from(element.classList).filter((name) => name.startsWith('h-'));

describe('SearchInput', () => {
  it('renders a search input with the default placeholder', () => {
    render(<SearchInput aria-label="search" />);
    expect(screen.getByRole('searchbox', { name: 'search' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search…')).toBeInTheDocument();
  });

  it('overrides the placeholder when provided', () => {
    render(<SearchInput aria-label="search" placeholder="Find anything" />);
    expect(screen.getByPlaceholderText('Find anything')).toBeInTheDocument();
  });

  it('shows the default ⌘K shortcut hint and lets it be customized', () => {
    const { rerender } = render(<SearchInput aria-label="search" />);
    expect(screen.getByText('⌘K')).toBeInTheDocument();

    rerender(<SearchInput aria-label="search" shortcut="/" />);
    expect(screen.getByText('/')).toBeInTheDocument();
  });

  it('omits the shortcut hint when explicitly disabled', () => {
    render(<SearchInput aria-label="search" shortcut="" />);
    expect(screen.queryByText('⌘K')).not.toBeInTheDocument();
  });

  it('fires onChange as the user types', async () => {
    const handle = vi.fn();
    render(<SearchInput aria-label="search" onChange={(e) => handle(e.target.value)} />);
    await userEvent.type(screen.getByRole('searchbox'), 'abc');
    expect(handle).toHaveBeenLastCalledWith('abc');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<SearchInput aria-label="Search docs" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the forced-colours focus outline on its frame, not on the input inside it', () => {
    render(<SearchInput aria-label="Search docs" />);
    const input = screen.getByRole('searchbox', { name: 'Search docs' });
    expect(wrapperOf(input)).toHaveClass('focus-within:ring-[3px]', 'focus-within:outline-hidden');
    expect(input).toHaveClass('forced-colors:!outline-none');
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  describe('size', () => {
    it.each(['sm', 'md', 'lg'] as const)('is as high as a Select at size %s', (size) => {
      render(
        <>
          <Select aria-label="Env" options={['A', 'B']} size={size} />
          <SearchInput aria-label="Search docs" size={size} />
        </>,
      );
      const input = screen.getByRole('searchbox', { name: 'Search docs' });
      const box = wrapperOf(input);
      const height = heightClassOf(screen.getByRole('combobox', { name: 'Env' }));
      expect(height).toEqual([`h-[var(--field-h-${size})]`]);
      expect(heightClassOf(box)).toEqual(height);
      expect(box).toHaveClass(`px-[var(--field-px-${size})]`, 'rounded-[var(--field-radius)]');
      expect(box).not.toHaveClass('px-[var(--search-px)]');
      expect(box).not.toHaveClass('rounded-[var(--search-radius)]');
      // The input inherits the text size of the box, as in `Input`.
      expect(box).toHaveClass(`text-[length:var(--field-text-${size})]`);
      expect(input).not.toHaveClass('text-[length:var(--search-text)]');
    });

    it('ignores a native size from untyped code, and keeps the look of a search field', () => {
      const untyped = { size: 20 } as unknown as { size?: 'sm' };
      render(<SearchInput aria-label="Search docs" {...untyped} />);
      const input = screen.getByRole('searchbox', { name: 'Search docs' });
      expect(input).not.toHaveAttribute('size');
      expect(input).toHaveClass('text-[length:var(--search-text)]');
      expect(wrapperOf(input)).toHaveClass('h-[var(--search-h)]', 'px-[var(--search-px)]');
    });

    it('reads the search tokens without one', () => {
      render(<SearchInput aria-label="Search docs" />);
      const input = screen.getByRole('searchbox', { name: 'Search docs' });
      expect(wrapperOf(input)).toHaveClass(
        'h-[var(--search-h)]',
        'rounded-[var(--search-radius)]',
        'px-[var(--search-px)]',
      );
      expect(input).toHaveClass('text-[length:var(--search-text)]');
    });
  });

  describe('a press on the box', () => {
    it('focuses the input and prevents the default, so a focused input does not blur', () => {
      render(<SearchInput aria-label="Email" />);
      const input = screen.getByRole('searchbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input))).toBe(false);
      expect(input).toHaveFocus();
    });

    it('focuses the input on a press on its glyph', () => {
      render(<SearchInput aria-label="Email" />);
      expect(fireEvent.mouseDown(screen.getByText('⌕'))).toBe(false);
      expect(screen.getByRole('searchbox', { name: 'Email' })).toHaveFocus();
    });

    it('does nothing with another mouse button', () => {
      render(<SearchInput aria-label="Email" />);
      const input = screen.getByRole('searchbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input), { button: 2 })).toBe(true);
      expect(input).not.toHaveFocus();
    });

    it('leaves a press on the input itself to the browser', () => {
      render(<SearchInput aria-label="Email" />);
      expect(fireEvent.mouseDown(screen.getByRole('searchbox', { name: 'Email' }))).toBe(true);
    });

    it('does nothing when disabled', () => {
      render(<SearchInput aria-label="Email" disabled />);
      const input = screen.getByRole('searchbox', { name: 'Email' });
      expect(fireEvent.mouseDown(wrapperOf(input))).toBe(true);
      expect(input).not.toHaveFocus();
    });

    it('does nothing in a disabled fieldset', () => {
      render(
        <fieldset disabled>
          <SearchInput aria-label="Email" />
        </fieldset>,
      );
      expect(fireEvent.mouseDown(wrapperOf(screen.getByRole('searchbox', { name: 'Email' })))).toBe(
        true,
      );
    });

    it('stretches the input to the height of the box', () => {
      render(<SearchInput aria-label="Email" />);
      expect(screen.getByRole('searchbox', { name: 'Email' })).toHaveClass('self-stretch');
    });

    it('does not fire a clickable card around the field', async () => {
      const user = userEvent.setup();
      const onCardClick = vi.fn();
      render(
        <Card onClick={onCardClick}>
          <SearchInput aria-label="Email" />
        </Card>,
      );
      const wrapper = wrapperOf(screen.getByRole('searchbox', { name: 'Email' }));
      expect(wrapper).toHaveAttribute('data-interactive');
      await user.click(wrapper);
      expect(onCardClick).not.toHaveBeenCalled();
    });
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Email" error="Required">
          <SearchInput placeholder="Find docs" />
        </Field>,
      );
      const input = screen.getByRole('searchbox', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('Required');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(wrapperOf(input)).toHaveClass('border-err');
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Email" required>
          <SearchInput />
        </Field>,
      );
      expect(screen.getByRole('searchbox', { name: /Email/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Email" hint="We never share it">
          <SearchInput />
        </Field>,
      );
      const input = screen.getByRole('searchbox', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('We never share it');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(wrapperOf(input)).not.toHaveClass('border-err');
    });

    it('is named by its placeholder in a field without a label', () => {
      render(
        <Field hint="Type to filter">
          <SearchInput placeholder="Find docs" />
        </Field>,
      );
      expect(screen.getByRole('searchbox')).toHaveAccessibleName('Find docs');
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Email" error="Required">
          <SearchInput />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('is named by its placeholder', () => {
      render(<SearchInput placeholder="Find docs" />);
      expect(screen.getByRole('searchbox')).toHaveAccessibleName('Find docs');
    });

    it('shows the error tone when aria-invalid', () => {
      render(<SearchInput aria-invalid />);
      expect(wrapperOf(screen.getByRole('searchbox'))).toHaveClass('border-err');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<SearchInput />);
      expect(wrapperOf(screen.getByRole('searchbox'))).not.toHaveClass('border-err');
    });
  });
});
