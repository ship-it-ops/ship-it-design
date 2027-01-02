import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ActivityTimeline, type ActivityEvent } from './ActivityTimeline';

const NOW = new Date('2026-05-10T12:00:00Z');

const EVENTS: ActivityEvent[] = [
  {
    id: 'deploy-1',
    icon: '↑',
    actor: { name: 'maya' },
    title: 'Deployed checkout-api',
    at: new Date('2026-05-10T11:30:00Z'),
    payload: '+ 12 commits',
    tone: 'ok',
  },
  {
    id: 'incident-1',
    actor: { name: 'liam' },
    title: 'Opened incident INC-204',
    at: new Date('2026-05-09T12:00:00Z'),
    tone: 'err',
  },
];

describe('ActivityTimeline', () => {
  it('renders each event title', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    expect(screen.getByText('Deployed checkout-api')).toBeInTheDocument();
    expect(screen.getByText('Opened incident INC-204')).toBeInTheDocument();
  });

  it('formats event times deterministically when relativeNow is supplied', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    expect(screen.getByText('30m ago')).toBeInTheDocument();
    expect(screen.getByText('1d ago')).toBeInTheDocument();
  });

  it('shows the actor name when provided', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    expect(screen.getByText('maya')).toBeInTheDocument();
  });

  it('renders a payload preview when provided', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    expect(screen.getByText('+ 12 commits')).toBeInTheDocument();
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  it('draws the rail and the markers at the start of the list, whichever side that is', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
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

  it('pushes the time of an event to the end of its row, whichever side that is', () => {
    render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    for (const time of [screen.getByText('30m ago'), screen.getByText('1d ago')]) {
      expect(time).toHaveClass('ms-auto');
      expect(time).not.toHaveClass('ml-auto');
    }
  });

  it('has no a11y violations', async () => {
    const { container } = render(<ActivityTimeline events={EVENTS} relativeNow={NOW} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
