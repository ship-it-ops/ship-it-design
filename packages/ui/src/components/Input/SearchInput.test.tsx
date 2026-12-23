import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';

import { SearchInput } from './SearchInput';

/** The element that wraps the `<input>` and carries its border. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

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
