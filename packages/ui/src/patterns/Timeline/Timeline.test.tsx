import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Timeline, TimelineItem } from './Timeline';

const events = [
  {
    title: 'Connector added',
    description: 'github · 4 repos',
    time: 'just now',
    tone: 'accent' as const,
  },
  {
    title: 'Schema extracted',
    description: '142 entity types',
    time: '4m ago',
    tone: 'ok' as const,
  },
];

describe('Timeline', () => {
  it('renders events', () => {
    render(<Timeline events={events} />);
    expect(screen.getByText('Connector added')).toBeInTheDocument();
    expect(screen.getByText('Schema extracted')).toBeInTheDocument();
  });

  it('supports children composition', () => {
    render(
      <Timeline>
        <TimelineItem>One</TimelineItem>
        <TimelineItem>Two</TimelineItem>
      </Timeline>,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  it('draws the rail and the markers at the start of the list, whichever side that is', () => {
    render(<Timeline events={events} />);
    const list = screen.getByRole('list');
    expect(list).toHaveClass('ps-6', 'before:absolute', 'before:start-[7px]');
    expect(list).not.toHaveClass('pl-6');
    expect(list).not.toHaveClass('before:left-[7px]');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    for (const item of items) {
      // The marker is decoration, so it has no role: it is the first thing in an item.
      const marker = item.firstElementChild;
      expect(marker).toHaveClass('absolute', '-start-6');
      expect(marker).not.toHaveClass('-left-6');
    }
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Timeline events={events} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
