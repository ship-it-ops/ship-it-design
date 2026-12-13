import userEvent from '@testing-library/user-event';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { forwardClickToControl } from './forward-click';

type Options = Parameters<typeof forwardClickToControl>[1];

/**
 * The event React's `onClick` on `container` would receive for a click on
 * `target`: the container as `currentTarget`, with `init`'s modifier keys and
 * button.
 */
function reactClick(
  container: HTMLElement,
  target: EventTarget | null,
  init: MouseEventInit = {},
): ReactMouseEvent<HTMLElement> {
  return {
    currentTarget: container,
    target,
    metaKey: init.metaKey ?? false,
    ctrlKey: init.ctrlKey ?? false,
    shiftKey: init.shiftKey ?? false,
    altKey: init.altKey ?? false,
    button: init.button ?? 0,
  } as unknown as ReactMouseEvent<HTMLElement>;
}

/** Has every click that reaches `container` passed to the helper, as an `onClick` would. */
function listen(container: HTMLElement, options: Options) {
  container.addEventListener('click', (event) => {
    forwardClickToControl(reactClick(container, event.target, event), options);
  });
}

/**
 * Builds a container in the document holding some text, its control and
 * `markup`, has it pass clicks to its control, and returns its parts and a spy
 * that records each click the control receives.
 */
function setup(markup = '', options: Partial<Options> = {}) {
  const container = document.createElement('div');
  container.innerHTML = `<span data-text>Payments</span><button type="button" data-control>Open</button>${markup}`;
  document.body.appendChild(container);
  const text = container.querySelector<HTMLElement>('[data-text]')!;
  const control = container.querySelector<HTMLElement>('[data-control]')!;
  const controlClicks = vi.fn();
  control.addEventListener('click', controlClicks);
  listen(container, { control: '[data-control]', ...options });
  return { container, text, control, controlClicks };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('forwardClickToControl', () => {
  it("clicks the control once for a plain primary click on the container's text", async () => {
    const user = userEvent.setup();
    const { text, controlClicks } = setup();
    await user.click(text);
    expect(controlClicks).toHaveBeenCalledTimes(1);
  });

  it('does not click the control again for a click on the control itself', async () => {
    const user = userEvent.setup();
    const { control, controlClicks } = setup();
    await user.click(control);
    expect(controlClicks).toHaveBeenCalledTimes(1);
  });

  it('does not click the control for a click on another button inside', async () => {
    const user = userEvent.setup();
    const onRestart = vi.fn();
    const { container, controlClicks } = setup('<button type="button" data-other>Restart</button>');
    const other = container.querySelector<HTMLElement>('[data-other]')!;
    other.addEventListener('click', onRestart);
    await user.click(other);
    expect(onRestart).toHaveBeenCalledTimes(1);
    expect(controlClicks).not.toHaveBeenCalled();
  });

  it('does not click the control for a click inside an element matching skip', async () => {
    const user = userEvent.setup();
    const { container, text, controlClicks } = setup(
      '<div data-skip><span data-skipped>Beside the checkbox</span></div>',
      { skip: '[data-skip]' },
    );
    await user.click(container.querySelector<HTMLElement>('[data-skipped]')!);
    expect(controlClicks).not.toHaveBeenCalled();
    // The same container still follows a click outside the skipped element.
    await user.click(text);
    expect(controlClicks).toHaveBeenCalledTimes(1);
  });

  describe('with within', () => {
    /**
     * Builds an outer `[data-record]` holding its text, its control and a
     * nested `[data-record]` with its own text and control; each passes its
     * clicks to its own control.
     */
    function setupNested() {
      const outer = document.createElement('div');
      outer.setAttribute('data-record', '');
      outer.innerHTML = `
        <span data-outer-text>Outer record</span>
        <button type="button" data-control>Open outer</button>
        <div data-record data-inner>
          <span data-inner-text>Inner record</span>
          <button type="button" data-control>Open inner</button>
        </div>`;
      document.body.appendChild(outer);
      const inner = outer.querySelector<HTMLElement>('[data-inner]')!;
      const outerClicks = vi.fn();
      const innerClicks = vi.fn();
      outer.querySelector('[data-control]')!.addEventListener('click', outerClicks);
      inner.querySelector('[data-control]')!.addEventListener('click', innerClicks);
      const options = { control: '[data-control]', within: '[data-record]' };
      listen(outer, options);
      listen(inner, options);
      return {
        outerText: outer.querySelector<HTMLElement>('[data-outer-text]')!,
        innerText: inner.querySelector<HTMLElement>('[data-inner-text]')!,
        outerClicks,
        innerClicks,
      };
    }

    it("does not click the outer container's control for a click inside a nested one", async () => {
      const user = userEvent.setup();
      const { innerText, outerClicks, innerClicks } = setupNested();
      await user.click(innerText);
      expect(outerClicks).not.toHaveBeenCalled();
      expect(innerClicks).toHaveBeenCalledTimes(1);
    });

    it("clicks the outer container's control for a click in the outer one", async () => {
      const user = userEvent.setup();
      const { outerText, outerClicks, innerClicks } = setupNested();
      await user.click(outerText);
      expect(outerClicks).toHaveBeenCalledTimes(1);
      expect(innerClicks).not.toHaveBeenCalled();
    });
  });

  it.each(['Meta', 'Control', 'Shift', 'Alt'])(
    'does not click the control for a click with the %s key held',
    async (key) => {
      const user = userEvent.setup();
      const { text, controlClicks } = setup();
      await user.keyboard(`{${key}>}`);
      await user.click(text);
      await user.keyboard(`{/${key}}`);
      expect(controlClicks).not.toHaveBeenCalled();
    },
  );

  it('does not click the control for a click with a button other than the primary one', () => {
    const { text, controlClicks } = setup();
    // `userEvent` sends `auxclick`, not `click`, for a middle-button press, as
    // browsers do, so a `click` with `button: 1` is dispatched by hand.
    text.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 1 }));
    expect(controlClicks).not.toHaveBeenCalled();
    // The same click with the primary button does reach the control.
    text.dispatchEvent(new MouseEvent('click', { bubbles: true, button: 0 }));
    expect(controlClicks).toHaveBeenCalledTimes(1);
  });

  it('does not click the control for a click while text is selected', async () => {
    const user = userEvent.setup();
    const { text, controlClicks } = setup();
    vi.spyOn(window, 'getSelection').mockReturnValue({
      toString: () => 'Payments',
    } as Selection);
    await user.click(text);
    expect(controlClicks).not.toHaveBeenCalled();
  });

  it('does nothing, and does not throw, for a container with no matching control', () => {
    const container = document.createElement('div');
    container.innerHTML = '<span data-text>Payments</span>';
    document.body.appendChild(container);
    const text = container.querySelector('[data-text]')!;
    const textClicks = vi.fn();
    container.addEventListener('click', textClicks);
    expect(() =>
      forwardClickToControl(reactClick(container, text), { control: '[data-control]' }),
    ).not.toThrow();
    expect(textClicks).not.toHaveBeenCalled();
  });
});
