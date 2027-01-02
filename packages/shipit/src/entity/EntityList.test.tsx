import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { EntityList } from './EntityList';
import { EntityListRow } from './EntityListRow';

const ROWS = (
  <>
    <EntityListRow type="service" name="payments" />
    <EntityListRow type="service" name="ledger-core" />
    <EntityListRow type="document" name="runbook.md" />
  </>
);

describe('EntityList', () => {
  it('renders the title and subtitle when provided', () => {
    render(
      <EntityList title="Depends on" subtitle="3 services">
        {ROWS}
      </EntityList>,
    );
    expect(screen.getByText('Depends on')).toBeInTheDocument();
    expect(screen.getByText('3 services')).toBeInTheDocument();
  });

  it('renders all row children', () => {
    render(<EntityList>{ROWS}</EntityList>);
    expect(screen.getByText('payments')).toBeInTheDocument();
    expect(screen.getByText('ledger-core')).toBeInTheDocument();
    expect(screen.getByText('runbook.md')).toBeInTheDocument();
  });

  it('renders as a <details> when collapsible', () => {
    const { container } = render(
      <EntityList collapsible title="Used by">
        {ROWS}
      </EntityList>,
    );
    const details = container.querySelector('details');
    expect(details).toBeTruthy();
    expect(details?.open).toBe(true);
  });

  it('honours defaultCollapsed', () => {
    const { container } = render(
      <EntityList collapsible defaultCollapsed title="Used by">
        {ROWS}
      </EntityList>,
    );
    expect(container.querySelector('details')?.open).toBe(false);
  });

  it('points the caret of a closed section to the end side, whichever side that is', () => {
    const { container } = render(
      <EntityList collapsible defaultCollapsed title="Used by">
        {ROWS}
      </EntityList>,
    );
    const caret = container.querySelector('summary svg');
    // A quarter turn one way in left-to-right and the other way in right-to-left.
    expect(caret).toHaveClass('rotate-[calc(-90deg*var(--ship-dir,1))]');
    expect(caret).not.toHaveClass('-rotate-90');
    // An open section's caret points down in both directions.
    expect(caret).toHaveClass('group-open:rotate-0');
  });

  it('has no a11y violations (expanded)', async () => {
    const { container } = render(
      <EntityList title="Depends on" subtitle="3 services">
        {ROWS}
      </EntityList>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (collapsible, default open)', async () => {
    const { container } = render(
      <EntityList collapsible title="Used by">
        {ROWS}
      </EntityList>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (collapsible, collapsed)', async () => {
    const { container } = render(
      <EntityList collapsible defaultCollapsed title="Used by">
        {ROWS}
      </EntityList>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
