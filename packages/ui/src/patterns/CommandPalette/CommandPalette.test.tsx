import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { CommandPalette, filterCommandItems, type CommandPaletteGroup } from './CommandPalette';

const groups: CommandPaletteGroup[] = [
  {
    label: 'Entities',
    items: [
      {
        id: 'a',
        label: 'payment-webhook-v2',
        description: 'service · owned by Payments',
        glyph: '◇',
      },
      { id: 'b', label: 'payment-webhook-legacy', description: 'service · deprecated', glyph: '◇' },
      { id: 'c', label: 'webhook.ts', description: 'file · 312 LOC', glyph: '▢' },
      { id: 'd', label: 'billing-service', description: 'service · owned by Finance', glyph: '◎' },
    ],
  },
];

function Harness({ onSelect }: { onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  return (
    <CommandPalette
      open={open}
      onOpenChange={setOpen}
      query={query}
      onQueryChange={setQuery}
      groups={filterCommandItems(query, groups)}
      onSelect={(id) => {
        onSelect(id);
        setOpen(false);
      }}
    />
  );
}

describe('CommandPalette', () => {
  it('renders all items when query is empty', () => {
    render(<Harness onSelect={() => {}} />);
    expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
    expect(screen.getByText('billing-service')).toBeInTheDocument();
  });

  it('filters as the user types', async () => {
    render(<Harness onSelect={() => {}} />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Search' }), 'billing');
    expect(screen.getByText('billing-service')).toBeInTheDocument();
    expect(screen.queryByText('payment-webhook-v2')).not.toBeInTheDocument();
  });

  it('shows empty state when nothing matches', async () => {
    render(<Harness onSelect={() => {}} />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Search' }), 'zzznopezzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
  });

  it('selects the highlighted item on Enter', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    await userEvent.type(input, '{ArrowDown}{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledWith('c');
  });

  it('selects on click', async () => {
    const onSelect = vi.fn();
    render(<Harness onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('option', { name: /billing-service/ }));
    expect(onSelect).toHaveBeenCalledWith('d');
  });

  it('wires the input to the listbox via combobox semantics', async () => {
    render(<Harness onSelect={() => {}} />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    const listboxId = input.getAttribute('aria-controls');
    expect(listboxId).toBeTruthy();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');

    const listbox = document.getElementById(listboxId!);
    expect(listbox).toHaveAttribute('role', 'listbox');

    // aria-activedescendant points at the highlighted option's id.
    const activeId = input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    expect(document.getElementById(activeId!)).toHaveAttribute('role', 'option');

    // Arrowing down should move aria-activedescendant to a new option id.
    await userEvent.type(input, '{ArrowDown}');
    expect(input.getAttribute('aria-activedescendant')).not.toEqual(activeId);
  });

  // Forced colours drop the active option's background; an outline shows. Focus
  // stays in the input, so the option is marked by its class, not by :focus.
  // Tailwind writes `outline-none` after `outline-hidden`, so the active option
  // must not carry it too, or it would cancel the outline.
  it('in forced colours, draws an outline inside the active option only', async () => {
    render(<Harness onSelect={() => {}} />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    await userEvent.type(input, '{ArrowDown}');
    const active = screen.getByRole('option', { name: /payment-webhook-legacy/ });
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
    expect(active).toHaveClass('outline-hidden', '-outline-offset-2');
    expect(active).not.toHaveClass('outline-none');
    const inactive = screen.getByRole('option', { name: /payment-webhook-v2/ });
    expect(inactive).not.toHaveClass('outline-hidden');
    expect(inactive).toHaveClass('outline-none');
  });

  // The active option's background is too faint to see alone; a ring shows it.
  it('draws a ring in the focus colour inside the active option only', async () => {
    render(<Harness onSelect={() => {}} />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    await userEvent.type(input, '{ArrowDown}');
    const active = screen.getByRole('option', { name: /payment-webhook-legacy/ });
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
    expect(active).toHaveClass('ring-2', 'ring-inset', 'ring-focus-ring');
    const inactive = screen.getByRole('option', { name: /payment-webhook-v2/ });
    expect(inactive).not.toHaveClass('ring-2');
    expect(inactive).not.toHaveClass('ring-inset');
    expect(inactive).not.toHaveClass('ring-focus-ring');
  });

  it('aligns the text of an option to the start, whichever side that is', () => {
    render(<Harness onSelect={() => {}} />);
    for (const option of screen.getAllByRole('option')) {
      expect(option).toHaveClass('text-start');
      expect(option).not.toHaveClass('text-left');
    }
  });

  it('drops aria-activedescendant when the listbox is empty', async () => {
    render(<Harness onSelect={() => {}} />);
    const input = screen.getByRole('combobox', { name: 'Search' });
    await userEvent.type(input, 'zzznopezzz');
    // Listbox container stays mounted (empty-state lives inside it), so
    // aria-expanded remains true; only aria-activedescendant clears.
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).not.toHaveAttribute('aria-activedescendant');
  });

  it('has no a11y violations', async () => {
    const { baseElement } = render(<Harness onSelect={() => {}} />);
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});

describe('filterCommandItems', () => {
  it('drops empty groups', () => {
    const result = filterCommandItems('billing', groups);
    expect(result).toHaveLength(1);
    expect(result[0]!.items).toHaveLength(1);
  });

  it('returns all groups for empty query', () => {
    const result = filterCommandItems('', groups);
    expect(result[0]!.items).toHaveLength(4);
  });
});
