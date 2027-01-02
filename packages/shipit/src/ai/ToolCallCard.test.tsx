import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ToolCallCard } from './ToolCallCard';

describe('ToolCallCard', () => {
  it('renders the tool name and status', () => {
    render(<ToolCallCard name="graph.query" status="94ms · 142 rows" />);
    expect(screen.getByText('graph.query')).toBeInTheDocument();
    expect(screen.getByText('94ms · 142 rows')).toBeInTheDocument();
  });

  it('shows running text when streaming', () => {
    render(<ToolCallCard name="docs.search" running />);
    expect(screen.getByText(/running/)).toBeInTheDocument();
  });

  it('pushes the status to the end of the header, whichever side that is', () => {
    render(<ToolCallCard name="graph.query" status="94ms · 142 rows" />);
    const status = screen.getByText('94ms · 142 rows');
    expect(status).toHaveClass('ms-auto');
    expect(status).not.toHaveClass('ml-auto');
  });

  it('keeps the gap before the running caret on its start side, whichever side that is', () => {
    render(<ToolCallCard name="docs.search" running />);
    const caret = screen.getByText(/running/).lastElementChild;
    expect(caret).toHaveAttribute('aria-hidden');
    expect(caret).toHaveClass('ms-1');
    expect(caret).not.toHaveClass('ml-1');
  });

  it('renders body content', () => {
    render(<ToolCallCard name="graph.query">{'match (s) return s'}</ToolCallCard>);
    expect(screen.getByText('match (s) return s')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<ToolCallCard name="graph.query" status="94ms" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
