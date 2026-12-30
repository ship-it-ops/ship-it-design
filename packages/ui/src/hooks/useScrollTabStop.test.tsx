import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { AlertDialog, AlertDialogCancel } from '../components/Dialog/AlertDialog';
import { Dialog } from '../components/Dialog/Dialog';
import { Drawer } from '../components/Dialog/Drawer';
import { Radio, RadioGroup } from '../components/Radio';
import { SegmentedControl } from '../components/SegmentedControl';
import { Slider } from '../components/Slider';
import { WizardDialog } from '../patterns/WizardDialog';

// jsdom has no layout. Every element reports these, and only the scroller is asked.
const CLIENT_HEIGHT = 300;
let scrollHeight = 1000;

/** The callbacks of the live resize observers. `resize()` stands for a change of size. */
const resizeCallbacks = new Set<() => void>();
const resize = () => act(() => resizeCallbacks.forEach((callback) => callback()));

class ResizeObserverStub {
  constructor(private callback: () => void) {}
  observe() {
    resizeCallbacks.add(this.callback);
  }
  unobserve() {}
  disconnect() {
    resizeCallbacks.delete(this.callback);
  }
}

beforeEach(() => {
  scrollHeight = 1000;
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(() => scrollHeight);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(CLIENT_HEIGHT);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resizeCallbacks.clear();
});

interface OverlayProps {
  open?: boolean;
  children?: ReactNode;
}

/** Each overlay with one button, and what has focus when it opens on text that overflows. */
const overlays = [
  {
    name: 'Dialog',
    opensOnText: true,
    button: 'Done',
    Overlay: ({ open = true, children }: OverlayProps) => (
      <Dialog open={open} title="Terms" footer={<button>Done</button>}>
        {children}
      </Dialog>
    ),
  },
  {
    name: 'AlertDialog',
    opensOnText: false,
    button: 'Cancel',
    Overlay: ({ open = true, children }: OverlayProps) => (
      <AlertDialog open={open} title="Terms" footer={<AlertDialogCancel>Cancel</AlertDialogCancel>}>
        {children}
      </AlertDialog>
    ),
  },
  {
    name: 'WizardDialog',
    opensOnText: true,
    button: 'Done',
    Overlay: ({ open = true, children }: OverlayProps) => (
      <WizardDialog
        open={open}
        title="Terms"
        steps={[{ id: 'a', label: 'A', content: children }]}
      />
    ),
  },
  {
    name: 'Drawer',
    opensOnText: false,
    button: 'Close',
    Overlay: ({ open = true, children }: OverlayProps) => (
      <Drawer open={open} title="Terms">
        {children}
      </Drawer>
    ),
  },
];

const text = () => screen.getByRole('group', { name: 'Terms' });
const queryText = () => screen.queryByRole('group', { name: 'Terms' });

describe.each(overlays)('the scrolling part of a $name', ({ opensOnText, button, Overlay }) => {
  it('is a named Tab stop when it overflows and holds only text', async () => {
    render(
      <Overlay>
        <p>Long text</p>
      </Overlay>,
    );
    expect(text()).toHaveAttribute('tabindex', '0');
    expect(text()).toContainElement(screen.getByText('Long text'));
    expect(text()).not.toContainElement(screen.getByRole('button', { name: button }));
    expect(opensOnText ? text() : screen.getByRole('button', { name: button })).toHaveFocus();

    screen.getByRole('button', { name: button }).focus();
    await userEvent.tab();
    expect(text()).toHaveFocus();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it.each([
    ['its text fits', 300, <p key="text">Text</p>],
    ['it holds a control', 1000, <input key="field" aria-label="Name" />],
  ])('has nothing added when %s', (_case, height, content) => {
    scrollHeight = height;
    render(
      <Overlay>
        <div data-testid="content">{content}</div>
      </Overlay>,
    );
    const scroller = screen.getByTestId('content').closest('.overflow-y-auto, [data-drawer-body]')!;
    for (const attribute of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) {
      expect(scroller).not.toHaveAttribute(attribute);
    }
    expect(scroller.className).not.toContain('focus-visible');
    expect(scroller).not.toHaveFocus();
  });

  it('follows a change of size', () => {
    scrollHeight = 300;
    render(
      <Overlay>
        <p>Text</p>
      </Overlay>,
    );
    expect(queryText()).toBeNull();
    scrollHeight = 1000;
    resize();
    expect(text()).toHaveAttribute('tabindex', '0');
  });

  it('stops watching when it closes, and looks again when it reopens', () => {
    const { rerender } = render(
      <Overlay>
        <p>Text</p>
      </Overlay>,
    );
    expect(resizeCallbacks.size).toBe(1);
    rerender(<Overlay open={false} />);
    expect(resizeCallbacks.size).toBe(0);
    scrollHeight = 300;
    rerender(
      <Overlay>
        <p>Text</p>
      </Overlay>,
    );
    expect(screen.getByText('Text')).toBeInTheDocument();
    expect(queryText()).toBeNull();
  });
});

// Radix makes these controls reachable just after it has mounted them: until then an item of a group
// has `tabindex="-1"` and a slider's thumb is not displayed.
describe.each(overlays.filter(({ opensOnText }) => opensOnText))(
  'a $name that holds long text and a Radix control',
  ({ Overlay }) => {
    beforeEach(() => {
      // jsdom has no `checkVisibility`.
      Object.defineProperty(HTMLElement.prototype, 'checkVisibility', {
        configurable: true,
        value(this: HTMLElement) {
          return this.closest('[style*="display: none"]') === null;
        },
      });
    });
    afterEach(() => {
      Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    });

    it.each([
      [
        'radio',
        'Two',
        <RadioGroup key="a" aria-label="Plan" defaultValue="2">
          <Radio value="1" label="One" />
          <Radio value="2" label="Two" />
        </RadioGroup>,
      ],
      [
        'radio',
        'Week',
        <SegmentedControl
          key="a"
          aria-label="Range"
          defaultValue="week"
          options={[
            { value: 'day', label: 'Day' },
            { value: 'week', label: 'Week' },
          ]}
        />,
      ],
      ['slider', 'Volume', <Slider key="a" aria-label="Volume" defaultValue={5} />],
    ])('opens on the %s "%s", and the text is no Tab stop', async (role, name, control) => {
      render(
        <Overlay>
          {control}
          <p>Long text</p>
        </Overlay>,
      );
      await waitFor(() => expect(screen.getByRole(role, { name })).toHaveFocus());
      expect(queryText()).toBeNull();
    });
  },
);

describe('useScrollTabStop', () => {
  const LongDialog = ({ children }: { children?: ReactNode }) => (
    <Dialog open title="Terms" footer={<button>Done</button>}>
      <p>Long text</p>
      {children}
    </Dialog>
  );

  it.each([
    [
      'a link',
      <a key="a" href="/docs">
        x
      </a>,
    ],
    ['an editable element', <div key="a" contentEditable suppressContentEditableWarning />],
    [
      'a summary',
      <details key="a">
        <summary>x</summary>
      </details>,
    ],
    ['a frame', <iframe key="a" title="x" />],
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what the row is about
    ['an element with a tabindex', <div key="a" tabIndex={0} />],
  ])('leaves Tab to %s', (_case, control) => {
    render(<LongDialog>{control}</LongDialog>);
    expect(queryText()).toBeNull();
  });

  it.each([
    ['a disabled button', <button key="a" disabled />],
    [
      'a field in a disabled fieldset',
      <fieldset key="a" disabled>
        <input />
      </fieldset>,
    ],
    ['a button Tab skips', <button key="a" tabIndex={-1} />],
    [
      'an inert button',
      <div key="a" inert>
        <button />
      </div>,
    ],
    ['a hidden input', <input key="a" type="hidden" />],
    // eslint-disable-next-line jsx-a11y/anchor-is-valid -- a link without href takes no focus
    ['a link without href', <a key="a">x</a>],
    ['an element that is not editable', <div key="a" contentEditable={false} />],
  ])('does not count %s as a control', (_case, control) => {
    render(<LongDialog>{control}</LongDialog>);
    expect(text()).toHaveAttribute('tabindex', '0');
  });

  it('does not count a control that is not visible', () => {
    // jsdom has no `checkVisibility`.
    Object.defineProperty(HTMLButtonElement.prototype, 'checkVisibility', {
      configurable: true,
      value: () => false,
    });
    try {
      render(
        <LongDialog>
          <button>Hidden</button>
        </LongDialog>,
      );
      expect(text()).toHaveAttribute('tabindex', '0');
    } finally {
      Reflect.deleteProperty(HTMLButtonElement.prototype, 'checkVisibility');
    }
  });

  it.each([
    ['does not count a radio group in a hidden part', true],
    ['counts a radio group that is shown', false],
  ])('%s', (_case, hidden) => {
    render(
      <LongDialog>
        <div hidden={hidden}>
          <RadioGroup aria-label="Size">
            <Radio value="s" label="Small" />
          </RadioGroup>
        </div>
      </LongDialog>,
    );
    const radio = screen.getByRole('radio', { name: 'Small', hidden: true });
    const scroller = radio.closest('.overflow-y-auto')!;
    if (hidden) expect(scroller).toHaveAttribute('tabindex', '0');
    else expect(scroller).not.toHaveAttribute('tabindex');
  });

  it('follows a control that is added, disabled and enabled', async () => {
    const { rerender } = render(<LongDialog />);
    screen.getByRole('button', { name: 'Done' }).focus();
    rerender(
      <LongDialog>
        <button>Accept</button>
      </LongDialog>,
    );
    await waitFor(() => expect(queryText()).toBeNull());
    rerender(
      <LongDialog>
        <button disabled>Accept</button>
      </LongDialog>,
    );
    await waitFor(() => expect(text()).toHaveAttribute('tabindex', '0'));
    rerender(
      <LongDialog>
        <button>Accept</button>
      </LongDialog>,
    );
    await waitFor(() => expect(queryText()).toBeNull());
  });

  it('follows text that arrives while it is open', async () => {
    scrollHeight = 300;
    const { rerender } = render(<LongDialog />);
    scrollHeight = 1000;
    rerender(
      <LongDialog>
        <p>More text</p>
      </LongDialog>,
    );
    await waitFor(() => expect(text()).toHaveAttribute('tabindex', '0'));
  });

  it('keeps focus when the text comes to fit, and stops being a Tab stop once focus leaves', async () => {
    render(<LongDialog />);
    const scroller = text();
    expect(scroller).toHaveFocus();
    scrollHeight = 300;
    resize();
    expect(scroller).toHaveFocus();
    expect(scroller).toHaveAttribute('tabindex', '0');
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus();
    expect(scroller).not.toHaveAttribute('tabindex');
    expect(scroller).not.toHaveAttribute('role');
  });

  it('stays a Tab stop when the window loses focus', () => {
    render(<LongDialog />);
    scrollHeight = 300;
    resize();
    // The element that has focus gets a blur event, and is still the active element.
    act(() => {
      text().dispatchEvent(new FocusEvent('blur'));
    });
    expect(text()).toHaveAttribute('tabindex', '0');
  });

  it('has a name in a dialog without a title', async () => {
    render(
      <Dialog open footer={<button>Done</button>}>
        Long text
      </Dialog>,
    );
    expect(screen.getByRole('group', { name: 'Content' })).toHaveAttribute('tabindex', '0');
  });

  it('works where there is no ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    render(<LongDialog />);
    expect(text()).toHaveAttribute('tabindex', '0');
  });

  it('follows the step of a wizard', async () => {
    render(
      <WizardDialog
        open
        title="Terms"
        steps={[
          { id: 'read', label: 'Read', content: <p>Long text</p> },
          { id: 'sign', label: 'Sign', content: <input aria-label="Name" /> },
        ]}
      />,
    );
    expect(text()).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(queryText()).toBeNull());
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    await waitFor(() => expect(text()).toHaveAttribute('tabindex', '0'));
  });
});
