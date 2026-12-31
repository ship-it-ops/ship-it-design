import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Combobox } from '../Combobox';

import { MoreFilters } from './MoreFilters';

/** A page that holds the open state of the popover, as a controlled caller does. */
function Controlled({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MoreFilters
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          setOpen(next);
        }}
      >
        <input aria-label="Owner" />
      </MoreFilters>
      <p>{open ? 'Page says open' : 'Page says closed'}</p>
    </>
  );
}

afterEach(() => vi.restoreAllMocks());

describe('MoreFilters', () => {
  it('is a button named "More filters" by default', () => {
    render(<MoreFilters />);
    expect(screen.getByRole('button', { name: 'More filters' })).toBeInTheDocument();
  });

  it('takes its text and its name from label', () => {
    render(<MoreFilters label="Advanced filters" />);
    const button = screen.getByRole('button', { name: 'Advanced filters' });
    expect(button).toHaveTextContent('Advanced filters');
    expect(screen.queryByRole('button', { name: 'More filters' })).toBeNull();
  });

  it('positions the scrolling panel, so that a hidden label inside it cannot widen the page', () => {
    render(
      <MoreFilters defaultOpen>
        <input aria-label="Owner" />
      </MoreFilters>,
    );
    const panel = screen.getByRole('textbox', { name: 'Owner' }).parentElement;
    expect(panel).toHaveClass('overflow-y-auto', 'relative');
  });

  describe('count', () => {
    it('shows the number, hidden from assistive technology, and speaks it as words', () => {
      render(<MoreFilters count={2} />);
      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName(/More filters, 2 active/);
      const shown = within(button).getByText('2');
      expect(shown).toHaveAttribute('aria-hidden', 'true');
    });

    it('takes its words from countLabel', () => {
      render(<MoreFilters count={2} countLabel={(n) => `${n} set`} />);
      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName(/More filters, 2 set/);
      expect(button).not.toHaveAccessibleName(/active/);
    });

    it('shows no badge and adds no words at 0', () => {
      render(<MoreFilters count={0} />);
      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName('More filters');
      expect(within(button).queryByText('0')).toBeNull();
      expect(button).toHaveTextContent(/^More filters$/);
    });

    it('shows no badge and adds no words without a count', () => {
      render(<MoreFilters />);
      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName('More filters');
      expect(button).toHaveTextContent(/^More filters$/);
    });
  });

  describe('popover', () => {
    it('renders the children only once a click opens a dialog named by label', async () => {
      render(
        <MoreFilters>
          <input aria-label="Owner" />
        </MoreFilters>,
      );
      expect(screen.queryByRole('textbox', { name: 'Owner' })).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();

      await userEvent.click(screen.getByRole('button', { name: 'More filters' }));

      const dialog = screen.getByRole('dialog', { name: 'More filters' });
      expect(dialog).toContainElement(screen.getByRole('textbox', { name: 'Owner' }));
    });

    it('names the dialog after label', async () => {
      render(<MoreFilters label="Advanced filters" />);
      await userEvent.click(screen.getByRole('button', { name: 'Advanced filters' }));
      expect(screen.getByRole('dialog', { name: 'Advanced filters' })).toBeInTheDocument();
    });

    it('closes on Escape and puts focus back on the button', async () => {
      render(
        <MoreFilters>
          <input aria-label="Owner" />
        </MoreFilters>,
      );
      const button = screen.getByRole('button', { name: 'More filters' });
      await userEvent.click(button);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.queryByRole('textbox', { name: 'Owner' })).toBeNull();
      expect(button).toHaveFocus();
    });

    it('opens on the first render with defaultOpen', () => {
      render(<MoreFilters defaultOpen />);
      expect(screen.getByRole('dialog', { name: 'More filters' })).toBeInTheDocument();
    });

    it('follows open, and reports a click through onOpenChange', async () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<MoreFilters open={false} onOpenChange={onOpenChange} />);

      await userEvent.click(screen.getByRole('button', { name: 'More filters' }));
      expect(onOpenChange).toHaveBeenCalledWith(true);
      expect(screen.queryByRole('dialog')).toBeNull();

      rerender(<MoreFilters open onOpenChange={onOpenChange} />);
      expect(screen.getByRole('dialog', { name: 'More filters' })).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('opens and closes as a controlled pair with the page', async () => {
      const onOpenChange = vi.fn();
      render(<Controlled onOpenChange={onOpenChange} />);
      const button = screen.getByRole('button', { name: 'More filters' });

      await userEvent.click(button);
      expect(screen.getByText('Page says open')).toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'More filters' })).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      expect(screen.getByText('Page says closed')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    });

    it('aligns the dialog to the start of the button by default', () => {
      render(<MoreFilters defaultOpen />);
      expect(screen.getByRole('dialog')).toHaveAttribute('data-align', 'start');
    });

    it('aligns the dialog by align', () => {
      render(<MoreFilters defaultOpen align="end" />);
      expect(screen.getByRole('dialog')).toHaveAttribute('data-align', 'end');
    });

    it('merges className onto the dialog', () => {
      render(<MoreFilters defaultOpen className="custom-content" />);
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveClass('custom-content');
      expect(dialog).toHaveClass('p-0');
    });

    it('holds the children in one element that scrolls', () => {
      render(
        <MoreFilters defaultOpen>
          <input aria-label="Owner" />
          <input aria-label="Region" />
        </MoreFilters>,
      );
      const dialog = screen.getByRole('dialog');
      const scroller = dialog.firstElementChild;
      expect(scroller).toHaveClass('overflow-y-auto');
      expect(scroller).toContainElement(screen.getByRole('textbox', { name: 'Owner' }));
      expect(scroller).toContainElement(screen.getByRole('textbox', { name: 'Region' }));
    });

    it('caps its width and height at the space the screen leaves around the button', () => {
      render(
        <MoreFilters defaultOpen>
          <input aria-label="Owner" />
        </MoreFilters>,
      );
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveClass('w-[min(20rem,var(--radix-popover-content-available-width))]');
      // The dialog's 1px border at the top and the bottom sits outside the
      // scroller, so the scroller's cap leaves room for both.
      const scroller = screen.getByRole('textbox', { name: 'Owner' }).parentElement;
      expect(scroller).toHaveClass(
        'max-h-[calc(var(--radix-popover-content-available-height)-2px)]',
        'overflow-y-auto',
      );
    });
  });

  it('stays open while a Combobox inside it opens its list and an option is chosen', async () => {
    render(
      <MoreFilters>
        <Combobox aria-label="Repository" options={['api', 'web']} />
      </MoreFilters>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'More filters' }));
    const dialog = screen.getByRole('dialog', { name: 'More filters' });
    const input = screen.getByRole('combobox', { name: 'Repository' });
    await userEvent.click(input);
    const option = screen.getByRole('option', { name: 'web' });
    expect(dialog).not.toContainElement(option);
    fireEvent.pointerDown(option);
    await userEvent.click(option);
    expect(input).toHaveValue('web');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(dialog).toBeInTheDocument();
  });

  it('forwards its ref to the button', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<MoreFilters ref={ref} />);
    expect(ref.current).toBe(screen.getByRole('button', { name: 'More filters' }));
  });

  it('has no a11y violations while open', async () => {
    render(
      <MoreFilters count={1}>
        <label>
          Owner
          <input />
        </label>
      </MoreFilters>,
    );
    await userEvent.click(screen.getByRole('button', { name: /More filters/ }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    // The content is portalled out of the render container, so scan the body.
    // The `region` rule judges whether a page puts its content in landmarks;
    // that is the page's job, not a component's.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});
