import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Button } from '../Button';

import { AlertDialog, AlertDialogAction, AlertDialogCancel } from './AlertDialog';

function Stateful({ initial = true }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <AlertDialog
      open={open}
      onOpenChange={setOpen}
      title="Disconnect?"
      description="This action cannot be undone."
      footer={
        <>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction>Disconnect</AlertDialogAction>
        </>
      }
    />
  );
}

describe('AlertDialog', () => {
  it('renders title and description when open', () => {
    render(
      <AlertDialog open title="Disconnect?" description="Cannot be undone.">
        <p>extra body</p>
      </AlertDialog>,
    );
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveAccessibleName('Disconnect?');
    expect(screen.getByText('Cannot be undone.')).toBeInTheDocument();
    expect(screen.getByText('extra body')).toBeInTheDocument();
  });

  it('renders without a description when none is given', () => {
    render(<AlertDialog open title="Heads up" />);
    expect(screen.getByRole('alertdialog')).toHaveAccessibleName('Heads up');
  });

  it('hides when closed', () => {
    render(<AlertDialog open={false} title="x" />);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('cancel and action buttons trigger their handlers', async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    render(
      <AlertDialog
        open
        title="Disconnect?"
        footer={
          <>
            <AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirm}>Disconnect</AlertDialogAction>
          </>
        }
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes via ESC', async () => {
    render(<Stateful />);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('stays open on Escape with dismissible={false}', async () => {
    const onOpenChange = vi.fn();
    render(
      <AlertDialog
        defaultOpen
        onOpenChange={onOpenChange}
        title="Disconnect?"
        dismissible={false}
        footer={<AlertDialogCancel>Cancel</AlertDialogCancel>}
      />,
    );
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('still closes from its cancel button with dismissible={false}', async () => {
    render(
      <AlertDialog
        defaultOpen
        title="Disconnect?"
        dismissible={false}
        footer={<AlertDialogCancel>Cancel</AlertDialogCancel>}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('lets the caller choose where focus goes with onOpenAutoFocus', () => {
    const onOpenAutoFocus = vi.fn((event: Event) => {
      event.preventDefault();
      screen.getByRole('button', { name: 'Second' }).focus();
    });
    render(
      <AlertDialog open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        <button type="button">Second</button>
      </AlertDialog>,
    );
    expect(onOpenAutoFocus).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });

  it('does not call onOpenAutoFocus when a field has autoFocus', () => {
    const onOpenAutoFocus = vi.fn();
    render(
      <AlertDialog open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        {/* eslint-disable-next-line jsx-a11y/no-autofocus -- autoFocus is what this tests */}
        <input aria-label="Name" autoFocus />
      </AlertDialog>,
    );
    expect(onOpenAutoFocus).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('opens with focus on its panel when it has plain buttons and no AlertDialogCancel', async () => {
    function OpenedByButton() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <AlertDialog
            open={open}
            title="Disconnect?"
            dismissible={false}
            footer={
              <>
                <Button>Keep</Button>
                <Button>Disconnect</Button>
              </>
            }
          />
        </>
      );
    }
    render(<OpenedByButton />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(screen.getByRole('alertdialog')).toHaveFocus());
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus();
  });

  it('opens with focus on AlertDialogCancel when it has one', async () => {
    render(<Stateful />);
    // The panel would take focus in a microtask: let it pass.
    await act(async () => {});
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('lets the caller send focus elsewhere with onCloseAutoFocus', async () => {
    function SendsFocusElsewhere() {
      const [open, setOpen] = useState(false);
      const otherRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <button ref={otherRef}>Elsewhere</button>
          <AlertDialog
            open={open}
            onOpenChange={setOpen}
            title="Confirm"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              otherRef.current?.focus();
            }}
          />
        </>
      );
    }
    render(<SendsFocusElsewhere />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    // Radix moves focus in a timeout after the content unmounts.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus());
  });

  it('wraps its footer', () => {
    render(<Stateful />);
    expect(screen.getByRole('button', { name: 'Cancel' }).parentElement).toHaveClass('flex-wrap');
  });

  it('has no a11y violations when open', async () => {
    render(<AlertDialog open title="Disconnect?" description="Cannot be undone." />);
    // Radix portals `Content` outside the RTL render root, so scanning
    // `container` would walk an empty wrapper and pass trivially. Scan the
    // whole document body to exercise the open dialog.
    expect(await axe(document.body)).toHaveNoViolations();
  });

  describe('when it is taller than the window', () => {
    const scroller = (element: HTMLElement) => element.closest('.overflow-y-auto');

    it('caps its panel at the height of the window', () => {
      render(<AlertDialog open title="Confirm" description="Sure?" />);
      expect(screen.getByRole('alertdialog')).toHaveClass('max-h-[calc(100dvh-40px)]', 'flex-col');
    });

    it('scrolls the description and children together, not the title or footer', () => {
      render(
        <AlertDialog open title="Confirm" description="Sure?" footer={<button>Done</button>}>
          <p>body</p>
        </AlertDialog>,
      );
      const body = scroller(screen.getByText('body'));
      expect(body).toBeInTheDocument();
      expect(body).toContainElement(screen.getByText('Sure?'));
      expect(body).not.toContainElement(screen.getByRole('heading', { name: 'Confirm' }));
      expect(body).not.toContainElement(screen.getByRole('button', { name: 'Done' }));
      expect(screen.getByText('Sure?')).toHaveClass('mb-[18px]');
    });

    it('positions its scrolling element, so what is absolutely positioned scrolls with it', () => {
      render(
        <AlertDialog open title="Confirm">
          <p>body</p>
        </AlertDialog>,
      );
      expect(scroller(screen.getByText('body'))).toHaveClass('relative');
    });

    it('has no scrolling element with only a title and a footer', () => {
      render(<AlertDialog open title="Confirm" footer={<button>Done</button>} />);
      expect(screen.getByRole('alertdialog').querySelector('.overflow-y-auto')).toBeNull();
      expect(screen.getByRole('heading', { name: 'Confirm' })).toHaveClass('mb-0');
    });

    it('leaves the space above the footer to the footer when there are no children', () => {
      render(
        <AlertDialog open title="Confirm" description="Sure?" footer={<button>Done</button>} />,
      );
      expect(screen.getByText('Sure?')).toHaveClass('mb-0');
    });
  });
});
