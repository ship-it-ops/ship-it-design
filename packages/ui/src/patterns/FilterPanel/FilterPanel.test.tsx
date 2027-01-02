import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { FLIP_IN_RTL } from '../../utils/direction';

import { FilterPanel, type FilterFacet } from './FilterPanel';

const FACETS: FilterFacet[] = [
  {
    id: 'environment',
    label: 'Environment',
    options: [
      { value: 'prod', label: 'Production' },
      { value: 'staging', label: 'Staging' },
    ],
  },
  {
    id: 'tier',
    label: 'Tier',
    options: [
      { value: 'critical', label: 'Critical' },
      { value: 'standard', label: 'Standard' },
    ],
  },
];

describe('FilterPanel', () => {
  it('renders each facet heading', () => {
    render(<FilterPanel facets={FACETS} />);
    expect(screen.getByText('Environment')).toBeInTheDocument();
    expect(screen.getByText('Tier')).toBeInTheDocument();
  });

  it('emits onValueChange when an option is toggled (uncontrolled)', async () => {
    const onChange = vi.fn();
    render(<FilterPanel facets={FACETS} onValueChange={onChange} />);
    await userEvent.click(screen.getByLabelText('Production'));
    expect(onChange).toHaveBeenLastCalledWith({ environment: ['prod'] });
  });

  it('reflects the controlled value', () => {
    render(<FilterPanel facets={FACETS} value={{ tier: ['critical'] }} />);
    const critical = screen.getByLabelText('Critical') as HTMLButtonElement;
    expect(critical.getAttribute('aria-checked')).toBe('true');
  });

  it('resets to an empty selection and fires onReset', async () => {
    const onChange = vi.fn();
    const onReset = vi.fn();
    render(
      <FilterPanel
        facets={FACETS}
        defaultValue={{ environment: ['prod'] }}
        onValueChange={onChange}
        onReset={onReset}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onReset).toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith({});
  });

  it('renders counts when supplied', () => {
    render(<FilterPanel facets={FACETS} counts={{ environment: { prod: 42, staging: 7 } }} />);
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  it('pushes the reset button and the counts to the end, whichever side that is', () => {
    render(<FilterPanel facets={FACETS} counts={{ environment: { prod: 42, staging: 7 } }} />);
    for (const element of [
      screen.getByRole('button', { name: 'Reset' }),
      screen.getByText('42'),
      screen.getByText('7'),
    ]) {
      expect(element).toHaveClass('ms-auto');
      expect(element).not.toHaveClass('ml-auto');
    }
  });

  it('aligns a facet heading to the start, whichever side that is', () => {
    render(<FilterPanel facets={FACETS} />);
    for (const label of ['Environment', 'Tier']) {
      expect(screen.getByText(label)).toHaveClass('text-start');
      expect(screen.getByText(label)).not.toHaveClass('text-left');
    }
  });

  it('mirrors the marker of a facet in right-to-left', async () => {
    render(<FilterPanel facets={FACETS} />);
    const heading = screen.getByRole('button', { name: 'Environment' });
    // A transform does not apply to a plain inline box: the marker is an item
    // of the heading's flex row.
    expect(heading).toHaveClass('flex');
    expect(within(heading).getByText('▾')).toHaveClass(FLIP_IN_RTL);
    await userEvent.click(heading);
    expect(heading).toHaveAttribute('aria-expanded', 'false');
    expect(within(heading).getByText('▸')).toHaveClass(FLIP_IN_RTL);
  });

  it('has no a11y violations', async () => {
    const { container } = render(<FilterPanel facets={FACETS} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
