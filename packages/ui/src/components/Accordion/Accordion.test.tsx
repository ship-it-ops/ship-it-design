import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  type AccordionTriggerProps,
} from './Accordion';

function Setup({ type = 'single' as 'single' | 'multiple' }) {
  return (
    <Accordion type={type as 'single'} collapsible>
      <AccordionItem value="one">
        <AccordionTrigger>What is included?</AccordionTrigger>
        <AccordionContent>Unlimited mileage and basic protection.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="two">
        <AccordionTrigger>Cancellation policy</AccordionTrigger>
        <AccordionContent>Free cancellation up to 24 hours before pickup.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

describe('Accordion', () => {
  it('expands a section on trigger click', async () => {
    render(<Setup />);
    const first = screen.getByRole('button', { name: 'What is included?' });
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
  });

  it('only one section open in single mode', async () => {
    render(<Setup />);
    const first = screen.getByRole('button', { name: 'What is included?' });
    const second = screen.getByRole('button', { name: 'Cancellation policy' });
    await userEvent.click(first);
    await userEvent.click(second);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(second).toHaveAttribute('aria-expanded', 'true');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Setup />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('AccordionTrigger leadingIcon', () => {
  function renderWithIcon(leadingIcon: AccordionTriggerProps['leadingIcon']) {
    return render(
      <Accordion type="single" collapsible>
        <AccordionItem value="one">
          <AccordionTrigger leadingIcon={leadingIcon}>What is included?</AccordionTrigger>
          <AccordionContent>Unlimited mileage and basic protection.</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
  }

  it('looks a string up as an icon name', () => {
    renderWithIcon('list');
    const trigger = screen.getByRole('button', { name: 'What is included?' });
    // The glyph is a direct child of the trigger, with no wrapper around it.
    const glyph = trigger.querySelector(':scope > svg:first-child');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(glyph).toHaveAttribute('width', '16px');
    expect(glyph).toHaveClass('text-text-dim', 'shrink-0');
  });

  it('draws an element, hidden from screen readers and out of the name', async () => {
    const { container } = renderWithIcon(
      <svg data-testid="own-icon" role="img" width={16} height={16}>
        <title>Shield</title>
      </svg>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('What is included?');
    const wrapper = screen.getByTestId('own-icon').parentElement;
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
    expect(wrapper).toHaveClass('text-text-dim', 'inline-flex', 'shrink-0');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
