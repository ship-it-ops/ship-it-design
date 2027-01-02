import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '../ContextMenu';
import { Select } from '../Select';

import { Dialog } from './Dialog';
import { Drawer, type DrawerSide } from './Drawer';

function Stateful({ initial = true }: { initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <Drawer open={open} onOpenChange={setOpen} title="Filters">
      <p>body</p>
    </Drawer>
  );
}

// The overlay has no role or name. Radix portals it straight into `body`
// beside the content, so it is the open element there that is not the dialog.
function getOverlay(): HTMLElement {
  const overlay = document.querySelector<HTMLElement>(
    'body > [data-state="open"]:not([role="dialog"])',
  );
  if (!overlay) throw new Error('Drawer overlay not found');
  return overlay;
}

describe('Drawer', () => {
  it('renders title and body when open', () => {
    render(
      <Drawer open title="Filters">
        <p>body</p>
      </Drawer>,
    );
    expect(screen.getByText('Filters')).toBeInTheDocument();
    expect(screen.getByText('body')).toBeInTheDocument();
  });

  it('omits the header when no title is given', () => {
    render(
      <Drawer open>
        <p>just body</p>
      </Drawer>,
    );
    expect(screen.getByText('just body')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('renders the left-side variant', () => {
    render(
      <Drawer open side="left" title="Nav">
        <p>x</p>
      </Drawer>,
    );
    expect(screen.getByText('Nav')).toBeInTheDocument();
  });

  it('hides when closed', () => {
    render(
      <Drawer open={false} title="Filters">
        <p>body</p>
      </Drawer>,
    );
    expect(screen.queryByText('body')).not.toBeInTheDocument();
  });

  it('closes via the header close button', async () => {
    render(<Stateful />);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('body')).not.toBeInTheDocument();
  });

  it('names the header close button from closeLabel', () => {
    render(<Drawer open title="Filters" closeLabel="Shut" />);
    expect(screen.getByRole('button', { name: 'Shut' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('closes via ESC', async () => {
    render(<Stateful />);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByText('body')).not.toBeInTheDocument();
  });

  it('has no a11y violations when open', async () => {
    render(
      <Drawer open title="Filters">
        <p>body</p>
      </Drawer>,
    );
    // Radix portals `Content` outside the RTL render root, so scanning
    // `container` would walk an empty wrapper and pass trivially. Scan the
    // whole document body to actually exercise the portaled dialog tree.
    expect(await axe(document.body)).toHaveNoViolations();
  });

  // `start` and `end` are placed with logical classes, which a browser reads
  // against the direction of the page; `left` and `right` with physical ones,
  // which it does not.
  describe('side', () => {
    const slideIn = (side: string) =>
      `data-[state=open]:animate-[ship-slide-in-${side}_220ms_var(--easing-out)]`;

    function renderSide(side?: DrawerSide) {
      render(
        <Drawer open side={side} title="Filters">
          <p>body</p>
        </Drawer>,
      );
      return screen.getByRole('dialog');
    }

    it('is pinned to the end side with no `side`, and not to the right', () => {
      const drawer = renderSide();
      expect(drawer).toHaveClass('end-0', 'border-s', slideIn('end'));
      expect(drawer).not.toHaveClass('right-0');
      expect(drawer).not.toHaveClass('border-l');
    });

    it('side="end" is pinned to the end side', () => {
      const drawer = renderSide('end');
      expect(drawer).toHaveClass('end-0', 'border-s', slideIn('end'));
      expect(drawer).not.toHaveClass('right-0');
      expect(drawer).not.toHaveClass('border-l');
    });

    it('side="start" is pinned to the start side, with its border towards the end', () => {
      const drawer = renderSide('start');
      expect(drawer).toHaveClass('start-0', 'border-e', slideIn('start'));
      expect(drawer).not.toHaveClass('left-0');
      expect(drawer).not.toHaveClass('border-r');
    });

    it('side="left" stays on the left', () => {
      const drawer = renderSide('left');
      expect(drawer).toHaveClass('left-0', 'border-r', slideIn('left'));
      expect(drawer).not.toHaveClass('start-0');
      expect(drawer).not.toHaveClass('border-e');
    });

    it('side="right" stays on the right', () => {
      const drawer = renderSide('right');
      expect(drawer).toHaveClass('right-0', 'border-l', slideIn('right'));
      expect(drawer).not.toHaveClass('end-0');
      expect(drawer).not.toHaveClass('border-s');
    });
  });

  describe('side="bottom" (bottom sheet)', () => {
    it('renders the drag handle by default', () => {
      // The drag handle is a visual affordance with `aria-hidden`, so it
      // doesn't show up in the accessibility tree. Reach for it via the
      // structural element instead — the only span.h-1.w-9 pill in the sheet.
      // `document` query, not `container`, because Radix portals Content
      // outside the testing-library render root.
      render(
        <Drawer open side="bottom" title="Filters">
          <p>body</p>
        </Drawer>,
      );
      expect(document.querySelector('span.h-1.w-9')).toBeInTheDocument();
    });

    it('suppresses the drag handle when `handle={false}`', () => {
      render(
        <Drawer open side="bottom" title="Filters" handle={false}>
          <p>body</p>
        </Drawer>,
      );
      expect(document.querySelector('span.h-1.w-9')).not.toBeInTheDocument();
    });

    it('renders the title via `SheetHeader` (no close button — the handle + ESC + backdrop handle dismissal)', () => {
      // The desktop drawer header has a built-in × close button; the bottom
      // sheet intentionally omits it to match iOS conventions where users
      // dismiss via drag, tap-outside, or system gestures.
      render(
        <Drawer open side="bottom" title="Filters">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByText('Filters')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('reflects the `height` prop in the inline style', () => {
      render(
        <Drawer open side="bottom" title="Filters" height="60vh">
          <p>body</p>
        </Drawer>,
      );
      // Radix portals the Content outside the RTL render root — query the
      // whole document via `screen` so we land on the portaled element.
      const sheet = screen.getByRole('dialog');
      expect(sheet.style.height).toBe('60vh');
    });

    it('has no a11y violations when open as a bottom sheet', async () => {
      render(
        <Drawer open side="bottom" title="Filters">
          <p>body</p>
        </Drawer>,
      );
      // Same reason as the desktop variant above — scan the document body,
      // not the RTL `container` wrapper, because Radix portals `Content`.
      expect(await axe(document.body)).toHaveNoViolations();
    });

    it('takes a description and a footer, and ignores actions and size', () => {
      render(
        <Drawer
          open
          side="bottom"
          title="Filters"
          description="Narrow the list"
          footer={<button>Apply</button>}
          actions={<button>Pin</button>}
          size="xl"
        >
          <p>body</p>
        </Drawer>,
      );
      const sheet = screen.getByRole('dialog');
      expect(sheet).toHaveAccessibleDescription('Narrow the list');
      expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Pin' })).not.toBeInTheDocument();
      expect(sheet.style.width).toBe('');
    });
  });

  describe('description', () => {
    it("is the dialog's accessible description", () => {
      render(
        <Drawer open title="Edit service" description="Changes apply on the next deploy">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
        'Changes apply on the next deploy',
      );
    });
  });

  it('positions its scrolling body, so what is absolutely positioned scrolls with it', () => {
    render(
      <Drawer open title="Filters">
        body
      </Drawer>,
    );
    expect(screen.getByText('body')).toHaveClass('relative', 'overflow-auto');
  });

  describe('footer', () => {
    it('wraps', () => {
      render(<Drawer open title="Filters" footer={<button>Apply</button>} />);
      expect(screen.getByRole('button', { name: 'Apply' }).parentElement).toHaveClass('flex-wrap');
    });

    it('renders below the scrolling body, outside it', () => {
      render(
        <Drawer open title="Edit service" footer={<button>Save</button>}>
          <p>body</p>
        </Drawer>,
      );
      const save = screen.getByRole('button', { name: 'Save' });
      const scrollingBody = screen.getByText('body').parentElement;
      expect(scrollingBody).not.toContainElement(save);
      expect(screen.getByRole('dialog')).toContainElement(save);
    });
  });

  describe('form', () => {
    it('wraps the body and the footer in one form, and leaves the header out of it', () => {
      render(
        <Drawer
          open
          title="Edit service"
          form={{ 'aria-label': 'Edit' }}
          footer={<button>Save</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      expect(document.querySelectorAll('form')).toHaveLength(1);
      const form = screen.getByRole('form', { name: 'Edit' });
      expect(form).toContainElement(screen.getByText('body'));
      expect(form).toContainElement(screen.getByRole('button', { name: 'Save' }));
      expect(form).not.toContainElement(screen.getByText('Edit service'));
    });

    it('renders no form without `form`', () => {
      render(
        <Drawer open title="Edit service" footer={<button>Save</button>}>
          <p>body</p>
        </Drawer>,
      );
      expect(document.querySelector('form')).toBeNull();
    });

    describe('inside a form', () => {
      // React passes events up through portals, so without stopping it the
      // drawer's submit would also reach the form it is rendered inside.
      function renderInsideForm() {
        let innerDefaultPrevented: boolean | undefined;
        const inner = vi.fn((event: FormEvent<HTMLFormElement>) => {
          innerDefaultPrevented = event.defaultPrevented;
          // jsdom does not implement a native submit and logs an error for one.
          event.preventDefault();
        });
        const outer = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
        render(
          <form onSubmit={outer}>
            <Drawer
              open
              title="Edit service"
              form={{ onSubmit: inner }}
              footer={<button type="submit">Go</button>}
            >
              <p>body</p>
            </Drawer>
          </form>,
        );
        return { inner, outer, innerDefaultPrevented: () => innerDefaultPrevented };
      }

      it("calls the drawer form's onSubmit, and never the outer form's", async () => {
        const { inner, outer } = renderInsideForm();
        await userEvent.click(screen.getByRole('button', { name: 'Go' }));
        expect(inner).toHaveBeenCalledTimes(1);
        expect(outer).not.toHaveBeenCalled();
      });

      it('leaves the native submit to the caller', async () => {
        const { inner, innerDefaultPrevented } = renderInsideForm();
        await userEvent.click(screen.getByRole('button', { name: 'Go' }));
        expect(inner).toHaveBeenCalledTimes(1);
        expect(innerDefaultPrevented()).toBe(false);
      });
    });

    describe('with a Dialog inside that has a form of its own', () => {
      // React passes events up through portals, so the submit of a form in a
      // Dialog rendered in the drawer's body arrives at the drawer's form too.
      function renderWithDialogForm() {
        // jsdom does not implement a native submit and logs an error for one.
        const preventNative = (event: FormEvent<HTMLFormElement>) => event.preventDefault();
        const outer = vi.fn(preventNative);
        const ofDrawer = vi.fn(preventNative);
        const ofDialog = vi.fn(preventNative);
        render(
          <form onSubmit={outer}>
            <Drawer
              open
              title="Edit order"
              form={{ onSubmit: ofDrawer }}
              footer={<button type="submit">Save</button>}
            >
              <Dialog open title="New customer">
                <form onSubmit={ofDialog}>
                  <button type="submit">Create</button>
                </form>
              </Dialog>
            </Drawer>
          </form>,
        );
        return { outer, ofDrawer, ofDialog };
      }

      it("calls the dialog form's onSubmit, and not the drawer form's", async () => {
        const { ofDrawer, ofDialog } = renderWithDialogForm();
        await userEvent.click(screen.getByRole('button', { name: 'Create' }));
        expect(ofDialog).toHaveBeenCalledTimes(1);
        expect(ofDrawer).not.toHaveBeenCalled();
      });

      it("keeps the dialog form's submit, too, from the form the drawer is rendered inside", async () => {
        const { outer, ofDialog } = renderWithDialogForm();
        await userEvent.click(screen.getByRole('button', { name: 'Create' }));
        expect(ofDialog).toHaveBeenCalledTimes(1);
        expect(outer).not.toHaveBeenCalled();
      });
    });
  });

  describe('actions', () => {
    it('renders in the header, between the title and the close button', () => {
      render(
        <Drawer open title="Edit service" actions={<button>Pin</button>}>
          <p>body</p>
        </Drawer>,
      );
      const pin = screen.getByRole('button', { name: 'Pin' });
      const close = screen.getByRole('button', { name: 'Close' });
      const title = screen.getByText('Edit service');
      expect(title.compareDocumentPosition(pin) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(pin.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('are pushed to the end of the header by a margin on their start side', () => {
      render(
        <Drawer open title="Edit service" actions={<button>Pin</button>}>
          <p>body</p>
        </Drawer>,
      );
      const actions = screen.getByRole('button', { name: 'Pin' }).parentElement;
      expect(actions).toHaveClass('ms-auto');
      expect(actions).not.toHaveClass('ml-auto');
    });
  });

  describe('size', () => {
    it.each([
      ['sm', '320px'],
      ['md', '420px'],
      ['lg', '560px'],
      ['xl', '720px'],
    ] as const)('size="%s" gives a width of %s', (size, width) => {
      render(
        <Drawer open title="Edit service" size={size}>
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog').style.width).toBe(width);
    });

    it('is 420px wide with neither size nor width', () => {
      render(
        <Drawer open title="Edit service">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog').style.width).toBe('420px');
    });

    it('takes `width` over `size`', () => {
      render(
        <Drawer open title="Edit service" width={300} size="xl">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog').style.width).toBe('300px');
    });

    it('is never wider than the screen', () => {
      render(
        <Drawer open side="left" title="Nav" size="xl">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog')).toHaveClass('max-w-[100vw]');
    });
  });

  describe('dismissible={false}', () => {
    // Restore the `console.warn` spies here, so a failing assertion cannot
    // leave one in place for the tests that follow.
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('renders no close button', () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer
          open
          onOpenChange={onOpenChange}
          title="Edit service"
          dismissible={false}
          footer={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByText('Edit service')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    });

    it('does not close on Escape', async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer
          open
          onOpenChange={onOpenChange}
          title="Edit service"
          dismissible={false}
          footer={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('does not close on a click on the overlay', async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer
          open
          onOpenChange={onOpenChange}
          title="Edit service"
          dismissible={false}
          footer={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      await userEvent.click(getOverlay());
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('control: an ordinary drawer does close on Escape', async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit service">
          <p>body</p>
        </Drawer>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('control: an ordinary drawer does close on a click on the overlay', async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit service">
          <p>body</p>
        </Drawer>,
      );
      await userEvent.click(getOverlay());
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it('warns once in development when it has no footer and no actions', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Drawer open onOpenChange={() => {}} title="Edit service" dismissible={false}>
          <p>body</p>
        </Drawer>,
      );
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toMatch(/no way to close/);
    });

    it('does not warn when it has a footer', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Drawer
          open
          onOpenChange={() => {}}
          title="Edit service"
          dismissible={false}
          footer={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      expect(warn).not.toHaveBeenCalled();
    });

    it('does not warn when it is a right drawer with a title and actions', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Drawer
          open
          onOpenChange={() => {}}
          side="right"
          title="Edit service"
          dismissible={false}
          actions={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      expect(warn).not.toHaveBeenCalled();
    });

    it('warns when it is a bottom drawer with actions and no footer', () => {
      // A bottom drawer ignores `actions`, so they give the user no way out.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Drawer
          open
          onOpenChange={() => {}}
          side="bottom"
          title="Edit service"
          dismissible={false}
          actions={<button>Done</button>}
        >
          <p>body</p>
        </Drawer>,
      );
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toMatch(/no way to close/);
    });

    it('warns only once when a rerender gives it a footer and the next takes the footer away again', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const drawer = (footer?: ReactNode) => (
        <Drawer
          open
          onOpenChange={() => {}}
          title="Edit service"
          dismissible={false}
          footer={footer}
        >
          <p>body</p>
        </Drawer>
      );
      // No way out (warns), then a way out, then none again: the second time
      // without one is a new reason to warn, and only the once-only guard
      // keeps the warning from repeating.
      const { rerender } = render(drawer());
      rerender(drawer(<button>Done</button>));
      rerender(drawer());
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });

  describe('theme', () => {
    it('writes theme="dark" as data-theme on the dialog', () => {
      render(
        <Drawer defaultOpen theme="dark" side="left" title="Navigation">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog')).toHaveAttribute('data-theme', 'dark');
    });

    it('writes no data-theme without theme', () => {
      render(
        <Drawer defaultOpen side="left" title="Navigation">
          <p>body</p>
        </Drawer>,
      );
      expect(screen.getByRole('dialog')).not.toHaveAttribute('data-theme');
    });

    it('has no a11y violations when open with a theme', async () => {
      render(
        <Drawer defaultOpen theme="dark" side="left" title="Navigation">
          <p>body</p>
        </Drawer>,
      );
      // Radix portals `Content`, so scan the document body (see above).
      expect(await axe(document.body)).toHaveNoViolations();
    });
  });

  describe('onCloseAutoFocus', () => {
    // The drawer is opened by a button of the caller's own, through state, so
    // Radix has no trigger of its own to return focus to. The caller's handler
    // sends focus to another button, so it cannot be mistaken for the default.
    function OpenedByButton({ redirectFocus }: { redirectFocus: boolean }) {
      const [open, setOpen] = useState(false);
      const otherRef = useRef<HTMLButtonElement>(null);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open filters</button>
          <button ref={otherRef}>Elsewhere</button>
          <Drawer
            open={open}
            onOpenChange={setOpen}
            title="Filters"
            onCloseAutoFocus={
              redirectFocus
                ? (event) => {
                    event.preventDefault();
                    otherRef.current?.focus();
                  }
                : undefined
            }
          >
            <p>body</p>
          </Drawer>
        </>
      );
    }

    // Radix moves focus on close in a timeout after the content unmounts.
    async function openAndEscape() {
      const button = screen.getByRole('button', { name: 'Open filters' });
      await userEvent.click(button);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await new Promise((resolve) => setTimeout(resolve, 0));
      return button;
    }

    it('lets the caller send focus to another element', async () => {
      render(<OpenedByButton redirectFocus />);
      await openAndEscape();
      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });

    it('control: without it, focus returns to the opener after Escape', async () => {
      render(<OpenedByButton redirectFocus={false} />);
      const button = await openAndEscape();
      expect(button).toHaveFocus();
    });
  });

  // The Select and the context menu open a layer of their own on top of the
  // drawer's. These fail (the focus traps pull focus back and forth until the
  // stack overflows) when either one carries its own copy of Radix's focus
  // and layer internals instead of the copy the drawer uses.
  describe('with a Select inside', () => {
    function renderWithSelect() {
      const onOpenChange = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit">
          <Select aria-label="Env" options={['A', 'B']} />
        </Drawer>,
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

    it('closes the list on Escape and leaves the drawer open, and a second Escape closes the drawer', async () => {
      const { onOpenChange, trigger } = renderWithSelect();
      await userEvent.click(trigger);
      await userEvent.click(await screen.findByRole('option', { name: 'B' }));

      await userEvent.click(trigger);
      expect(await screen.findByRole('listbox')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  describe('with a context menu inside', () => {
    function renderWithContextMenu() {
      const onOpenChange = vi.fn();
      const onSelect = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit">
          <ContextMenu>
            <ContextMenuTrigger>
              <div>target</div>
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem onSelect={onSelect}>Rename</ContextMenuItem>
            </ContextMenuContent>
          </ContextMenu>
        </Drawer>,
      );
      return { onOpenChange, onSelect, target: screen.getByText('target') };
    }

    it('shows its item on a right-click on its target', async () => {
      const { target } = renderWithContextMenu();
      await userEvent.pointer({ keys: '[MouseRight]', target });
      expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    });

    it('closes the menu on a choice and leaves the drawer open', async () => {
      const { onOpenChange, onSelect, target } = renderWithContextMenu();
      await userEvent.pointer({ keys: '[MouseRight]', target });
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
      expect(onSelect).toHaveBeenCalledOnce();
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('closes the menu on Escape and leaves the drawer open, and a second Escape closes the drawer', async () => {
      const { onOpenChange, target } = renderWithContextMenu();
      await userEvent.pointer({ keys: '[MouseRight]', target });
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));

      await userEvent.pointer({ keys: '[MouseRight]', target });
      expect(await screen.findByRole('menu')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();

      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it('lets the caller choose where focus goes with onOpenAutoFocus', () => {
    const onOpenAutoFocus = vi.fn((event: Event) => {
      event.preventDefault();
      screen.getByRole('button', { name: 'Second' }).focus();
    });
    render(
      <Drawer open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        <button type="button">Second</button>
      </Drawer>,
    );
    expect(onOpenAutoFocus).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Second' })).toHaveFocus();
  });

  it('does not call onOpenAutoFocus when a field has autoFocus', () => {
    const onOpenAutoFocus = vi.fn();
    render(
      <Drawer open title="Confirm" onOpenAutoFocus={onOpenAutoFocus}>
        <button type="button">First</button>
        {/* eslint-disable-next-line jsx-a11y/no-autofocus -- autoFocus is what this tests */}
        <input aria-label="Name" autoFocus />
      </Drawer>,
    );
    expect(onOpenAutoFocus).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('has no a11y violations when open with a description and a footer', async () => {
    render(
      <Drawer
        open
        title="Edit service"
        description="Changes apply on the next deploy"
        footer={<button>Save</button>}
      >
        <p>body</p>
      </Drawer>,
    );
    // Radix portals `Content`, so scan the document body (see above).
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
