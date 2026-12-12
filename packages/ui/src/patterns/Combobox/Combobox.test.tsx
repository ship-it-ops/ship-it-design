import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field/Field';

import { Combobox } from './Combobox';

const repos = ['repo:shipit-api', 'repo:shipit-web', 'repo:shipit-ingest', 'repo:shipit-graph'];

describe('Combobox', () => {
  it('opens the listbox on focus and shows all options', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(repos.length);
  });

  it('filters as the user types', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'graph');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option')).toHaveTextContent('repo:shipit-graph');
  });

  it('selects on click and reflects the choice in the input', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: /shipit-web/ }));
    expect(onValueChange).toHaveBeenCalledWith('repo:shipit-web');
    expect(input).toHaveValue('repo:shipit-web');
  });

  it('selects via keyboard ArrowDown + Enter', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, '{ArrowDown}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('repo:shipit-ingest');
  });

  it('shows the empty state when nothing matches', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'zzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
  });

  it('Escape closes the listbox', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Combobox options={repos} aria-label="Repos" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('ARIA wiring', () => {
    it('puts aria-labelledby, aria-describedby and aria-invalid on the input', () => {
      render(
        <>
          <span id="repo-label">Repository</span>
          <span id="repo-hint">Where the service lives</span>
          <Combobox
            options={repos}
            aria-labelledby="repo-label"
            aria-describedby="repo-hint"
            aria-invalid
          />
        </>,
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('aria-labelledby', 'repo-label');
      expect(input).toHaveAttribute('aria-describedby', 'repo-hint');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleName('Repository');
      expect(input).toHaveAccessibleDescription('Where the service lives');
    });

    it('names the listbox by aria-labelledby instead of its fallback name', async () => {
      render(
        <>
          <span id="repo-label">Repository</span>
          <Combobox options={repos} aria-labelledby="repo-label" />
        </>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-labelledby', 'repo-label');
      expect(listbox).not.toHaveAttribute('aria-label');
      expect(listbox).toHaveAccessibleName('Repository');
    });

    it('is labelled, described and marked invalid by a Field with an error', () => {
      render(
        <Field label="Repository" error="Pick a repository">
          {(p) => <Combobox options={repos} {...p} />}
        </Field>,
      );
      const input = screen.getByRole('combobox', { name: 'Repository' });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleDescription('Pick a repository');
    });
  });

  describe('loading', () => {
    it('mounts an empty status element when not loading', () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('shows the loading text in the open list and the status element, not the empty state', async () => {
      render(<Combobox options={[]} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(within(screen.getByRole('listbox')).getByText('Loading…')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Loading…');
      expect(screen.queryByText('No matches')).not.toBeInTheDocument();
    });

    it('keeps showing the options that are already there', async () => {
      render(<Combobox options={repos} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getAllByRole('option')).toHaveLength(repos.length);
      expect(within(screen.getByRole('listbox')).getByText('Loading…')).toBeInTheDocument();
    });

    it('fills the status element that was already mounted when the list opens while loading', async () => {
      const { rerender } = render(<Combobox options={repos} aria-label="Repos" />);
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
      rerender(<Combobox options={repos} aria-label="Repos" loading />);
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toBeEmptyDOMElement();
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toHaveTextContent('Loading…');
      rerender(<Combobox options={repos} aria-label="Repos" />);
      expect(status).toBeEmptyDOMElement();
    });

    it('does not announce loading while the list is closed', async () => {
      render(<Combobox options={repos} loading aria-label="Repos" />);
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
      await userEvent.click(screen.getByRole('combobox'));
      expect(status).toHaveTextContent('Loading…');
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(status).toBeEmptyDOMElement();
    });

    it('shows custom loading text and announces "Loading" when that text is not a string', async () => {
      render(
        <Combobox options={[]} loading loadingText={<em>Fetching repos</em>} aria-label="Repos" />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(within(screen.getByRole('listbox')).getByText('Fetching repos')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading$/);
    });

    it('has no a11y violations with the list open while loading', async () => {
      const { container } = render(<Combobox options={repos} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  // The list opens when the input is focused, so each test closes it with
  // Escape before pressing the key under test.
  describe('keys on a closed list', () => {
    it('Home and End move the caret within the typed text', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole<HTMLInputElement>('combobox');
      await userEvent.type(input, 'shipit');
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      await userEvent.keyboard('{Home}');
      expect(input.selectionStart).toBe(0);
      await userEvent.keyboard('{End}');
      expect(input.selectionStart).toBe('shipit'.length);
    });

    it('Enter does not choose an option', async () => {
      const onValueChange = vi.fn();
      render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox')).toHaveValue('');
    });

    it('Enter submits the enclosing form', async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />
          <button type="submit">Save</button>
        </form>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('ArrowDown opens the list with the first option highlighted', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{Escape}');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const first = screen.getByRole('option', { name: 'repo:shipit-api' });
      expect(input).toHaveAttribute('aria-activedescendant', first.id);
    });

    it('ArrowUp opens the list with the last option highlighted', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowUp}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const last = screen.getByRole('option', { name: 'repo:shipit-graph' });
      expect(input).toHaveAttribute('aria-activedescendant', last.id);
    });

    it('ArrowDown reopens the list on the first option after the highlight had moved', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      const second = screen.getByRole('option', { name: 'repo:shipit-web' });
      expect(input).toHaveAttribute('aria-activedescendant', second.id);
      await userEvent.keyboard('{Escape}');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const first = screen.getByRole('option', { name: 'repo:shipit-api' });
      expect(input).toHaveAttribute('aria-activedescendant', first.id);
    });

    it('ArrowUp reopens the list on the last option after the highlight had moved', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowUp}');
      const last = screen.getByRole('option', { name: 'repo:shipit-graph' });
      expect(input).toHaveAttribute('aria-activedescendant', last.id);
    });
  });
});
