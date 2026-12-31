import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';

import { Dialog, useEscapeWithin } from '../index';

/** A control of an app's own: a button that shows a list, which Escape closes. */
function FruitPicker({ onDismiss }: { onDismiss?: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEscapeWithin(
    ref,
    () => {
      setOpen(false);
      onDismiss?.();
    },
    open,
  );
  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(true)}>
        Pick a fruit
      </button>
      {open && (
        <ul aria-label="Fruits">
          <li>Apple</li>
        </ul>
      )}
    </div>
  );
}

function FruitDialog(props: { onDismiss?: () => void; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(true);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        props.onOpenChange?.(next);
      }}
      title="Order"
      description="Choose what to order."
    >
      <FruitPicker onDismiss={props.onDismiss} />
    </Dialog>
  );
}

/** Two things Escape closes, one inside the other, enabled one after the other. */
function Nested({ first }: { first: string }) {
  const [open, setOpen] = useState<readonly string[]>([]);
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const close = (name: string) => setOpen((names) => names.filter((other) => other !== name));
  useEscapeWithin(outer, () => close('outer'), open.includes('outer'));
  useEscapeWithin(inner, () => close('inner'), open.includes('inner'));
  const second = first === 'outer' ? 'inner' : 'outer';
  return (
    <div ref={outer}>
      <button
        type="button"
        onClick={() => {
          flushSync(() => setOpen([first]));
          setOpen([first, second]);
        }}
      >
        Open both
      </button>
      {open.includes('outer') && <p>Outer editor</p>}
      <div ref={inner}>
        <input aria-label="Name" />
        {open.includes('inner') && <p>Inner list</p>}
      </div>
    </div>
  );
}

describe('useEscapeWithin', () => {
  it('closes the list in a Dialog on the first Escape and the Dialog on the second', async () => {
    const user = userEvent.setup();
    render(<FruitDialog />);
    await user.click(screen.getByRole('button', { name: 'Pick a fruit' }));
    expect(screen.getByRole('list', { name: 'Fruits' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('list', { name: 'Fruits' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Order' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Order' })).not.toBeInTheDocument();
  });

  it('calls nothing on an Escape that cancels a composition', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const onOpenChange = vi.fn();
    render(<FruitDialog onDismiss={onDismiss} onOpenChange={onOpenChange} />);
    const button = screen.getByRole('button', { name: 'Pick a fruit' });
    await user.click(button);

    fireEvent.keyDown(button, { key: 'Escape', isComposing: true });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole('list', { name: 'Fruits' })).toBeInTheDocument();
  });

  // The outer listener is attached first when it is enabled first, and last when it is enabled last.
  it.each(['outer', 'inner'])(
    'calls only the innermost handler, with the %s one enabled first',
    async (first) => {
      const user = userEvent.setup();
      render(<Nested first={first} />);
      await user.click(screen.getByRole('button', { name: 'Open both' }));
      const field = screen.getByRole('textbox', { name: 'Name' });
      field.focus();

      await user.keyboard('{Escape}');
      expect(screen.queryByText('Inner list')).not.toBeInTheDocument();
      expect(screen.getByText('Outer editor')).toBeInTheDocument();

      await user.keyboard('{Escape}');
      expect(screen.queryByText('Outer editor')).not.toBeInTheDocument();
    },
  );
});
