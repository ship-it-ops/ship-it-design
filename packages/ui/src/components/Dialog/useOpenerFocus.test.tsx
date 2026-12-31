import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CommandPalette } from '../../patterns/CommandPalette';
import { FormDrawer } from '../../patterns/FormDrawer';
import { Lightbox } from '../../patterns/Lightbox';
import { ListingDetail } from '../../patterns/ListingDetail';
import { WizardDialog } from '../../patterns/WizardDialog';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '../ContextMenu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, MenuItem } from '../DropdownMenu';
import { Popover, PopoverContent, PopoverTrigger } from '../Popover';

import { AlertDialog, AlertDialogCancel } from './AlertDialog';
import { Dialog, type DialogProps } from './Dialog';
import { Drawer } from './Drawer';
import { Sheet } from './Sheet';

interface OverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
}

/** Each overlay, the role it has and the name of its own closing button. */
const overlays = [
  {
    name: 'Dialog',
    role: 'dialog',
    closeName: 'Close',
    Overlay: (props: OverlayProps) => <Dialog title="Edit" closeButton {...props} />,
  },
  {
    name: 'AlertDialog',
    role: 'alertdialog',
    closeName: 'Cancel',
    Overlay: (props: OverlayProps) => (
      <AlertDialog title="Edit" footer={<AlertDialogCancel>Cancel</AlertDialogCancel>} {...props} />
    ),
  },
  {
    name: 'Drawer',
    role: 'dialog',
    closeName: 'Close',
    Overlay: (props: OverlayProps) => <Drawer title="Edit" {...props} />,
  },
  {
    name: 'FormDrawer',
    role: 'dialog',
    closeName: 'Cancel',
    Overlay: (props: OverlayProps) => <FormDrawer title="Edit" {...props} />,
  },
  {
    name: 'WizardDialog',
    role: 'dialog',
    closeName: 'Cancel',
    Overlay: ({ children, ...props }: OverlayProps) => (
      <WizardDialog
        title="Edit"
        steps={[{ id: 'only', label: 'Only', content: children }]}
        cancelLabel="Cancel"
        onCancel={() => props.onOpenChange(false)}
        {...props}
      />
    ),
  },
  {
    name: 'Sheet',
    role: 'dialog',
    closeName: 'Close',
    Overlay: ({ children, ...props }: OverlayProps) => (
      <Sheet title="Edit" {...props}>
        {children}
        <button onClick={() => props.onOpenChange(false)}>Close</button>
      </Sheet>
    ),
  },
];

// Radix moves focus on close in a timeout after the content unmounts.
async function waitForClose(role = 'dialog', name = 'Edit') {
  await waitFor(() => expect(screen.queryByRole(role, { name })).not.toBeInTheDocument());
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe.each(overlays)('$name opened through `open`', ({ role, closeName, Overlay }) => {
  function OpenedByButton({ focusesField = false }: { focusesField?: boolean }) {
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(true);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        {shown && (
          <Overlay open={open} onOpenChange={setOpen}>
            {/* eslint-disable-next-line jsx-a11y/no-autofocus -- what the test is about */}
            <input aria-label="Name" autoFocus={focusesField} />
            <button type="button" onClick={() => setShown(false)}>
              Leave
            </button>
          </Overlay>
        )}
      </>
    );
  }

  async function openFromButton() {
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    expect(screen.getByRole(role)).toContainElement(document.activeElement as HTMLElement);
    return opener;
  }

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    ['its own button', () => userEvent.click(screen.getByRole('button', { name: closeName }))],
    [
      'its parent no longer rendering it',
      () => userEvent.click(screen.getByRole('button', { name: 'Leave' })),
    ],
  ])('returns focus to the opener after %s', async (_way, close) => {
    render(<OpenedByButton />);
    const opener = await openFromButton();
    await close();
    await waitForClose(role);
    expect(opener).toHaveFocus();
  });

  it('returns focus to the opener when a field inside has autoFocus', async () => {
    render(<OpenedByButton focusesField />);
    const opener = await openFromButton();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitForClose(role);
    expect(opener).toHaveFocus();
  });
});

describe.each([
  {
    name: 'CommandPalette',
    Overlay: (props: OverlayProps) => (
      <CommandPalette
        query=""
        onQueryChange={() => {}}
        groups={[]}
        onSelect={() => {}}
        {...props}
      />
    ),
  },
  {
    name: 'Lightbox',
    Overlay: (props: OverlayProps) => (
      <Lightbox items={['one']} renderItem={() => 'Photo'} {...props} />
    ),
  },
  {
    name: 'ListingDetail',
    Overlay: (props: OverlayProps) => (
      <ListingDetail
        photos={['one']}
        renderPhoto={() => 'Photo'}
        title="Listing"
        price="$1"
        noStructuredData
        {...props}
      />
    ),
  },
])('$name opened through `open`', ({ Overlay }) => {
  it('returns focus to the opener after Escape', async () => {
    function OpenedByButton() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Overlay open={open} onOpenChange={setOpen} />
        </>
      );
    }
    render(<OpenedByButton />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

describe('useOpenerFocus', () => {
  it.each([
    ['sticky', true],
    ['static', undefined],
  ])('asks for no scrolling only for an opener in a sticky box: %s', async (position, expected) => {
    function InHeader() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <header style={{ position: position as 'sticky' | 'static' }}>
            <button onClick={() => setOpen(true)}>Open</button>
          </header>
          <Dialog open={open} onOpenChange={setOpen} title="Edit" />
        </>
      );
    }
    render(<InHeader />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    const focus = vi.spyOn(opener, 'focus');
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(opener).toHaveFocus();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus.mock.calls[0]?.[0]?.preventScroll || undefined).toBe(expected);
  });

  it('returns focus to what opened a drawer whose button closed it and opened a dialog', async () => {
    function DrawerThenDialog() {
      const [drawer, setDrawer] = useState(false);
      const [dialog, setDialog] = useState(false);
      return (
        <>
          <button onClick={() => setDrawer(true)}>Open</button>
          <Drawer open={drawer} onOpenChange={setDrawer} title="First">
            <button
              onClick={() => {
                setDrawer(false);
                setDialog(true);
              }}
            >
              Next
            </button>
          </Drawer>
          <Dialog open={dialog} onOpenChange={setDialog} title="Edit" />
        </>
      );
    }
    render(<DrawerThenDialog />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitForClose('dialog', 'First');
    expect(screen.getByRole('dialog', { name: 'Edit' })).toContainElement(
      document.activeElement as HTMLElement,
    );
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it('returns focus to what opened the first of three overlays that gave way to each other', async () => {
    function Chain() {
      const [step, setStep] = useState(0);
      const close = () => setStep(0);
      return (
        <>
          <button onClick={() => setStep(1)}>Open</button>
          <Drawer open={step === 1} onOpenChange={close} title="First">
            <button onClick={() => setStep(2)}>To second</button>
          </Drawer>
          <Dialog open={step === 2} onOpenChange={close} title="Second">
            <button onClick={() => setStep(3)}>To third</button>
          </Dialog>
          <Dialog open={step === 3} onOpenChange={close} title="Edit" />
        </>
      );
    }
    render(<Chain />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'To second' }));
    await waitForClose('dialog', 'First');
    await userEvent.click(screen.getByRole('button', { name: 'To third' }));
    await waitForClose('dialog', 'Second');
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it('does not send focus behind a drawer that is still open', async () => {
    function PopoverInDrawer() {
      const [drawer, setDrawer] = useState(false);
      const [popover, setPopover] = useState(false);
      const [dialog, setDialog] = useState(false);
      return (
        <>
          <button onClick={() => setDrawer(true)}>Open</button>
          <Drawer open={drawer} onOpenChange={setDrawer} title="First">
            <Popover open={popover} onOpenChange={setPopover}>
              <PopoverTrigger>More</PopoverTrigger>
              <PopoverContent>
                <button
                  onClick={() => {
                    setPopover(false);
                    setDialog(true);
                  }}
                >
                  Next
                </button>
              </PopoverContent>
            </Popover>
          </Drawer>
          <Dialog open={dialog} onOpenChange={setDialog} title="Edit" />
        </>
      );
    }
    render(<PopoverInDrawer />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(screen.getByRole('dialog', { name: 'First' })).toBeInTheDocument();
    expect(opener).not.toHaveFocus();
  });

  it('keeps focus in an open drawer when the button in it that opened a dialog has gone', async () => {
    function DeleteInDrawer() {
      const [drawer, setDrawer] = useState(false);
      const [dialog, setDialog] = useState(false);
      const [row, setRow] = useState(true);
      return (
        <>
          <button onClick={() => setDrawer(true)}>Open</button>
          <Drawer open={drawer} onOpenChange={setDrawer} title="First">
            {row && <button onClick={() => setDialog(true)}>Delete</button>}
          </Drawer>
          <Dialog open={dialog} onOpenChange={setDialog} title="Edit">
            <button
              onClick={() => {
                setRow(false);
                setDialog(false);
              }}
            >
              Confirm
            </button>
          </Dialog>
        </>
      );
    }
    render(<DeleteInDrawer />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitForClose();
    expect(opener).not.toHaveFocus();
  });

  it('returns focus to what opened an overlay that is mounted already open', async () => {
    function MountedOpen() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          {open && <Dialog open onOpenChange={setOpen} title="Edit" />}
        </>
      );
    }
    render(<MountedOpen />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it('returns focus to the opener of each opening, not of the first', async () => {
    function TwoOpeners() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>First</button>
          <button onClick={() => setOpen(true)}>Second</button>
          <Dialog open={open} onOpenChange={setOpen} title="Edit" />
        </>
      );
    }
    render(<TwoOpeners />);
    for (const name of ['First', 'Second']) {
      const opener = screen.getByRole('button', { name });
      await userEvent.click(opener);
      await userEvent.keyboard('{Escape}');
      await waitForClose();
      expect(opener).toHaveFocus();
    }
  });

  describe('opened from a menu item', () => {
    function OpenedFromMenu({ buttonId }: { buttonId?: string }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger id={buttonId}>Row actions</DropdownMenuTrigger>
            <DropdownMenuContent>
              <MenuItem onSelect={() => setOpen(true)}>Rename</MenuItem>
              <RadixMenu.Sub>
                <RadixMenu.SubTrigger>More</RadixMenu.SubTrigger>
                <RadixMenu.SubContent>
                  <MenuItem onSelect={() => setOpen(true)}>Archive</MenuItem>
                </RadixMenu.SubContent>
              </RadixMenu.Sub>
            </DropdownMenuContent>
          </DropdownMenu>
          <Dialog open={open} onOpenChange={setOpen} title="Edit" />
        </>
      );
    }

    it.each([
      ['', undefined],
      [' that has an id of its own', 'row-actions'],
    ])("returns focus to the menu's button%s", async (_case, buttonId) => {
      render(<OpenedFromMenu buttonId={buttonId} />);
      const button = screen.getByRole('button', { name: 'Row actions' });
      await userEvent.click(button);
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
      await screen.findByRole('dialog', { name: 'Edit' });
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
      await userEvent.keyboard('{Escape}');
      await waitForClose();
      expect(button).toHaveFocus();
    });

    it("returns focus to the outer menu's button from an item of a submenu", async () => {
      render(<OpenedFromMenu />);
      const button = screen.getByRole('button', { name: 'Row actions' });
      button.focus();
      await userEvent.keyboard('{Enter}');
      await screen.findByRole('menuitem', { name: 'Rename' });
      await userEvent.keyboard('{ArrowDown}{ArrowRight}');
      const item = await screen.findByRole('menuitem', { name: 'Archive' });
      await waitFor(() => expect(item).toHaveFocus());
      await userEvent.keyboard('{Enter}');
      await screen.findByRole('dialog', { name: 'Edit' });
      await userEvent.keyboard('{Escape}');
      await waitForClose();
      expect(button).toHaveFocus();
    });

    it('leaves focus on the page after a context menu, which has no button', async () => {
      function OpenedFromContextMenu() {
        const [open, setOpen] = useState(false);
        return (
          <>
            <ContextMenu>
              <ContextMenuTrigger>
                <div>Row</div>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem onSelect={() => setOpen(true)}>Rename</ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
            <Dialog open={open} onOpenChange={setOpen} title="Edit" />
          </>
        );
      }
      render(<OpenedFromContextMenu />);
      fireEvent.contextMenu(screen.getByText('Row'));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
      await screen.findByRole('dialog', { name: 'Edit' });
      await userEvent.keyboard('{Escape}');
      await waitForClose();
      expect(document.body).toHaveFocus();
    });
  });

  it('returns focus to a button inside a drawer that stays open', async () => {
    function DialogInDrawer() {
      const [open, setOpen] = useState(false);
      return (
        <Drawer defaultOpen title="Filters">
          <button onClick={() => setOpen(true)}>Open</button>
          <Dialog open={open} onOpenChange={setOpen} title="Edit" />
        </Drawer>
      );
    }
    render(<DialogInDrawer />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(opener).toHaveFocus();
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
  });

  it('leaves focus where the app put it in an effect on close', async () => {
    function FocusesOnClose() {
      const [open, setOpen] = useState(false);
      const wasOpen = useRef(false);
      const otherRef = useRef<HTMLButtonElement>(null);
      useEffect(() => {
        if (wasOpen.current && !open) otherRef.current?.focus();
        wasOpen.current = open;
      }, [open]);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <button ref={otherRef}>Other</button>
          <Dialog open={open} onOpenChange={setOpen} title="Edit" />
        </>
      );
    }
    render(<FocusesOnClose />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(screen.getByRole('button', { name: 'Other' })).toHaveFocus();
  });

  it('leaves focus on the page when the caller prevents the default and focuses nothing', async () => {
    function PreventsDefault() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Dialog
            open={open}
            onOpenChange={setOpen}
            title="Edit"
            onCloseAutoFocus={(event) => event.preventDefault()}
          />
        </>
      );
    }
    render(<PreventsDefault />);
    await userEvent.click(screen.getByRole('button', { name: 'Open' }));
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(document.body).toHaveFocus();
  });

  it('leaves focus on the page when the opener is gone', async () => {
    function OpenerGoes() {
      const [open, setOpen] = useState(false);
      const [deleted, setDeleted] = useState(false);
      return (
        <>
          {!deleted && <button onClick={() => setOpen(true)}>Open</button>}
          <Dialog open={open} onOpenChange={setOpen} title="Edit">
            <button onClick={() => setDeleted(true)}>Delete</button>
          </Dialog>
        </>
      );
    }
    render(<OpenerGoes />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(opener).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitForClose();
    expect(document.body).toHaveFocus();
  });
});

describe.each([
  ['Dialog', (props: DialogProps) => <Dialog title="Edit" closeButton {...props} />],
  ['Drawer', (props: DialogProps) => <Drawer title="Edit" {...props} />],
])('closing a %s by a press outside it', (_name, Overlay) => {
  /** The app keeps the overlay open the first `refusals` times it is asked to close it. */
  function OpenedByButton({ modal, refusals = 0 }: { modal: boolean; refusals?: number }) {
    const [open, setOpen] = useState(false);
    const refusalsLeft = useRef(refusals);
    return (
      <>
        <button onClick={() => setOpen(true)}>Open</button>
        <p>Empty part of the page</p>
        <Overlay
          modal={modal}
          open={open}
          onOpenChange={(next) => {
            if (refusalsLeft.current > 0) refusalsLeft.current -= 1;
            else setOpen(next);
          }}
        >
          <button onClick={() => setOpen(false)}>Done</button>
        </Overlay>
      </>
    );
  }

  const pressPage = () => userEvent.click(screen.getByText('Empty part of the page'));

  async function openFromButton() {
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    // Radix listens for presses outside from a timeout after it opens.
    await new Promise((resolve) => setTimeout(resolve, 0));
    return opener;
  }

  it('leaves focus on the page when it is not modal', async () => {
    render(<OpenedByButton modal={false} />);
    await openFromButton();
    await pressPage();
    await waitForClose();
    expect(document.body).toHaveFocus();
  });

  it('returns focus to the opener when it is modal', async () => {
    render(<OpenedByButton modal />);
    const opener = await openFromButton();
    const overlay = document.querySelector('body > [data-state="open"]:not([role="dialog"])');
    await userEvent.click(overlay!);
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    ['its close button', () => userEvent.click(screen.getByRole('button', { name: 'Close' }))],
  ])('control: returns focus from one that is not modal after %s', async (_way, close) => {
    render(<OpenedByButton modal={false} />);
    const opener = await openFromButton();
    await close();
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it.each([
    ['its own button', () => userEvent.click(screen.getByRole('button', { name: 'Done' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
  ])('returns focus after %s, when an earlier press outside left it open', async (_way, close) => {
    render(<OpenedByButton modal={false} refusals={1} />);
    const opener = await openFromButton();
    await pressPage();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await close();
    await waitForClose();
    expect(opener).toHaveFocus();
  });

  it('returns focus when the app closes it, after a press outside closed it before', async () => {
    render(<OpenedByButton modal={false} />);
    await openFromButton();
    await pressPage();
    await waitForClose();
    const opener = await openFromButton();
    // A bare click event, with no press or key before it, as when a request ends.
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitForClose();
    expect(opener).toHaveFocus();
  });
});
