import * as RadixDialog from '@radix-ui/react-dialog';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Select } from '../Select';

import { Dialog, DialogContent, DialogRoot } from './Dialog';

function Stateful({ initial = true }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return <Dialog open={open} onOpenChange={setOpen} title="Confirm" description="Sure?" />;
}

// The overlay has no role or name. Radix portals it straight into `body`
// beside the content, so it is the open element there that is not the dialog.
function getOverlay(): HTMLElement {
  const overlay = document.querySelector<HTMLElement>(
    'body > [data-state="open"]:not([role="dialog"])',
  );
  if (!overlay) throw new Error('Dialog overlay not found');
  return overlay;
}

describe('Dialog', () => {
  it('renders title and description when open', () => {
    render(<Dialog open title="Confirm" description="Sure?" />);
    expect(screen.getByRole('dialog')).toHaveAccessibleName('Confirm');
    expect(screen.getByText('Sure?')).toBeInTheDocument();
  });

  it('hides when closed', () => {
    render(<Dialog open={false} title="Confirm" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes via ESC', async () => {
    render(<Stateful />);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has no a11y violations when open', async () => {
    render(
      <Dialog open title="Confirm" description="Sure?">
        <p>body</p>
      </Dialog>,
    );
    // Radix portals `Content` outside the RTL render root, so scanning
    // `container` would walk an empty wrapper and pass trivially. Scan the
    // whole document body to exercise the open dialog.
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it('has no a11y violations when open with a close button', async () => {
    render(
      <Dialog open title="Confirm" description="Sure?" closeButton>
        <p>body</p>
      </Dialog>,
    );
    // Radix portals `Content`, so scan the document body (see above).
    expect(await axe(document.body)).toHaveNoViolations();
  });

  describe('dismissible={false}', () => {
    it('does not close on Escape', async () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog
          open
          onOpenChange={onOpenChange}
          title="Confirm"
          dismissible={false}
          footer={<button>Done</button>}
        />,
      );
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('does not close on a click on the overlay', async () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog
          open
          onOpenChange={onOpenChange}
          title="Confirm"
          dismissible={false}
          footer={<button>Done</button>}
        />,
      );
      await userEvent.click(getOverlay());
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('control: an ordinary dialog does close on Escape', async () => {
      const onOpenChange = vi.fn();
      render(<Dialog open onOpenChange={onOpenChange} title="Confirm" />);
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('control: an ordinary dialog does close on a click on the overlay', async () => {
      const onOpenChange = vi.fn();
      render(<Dialog open onOpenChange={onOpenChange} title="Confirm" />);
      await userEvent.click(getOverlay());
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe("a caller's onEscapeKeyDown on DialogContent", () => {
    it('is still called on an ordinary dialog', async () => {
      const onOpenChange = vi.fn();
      const onEscapeKeyDown = vi.fn();
      render(
        <DialogRoot open onOpenChange={onOpenChange}>
          <DialogContent aria-describedby={undefined} onEscapeKeyDown={onEscapeKeyDown}>
            <RadixDialog.Title>Confirm</RadixDialog.Title>
          </DialogContent>
        </DialogRoot>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onEscapeKeyDown).toHaveBeenCalledOnce();
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('is still called with dismissible={false}', async () => {
      const onOpenChange = vi.fn();
      const onEscapeKeyDown = vi.fn();
      render(
        <DialogRoot open onOpenChange={onOpenChange}>
          <DialogContent
            aria-describedby={undefined}
            dismissible={false}
            onEscapeKeyDown={onEscapeKeyDown}
          >
            <RadixDialog.Title>Confirm</RadixDialog.Title>
          </DialogContent>
        </DialogRoot>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onEscapeKeyDown).toHaveBeenCalledOnce();
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  // The Select opens a layer of its own on top of the dialog's. These fail
  // (the focus traps pull focus back and forth until the stack overflows) when
  // the Select carries its own copy of Radix's focus and layer internals
  // instead of the copy the dialog uses.
  describe('with a Select inside', () => {
    function renderWithSelect() {
      const onOpenChange = vi.fn();
      render(
        <Dialog open onOpenChange={onOpenChange} title="Edit">
          <Select aria-label="Env" options={['A', 'B']} />
        </Dialog>,
      );
      return { onOpenChange, trigger: screen.getByRole('combobox', { name: 'Env' }) };
    }

    it('shows the options when its trigger is clicked', async () => {
      const { trigger } = renderWithSelect();
      await userEvent.click(trigger);
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'A' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'B' })).toBeInTheDocument();
    });

    it('closes the list on a choice and shows the choice in the trigger', async () => {
      const { onOpenChange, trigger } = renderWithSelect();
      await userEvent.click(trigger);
      await userEvent.click(await screen.findByRole('option', { name: 'B' }));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(trigger).toHaveTextContent('B');
      expect(onOpenChange).not.toHaveBeenCalled();
    });
  });

  describe('closeButton', () => {
    it('renders no close button by default', () => {
      render(<Dialog open title="Confirm" />);
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('renders a button named "Close" that closes the dialog', async () => {
      const onOpenChange = vi.fn();
      render(<Dialog open onOpenChange={onOpenChange} title="Confirm" closeButton />);
      await userEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('takes its name from closeLabel', () => {
      render(<Dialog open title="Confirm" closeButton closeLabel="Shut" />);
      expect(screen.getByRole('button', { name: 'Shut' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('is not rendered with dismissible={false}', () => {
      const onOpenChange = vi.fn();
      render(
        <Dialog
          open
          onOpenChange={onOpenChange}
          title="Confirm"
          closeButton
          dismissible={false}
          footer={<button>Done</button>}
        />,
      );
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('sits in the top corner of the end side, the right in left-to-right', () => {
      render(<Dialog open title="Confirm" closeButton />);
      const close = screen.getByRole('button', { name: 'Close' });
      expect(close).toHaveClass('absolute', 'top-4', 'end-4');
      expect(close).not.toHaveClass('right-4');
    });

    it('keeps the title clear of it on the end side', () => {
      render(<Dialog open title="Confirm" closeButton />);
      const title = screen.getByRole('heading', { name: 'Confirm' });
      expect(title).toHaveClass('pe-[24px]');
      expect(title).not.toHaveClass('pr-[24px]');
    });

    it('leaves the title its full width when there is no close button', () => {
      render(<Dialog open title="Confirm" />);
      expect(screen.getByRole('heading', { name: 'Confirm' })).not.toHaveClass('pe-[24px]');
    });
  });

  it('lets the caller choose where focus goes with onOpenAutoFocus', () => {
    const onOpenAutoFocus = vi.fn((event: Event) => {
      event.preventDefault();
      screen.getByRole('button', { name: 'Second' }).focus();
    });
    render(
      <Dialog open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        <button type="button">Second</button>
      </Dialog>,
    );
    expect(onOpenAutoFocus).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });

  it('does not call onOpenAutoFocus when a field has autoFocus', () => {
    const onOpenAutoFocus = vi.fn();
    render(
      <Dialog open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        {/* eslint-disable-next-line jsx-a11y/no-autofocus -- autoFocus is what this tests */}
        <input aria-label="Name" autoFocus />
      </Dialog>,
    );
    expect(onOpenAutoFocus).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('lets the caller send focus elsewhere with onCloseAutoFocus', async () => {
    function SendsFocusElsewhere() {
      const [open, setOpen] = useState(false);
      const otherRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <button ref={otherRef}>Elsewhere</button>
          <Dialog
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
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    // Radix moves focus in a timeout after the content unmounts.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus());
  });

  it('wraps its footer', () => {
    render(<Dialog open title="Confirm" footer={<button>Done</button>} />);
    expect(screen.getByRole('button', { name: 'Done' }).parentElement).toHaveClass('flex-wrap');
  });

  describe('when it is taller than the window', () => {
    const scroller = (element: HTMLElement) => element.closest('.overflow-y-auto');

    it('caps its panel at the height of the window', () => {
      render(<Dialog open title="Confirm" description="Sure?" />);
      expect(screen.getByRole('dialog')).toHaveClass('max-h-[calc(100dvh-40px)]', 'flex-col');
    });

    it('scrolls the description and children together, not the title or footer', () => {
      render(
        <Dialog open title="Confirm" description="Sure?" footer={<button>Done</button>}>
          <p>body</p>
        </Dialog>,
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
        <Dialog open title="Confirm">
          <p>body</p>
        </Dialog>,
      );
      expect(scroller(screen.getByText('body'))).toHaveClass('relative');
    });

    it('has no scrolling element with only a title and a footer', () => {
      render(<Dialog open title="Confirm" footer={<button>Done</button>} />);
      expect(screen.getByRole('dialog').querySelector('.overflow-y-auto')).toBeNull();
      expect(screen.getByRole('heading', { name: 'Confirm' })).toHaveClass('mb-0');
    });

    it('leaves the space above the footer to the footer when there are no children', () => {
      render(<Dialog open title="Confirm" description="Sure?" footer={<button>Done</button>} />);
      expect(screen.getByText('Sure?')).toHaveClass('mb-0');
    });

    it('scrolls its children when it has no title', () => {
      render(
        <Dialog open>
          <p>body</p>
        </Dialog>,
      );
      expect(scroller(screen.getByText('body'))).toBeInTheDocument();
    });
  });
});
