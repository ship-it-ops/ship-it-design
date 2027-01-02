import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ReasoningBlock, ReasoningStep } from './ReasoningBlock';

describe('ReasoningBlock', () => {
  it('starts collapsed by default and expands on click', async () => {
    render(
      <ReasoningBlock duration="1.8s">
        <ReasoningStep step={1}>Found service</ReasoningStep>
        <ReasoningStep step={2}>Traversed edge</ReasoningStep>
      </ReasoningBlock>,
    );
    expect(screen.queryByText('Found service')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Found service')).toBeInTheDocument();
  });

  it('infers step count from children', () => {
    render(
      <ReasoningBlock>
        <ReasoningStep step={1}>One</ReasoningStep>
        <ReasoningStep step={2}>Two</ReasoningStep>
        <ReasoningStep step={3}>Three</ReasoningStep>
      </ReasoningBlock>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('Reasoning · 3 steps');
  });

  // The frame hides its overflow, so the header's focus indicator is drawn
  // inside the header: the ring in normal colours, the outline in forced colours.
  it("draws the header's focus ring and outline inside the header, which the frame clips", () => {
    render(
      <ReasoningBlock>
        <ReasoningStep step={1}>One</ReasoningStep>
      </ReasoningBlock>,
    );
    expect(screen.getByRole('button', { name: /Reasoning/ })).toHaveClass(
      'focus-visible:ring-[3px]',
      'focus-visible:ring-inset',
      'focus-visible:-outline-offset-2',
    );
  });

  it('aligns the header text to the start and pushes the duration to the end, whichever side that is', () => {
    render(
      <ReasoningBlock duration="1.8s">
        <ReasoningStep step={1}>One</ReasoningStep>
      </ReasoningBlock>,
    );
    const header = screen.getByRole('button', { name: /Reasoning/ });
    expect(header).toHaveClass('text-start');
    expect(header).not.toHaveClass('text-left');
    const duration = screen.getByText('1.8s');
    expect(duration).toHaveClass('ms-auto');
    expect(duration).not.toHaveClass('ml-auto');
  });

  it('indents the steps from the start, with the gap after a step number on its end side', () => {
    render(
      <ReasoningBlock defaultOpen>
        <ReasoningStep step={1}>Found service</ReasoningStep>
      </ReasoningBlock>,
    );
    const body = screen.getByText('Found service').parentElement;
    expect(body).toHaveClass('ps-9');
    expect(body).not.toHaveClass('pl-9');
    const number = screen.getByText('1.');
    expect(number).toHaveClass('me-[6px]');
    expect(number).not.toHaveClass('mr-[6px]');
  });

  it('mirrors the marker in right-to-left', async () => {
    render(
      <ReasoningBlock>
        <ReasoningStep step={1}>One</ReasoningStep>
      </ReasoningBlock>,
    );
    const header = screen.getByRole('button', { name: /Reasoning/ });
    // A transform does not apply to a plain inline box: the marker is an item
    // of the header's flex row.
    expect(header).toHaveClass('flex');
    expect(within(header).getByText('▸')).toHaveClass('scale-x-[var(--ship-dir,1)]');
    await userEvent.click(header);
    expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(within(header).getByText('▾')).toHaveClass('scale-x-[var(--ship-dir,1)]');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <ReasoningBlock defaultOpen duration="1.8s">
        <ReasoningStep step={1}>One</ReasoningStep>
      </ReasoningBlock>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
