import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Dialog, Drawer } from '../../components/Dialog';
import { Field } from '../../components/Field/Field';
import { Select } from '../../components/Select';

import { Combobox, type ComboboxOption, type ComboboxProps } from './Combobox';

const repos = ['repo:shipit-api', 'repo:shipit-web', 'repo:shipit-ingest', 'repo:shipit-graph'];

// The open list is drawn at the end of `body`, so axe scans the body. The
// `region` rule judges whether a page puts its content in landmarks; that is
// the page's job, not a component's.
const bodyRules = { rules: { region: { enabled: false } } };

/** The class that sets an element's height, such as `h-[var(--field-h-md)]`. */
const heightClassOf = (element: HTMLElement) =>
  Array.from(element.classList).filter((name) => name.startsWith('h-'));

describe('Combobox', () => {
  it('opens the listbox on focus and shows all options', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    await userEvent.click(screen.getByRole('combobox'));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(repos.length);
  });

  it('filters as the user types', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'graph');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option')).toHaveTextContent('repo:shipit-graph');
  });

  it('selects on click and reflects the choice in the input', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.click(screen.getByRole('option', { name: /shipit-web/ }));
    expect(onValueChange).toHaveBeenCalledWith('repo:shipit-web');
    expect(input).toHaveValue('repo:shipit-web');
  });

  it('selects via keyboard ArrowDown + Enter', async () => {
    const onValueChange = vi.fn();
    render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, '{ArrowDown}{ArrowDown}{Enter}');
    expect(onValueChange).toHaveBeenCalledWith('repo:shipit-ingest');
  });

  it('shows the empty state when nothing matches', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.type(input, 'zzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
  });

  // Forced colours drop the active option's background; an outline shows. Focus
  // stays in the input, so the option is marked by its class, not by :focus.
  it('in forced colours, draws an outline inside the active option only', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    const active = screen.getByRole('option', { name: 'repo:shipit-web' });
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
    expect(active).toHaveClass('outline-hidden', '-outline-offset-2');
    expect(screen.getByRole('option', { name: 'repo:shipit-api' })).not.toHaveClass(
      'outline-hidden',
    );
  });

  // The active option's background is too faint to see alone; a ring shows it.
  it('draws a ring in the focus colour inside the active option only', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    const active = screen.getByRole('option', { name: 'repo:shipit-web' });
    expect(input).toHaveAttribute('aria-activedescendant', active.id);
    expect(active).toHaveClass('ring-2', 'ring-inset', 'ring-focus-ring');
    const inactive = screen.getByRole('option', { name: 'repo:shipit-api' });
    expect(inactive).not.toHaveClass('ring-2');
    expect(inactive).not.toHaveClass('ring-inset');
    expect(inactive).not.toHaveClass('ring-focus-ring');
  });

  it('Escape closes the listbox', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  describe('Escape inside a drawer', () => {
    it('closes the list and leaves the drawer open, and a second Escape closes the drawer', async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit">
          <Combobox options={repos} aria-label="Repos" />
        </Drawer>,
      );
      await userEvent.click(screen.getByRole('combobox', { name: 'Repos' }));
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog', { name: 'Edit' })).toBeInTheDocument();

      await userEvent.keyboard('{Escape}');
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it('Escape in one of two Comboboxes closes only its own list', async () => {
    render(
      <>
        <Combobox options={repos} aria-label="Source" />
        <Combobox options={repos} aria-label="Target" />
      </>,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Source' }));
    expect(screen.getByRole('listbox', { name: 'Source' })).toBeInTheDocument();

    // Focusing one Combobox closes the other's list, so no user action sends
    // a key to one while the other's list is open. The key is dispatched at
    // the other input directly to reach that case.
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    act(() => {
      screen.getByRole('combobox', { name: 'Target' }).dispatchEvent(escape);
    });
    expect(escape.defaultPrevented).toBe(false);
    expect(screen.getByRole('listbox', { name: 'Source' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('leaves the list open on an Escape typed while text is being composed', async () => {
    render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox');
    await userEvent.click(input);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // `userEvent` cannot type a key during composition, so this one event is
    // dispatched by hand. An Escape while an input method composes text
    // cancels the composition; it does not ask to close the list.
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
      isComposing: true,
    });
    act(() => {
      input.dispatchEvent(escape);
    });
    expect(escape.defaultPrevented).toBe(false);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  // Dispatched by hand, as above. A browser makes no `keypress` for such a key,
  // so it does not submit a form either; jsdom cannot show that.
  describe.each([
    ['while text is being composed', { isComposing: true }],
    ['that ends a composition in Safari', { keyCode: 229 }],
  ])('a key %s', (_, init) => {
    const press = (key: string) =>
      fireEvent.keyDown(screen.getByRole('combobox'), { key, ...init });

    it('picks nothing on Enter, and keeps the list and the typed text', async () => {
      const onValueChange = vi.fn();
      render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
      const input = screen.getByRole('combobox');
      await userEvent.type(input, 'graph');
      press('Enter');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(input).toHaveValue('graph');

      await userEvent.keyboard('{Enter}');
      expect(onValueChange.mock.calls).toEqual([['repo:shipit-graph']]);
    });

    it('is left to the input method on an arrow key, with the list open and closed', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      const first = screen.getByRole('option', { name: 'repo:shipit-api' });
      expect(press('ArrowDown')).toBe(true);
      expect(input).toHaveAttribute('aria-activedescendant', first.id);

      await userEvent.keyboard('{Escape}');
      expect(press('ArrowDown')).toBe(true);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  // A press on an option as a pointer makes it: `pointerdown` first, which a
  // touch press fires well before the `mousedown` that chooses.
  const pressOption = async (name: string) => {
    const option = screen.getByRole('option', { name });
    fireEvent.pointerDown(option);
    await userEvent.click(option);
  };

  describe('the layer the list is drawn in', () => {
    // The listbox is the only child of its layer element.
    const getLayer = () => screen.getByRole('listbox').parentElement;

    it('is outside the wrapper, above a modal, and takes the pointer', async () => {
      const { container } = render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(container).not.toContainElement(screen.getByRole('listbox'));
      expect(getLayer()).toHaveClass('z-popover');
      expect(getLayer()?.style.pointerEvents).toBe('auto');
    });

    it('is as wide as the box and no taller than 220px or the space there is', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toHaveClass(
        'relative',
        'w-[var(--radix-popper-anchor-width)]',
        'max-h-[min(220px,var(--radix-popper-available-height,220px))]',
      );
    });

    // Chrome makes a scrolling element a Tab stop unless it has a tabindex.
    it('is not a Tab stop', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toHaveAttribute('tabindex', '-1');
    });

    it('takes the theme and density of the region around the box', async () => {
      render(
        <div data-theme="light" data-density="touch">
          <Combobox options={repos} aria-label="Repos" />
        </div>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(getLayer()).toHaveAttribute('data-theme', 'light');
      expect(getLayer()).toHaveAttribute('data-density', 'touch');
    });

    it('has no theme or density of its own outside such a region', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(getLayer()).not.toHaveAttribute('data-theme');
      expect(getLayer()).not.toHaveAttribute('data-density');
    });

    it('takes the direction of the region around the box', async () => {
      render(
        <div dir="rtl">
          <Combobox options={repos} aria-label="Repos" />
        </div>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(getLayer()).toHaveAttribute('dir', 'rtl');
      // Radix aligns the layer by the direction of the element it wraps it in.
      expect(getLayer()?.parentElement).toHaveAttribute('dir', 'rtl');
    });

    // On the list, `auto` would follow the text of the options.
    it('takes the resolved direction of a region whose direction is auto', async () => {
      render(
        <div dir="auto" style={{ direction: 'rtl' }}>
          <Combobox options={repos} aria-label="Repos" />
        </div>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(getLayer()).toHaveAttribute('dir', 'rtl');
    });

    it('has no direction of its own outside such a region', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(getLayer()).not.toHaveAttribute('dir');
    });

    // A copy of the page's own attribute would set the theme's tokens again on
    // the layer, over any the page overrides on `:root`.
    describe('with a theme and density on the page itself', () => {
      const page = document.documentElement;
      beforeEach(() => {
        page.setAttribute('data-theme', 'dark');
        page.setAttribute('data-density', 'comfortable');
      });
      afterEach(() => {
        page.removeAttribute('data-theme');
        page.removeAttribute('data-density');
      });

      it('leaves both to be inherited', async () => {
        render(<Combobox options={repos} aria-label="Repos" />);
        await userEvent.click(screen.getByRole('combobox'));
        expect(getLayer()).not.toHaveAttribute('data-theme');
        expect(getLayer()).not.toHaveAttribute('data-density');
      });

      it('takes only what a nested region sets', async () => {
        render(
          <div data-theme="light">
            <Combobox options={repos} aria-label="Repos" />
          </div>,
        );
        await userEvent.click(screen.getByRole('combobox'));
        expect(getLayer()).toHaveAttribute('data-theme', 'light');
        expect(getLayer()).not.toHaveAttribute('data-density');
      });
    });

    it('stays open on a press on a disabled option, which takes no focus', async () => {
      const onValueChange = vi.fn();
      render(
        <Combobox
          options={['alpha', { value: 'beta', disabled: true }]}
          aria-label="Letter"
          onValueChange={onValueChange}
        />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      const option = screen.getByRole('option', { name: 'beta' });
      fireEvent.pointerDown(option);
      // `fireEvent` returns false when the default was prevented.
      expect(fireEvent.mouseDown(option)).toBe(false);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('closes on an Escape whose target is in the list, and marks the key handled', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })).toBe(false);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('inside an open drawer', () => {
    const openInDrawer = async () => {
      const onOpenChange = vi.fn();
      render(
        <Drawer open onOpenChange={onOpenChange} title="Edit">
          <Combobox options={repos} aria-label="Repos" />
          <button type="button">Save</button>
        </Drawer>,
      );
      const input = screen.getByRole('combobox', { name: 'Repos' });
      await userEvent.click(input);
      const drawer = screen.getByRole('dialog', { name: 'Edit' });
      expect(drawer).not.toContainElement(screen.getByRole('listbox'));
      return { drawer, input, onOpenChange };
    };

    it('chooses the pressed option and leaves the drawer open', async () => {
      const { drawer, input, onOpenChange } = await openInDrawer();
      await pressOption('repo:shipit-web');
      expect(input).toHaveValue('repo:shipit-web');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(drawer).toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('closes only the list on Escape', async () => {
      const { drawer, onOpenChange } = await openInDrawer();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(drawer).toBeInTheDocument();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it('keeps focus in the drawer on Tab', async () => {
      const { drawer, input } = await openInDrawer();
      await userEvent.tab();
      expect(input).not.toHaveFocus();
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  describe('in a shadow root', () => {
    let host: HTMLDivElement | undefined;
    afterEach(() => {
      host?.remove();
      host = undefined;
    });

    it('takes the theme and density of a region inside the root', async () => {
      host = document.createElement('div');
      document.body.appendChild(host);
      const container = document.createElement('div');
      host.attachShadow({ mode: 'open' }).appendChild(container);
      const view = render(
        <div data-theme="light" data-density="touch">
          <Combobox options={repos} aria-label="Repos" />
        </div>,
        { container },
      );
      await userEvent.click(view.getByRole('combobox', { name: 'Repos' }));
      const root = within(host.shadowRoot as unknown as HTMLElement);
      const layer = root.getByRole('listbox').parentElement;
      expect(layer).toHaveAttribute('data-theme', 'light');
      expect(layer).toHaveAttribute('data-density', 'touch');
    });

    it('closes its list on Escape and marks the key handled', async () => {
      host = document.createElement('div');
      document.body.appendChild(host);
      const container = document.createElement('div');
      host.attachShadow({ mode: 'open' }).appendChild(container);
      const view = render(<Combobox options={repos} aria-label="Repos" />, { container });
      const input = view.getByRole('combobox', { name: 'Repos' });
      await userEvent.click(input);
      // In the same root as the input, so `aria-controls` still resolves.
      const listbox = within(host.shadowRoot as unknown as HTMLElement).getByRole('listbox');
      expect(listbox.getRootNode()).toBe(host.shadowRoot);
      expect(container).not.toContainElement(listbox);
      expect(input).toHaveAttribute('aria-controls', listbox.id);

      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
        composed: true,
      });
      act(() => {
        input.dispatchEvent(escape);
      });
      expect(escape.defaultPrevented).toBe(true);
      expect(listbox).not.toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'false');
    });
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Combobox options={repos} aria-label="Repos" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  // Labels differ from values, so a form that also received the typed label
  // would show it here.
  describe('named, in a form', () => {
    const countries = [
      { value: 'us', label: 'United States' },
      { value: 'jp', label: 'Japan' },
    ];

    const renderInForm = () => {
      render(
        <form aria-label="Shipping">
          <Combobox options={countries} aria-label="Country" name="country" />
        </form>,
      );
      return screen.getByRole<HTMLFormElement>('form', { name: 'Shipping' });
    };

    it('submits only the chosen option value under its name', async () => {
      const form = renderInForm();
      await userEvent.click(screen.getByRole('combobox', { name: 'Country' }));
      await userEvent.click(screen.getByRole('option', { name: 'Japan' }));
      expect(new FormData(form).getAll('country')).toEqual(['jp']);
    });

    it('submits an empty string when nothing is chosen', () => {
      const form = renderInForm();
      expect(new FormData(form).getAll('country')).toEqual(['']);
    });

    it('submits nothing while disabled, and its value once enabled again', () => {
      const renderCountry = (disabled: boolean) => (
        <form aria-label="Shipping">
          <Combobox
            options={countries}
            aria-label="Country"
            name="country"
            defaultValue="jp"
            disabled={disabled}
          />
        </form>
      );
      const { rerender } = render(renderCountry(true));
      const form = screen.getByRole<HTMLFormElement>('form', { name: 'Shipping' });
      expect(new FormData(form).has('country')).toBe(false);
      rerender(renderCountry(false));
      expect(new FormData(form).getAll('country')).toEqual(['jp']);
    });

    it('submits nothing in a disabled fieldset', () => {
      render(
        <form aria-label="Shipping">
          <fieldset disabled>
            <Combobox options={countries} aria-label="Country" name="country" defaultValue="jp" />
          </fieldset>
        </form>,
      );
      const form = screen.getByRole<HTMLFormElement>('form', { name: 'Shipping' });
      expect(new FormData(form).has('country')).toBe(false);
    });
  });

  describe('disabled while in use', () => {
    it('closes the list, removes the typed text and picks nothing', async () => {
      const onValueChange = vi.fn();
      const onQueryChange = vi.fn();
      const props = { options: repos, 'aria-label': 'Repos', onValueChange, onQueryChange };
      const { rerender } = render(<Combobox {...props} defaultValue="repo:shipit-api" />);
      const input = screen.getByRole<HTMLInputElement>('combobox');
      await userEvent.type(input, 'repo:shipit-web', {
        initialSelectionStart: 0,
        initialSelectionEnd: input.value.length,
      });
      const option = screen.getByRole('option', { name: 'repo:shipit-web' });
      onQueryChange.mockClear();

      rerender(<Combobox {...props} defaultValue="repo:shipit-api" disabled />);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveValue('repo:shipit-api');
      expect(onQueryChange.mock.calls).toEqual([['']]);

      fireEvent.mouseDown(option);
      fireEvent.pointerDown(document.body);
      expect(onValueChange).not.toHaveBeenCalled();

      rerender(<Combobox {...props} defaultValue="repo:shipit-api" />);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('picks nothing from a list that was open when its fieldset was disabled', async () => {
      const onValueChange = vi.fn();
      const renderIn = (disabled: boolean) => (
        <fieldset disabled={disabled}>
          <Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />
        </fieldset>
      );
      const { rerender } = render(renderIn(false));
      await userEvent.click(screen.getByRole('combobox'));
      rerender(renderIn(true));
      fireEvent.mouseDown(screen.getByRole('option', { name: 'repo:shipit-web' }));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('picks no option its text names when the form is submitted', () => {
      const onValueChange = vi.fn();
      render(
        <form aria-label="Edit" onSubmit={(event) => event.preventDefault()}>
          <Combobox
            options={repos}
            aria-label="Repos"
            defaultQuery="repo:shipit-web"
            onValueChange={onValueChange}
            disabled
          />
        </form>,
      );
      fireEvent.submit(screen.getByRole('form', { name: 'Edit' }));
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });

  describe('the shown selection', () => {
    const greek = [
      { value: 'alpha', label: 'Alpha' },
      { value: 'beta', label: 'Beta' },
      { value: 'gamma', label: 'Gamma' },
    ];

    // Types over the shown label, so the box is never emptied on the way.
    const typeOver = async (input: HTMLInputElement, text: string) => {
      await userEvent.type(input, text, {
        initialSelectionStart: 0,
        initialSelectionEnd: input.value.length,
      });
      expect(input).toHaveValue(text);
    };

    it('shows the label of a controlled value and follows it when it changes', () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="beta" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      expect(input).toHaveValue('Beta');
      rerender(<Combobox options={greek} aria-label="Letter" value="gamma" />);
      expect(input).toHaveValue('Gamma');
      rerender(<Combobox options={greek} aria-label="Letter" value="" />);
      expect(input).toHaveValue('');
    });

    it('shows the label of a controlled value whose option arrives later', () => {
      const { rerender } = render(<Combobox options={[]} aria-label="Letter" value="beta" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      expect(input).toHaveValue('beta');
      rerender(<Combobox options={greek} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('Beta');
    });

    it('shows the label of the default value, ahead of a default query', () => {
      render(
        <Combobox options={greek} aria-label="Letter" defaultValue="beta" defaultQuery="ga" />,
      );
      expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('Beta');
    });

    it('shows the textValue of an option whose label is not a string', () => {
      render(
        <Combobox
          options={[{ value: 'x', label: <b>X</b>, textValue: 'Ex' }]}
          aria-label="Letter"
          value="x"
        />,
      );
      expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('Ex');
    });

    it('shows the value of an option that has no label', () => {
      render(<Combobox options={[{ value: 'plain' }]} aria-label="Letter" value="plain" />);
      expect(screen.getByRole('combobox', { name: 'Letter' })).toHaveValue('plain');
    });

    it('keeps the label of the picked option when the options no longer hold it', async () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.click(input);
      await userEvent.click(screen.getByRole('option', { name: 'Beta' }));
      rerender(<Combobox options={[greek[0]!]} aria-label="Letter" />);
      expect(input).toHaveValue('Beta');
    });

    it.each([
      ['value', { value: 'beta' }],
      ['defaultValue', { defaultValue: 'beta' }],
    ])(
      'puts back the label of a %s whose option a search has dropped from the options',
      async (_, selection) => {
        const onValueChange = vi.fn();
        // Options loaded per search, in a new array on every render.
        function Remote() {
          const [query, setQuery] = useState('');
          return (
            <Combobox
              {...selection}
              options={greek.filter((o) => o.value.startsWith(query))}
              aria-label="Letter"
              onQueryChange={setQuery}
              onValueChange={onValueChange}
              filter={() => true}
            />
          );
        }
        render(<Remote />);
        const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
        await typeOver(input, 'ga');
        expect(screen.getByRole('option')).toHaveTextContent('Gamma');
        await userEvent.tab();
        expect(input).toHaveValue('Beta');
        expect(onValueChange).not.toHaveBeenCalled();
      },
    );

    it('follows a new label of the selected option, and keeps the latest one', () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="beta" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      const renamed = [{ value: 'beta', label: 'Beta two' }];
      rerender(<Combobox options={renamed} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('Beta two');
      rerender(<Combobox options={[]} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('Beta two');
    });

    it('forgets the label once the value has been another one', () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="beta" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      rerender(<Combobox options={[]} aria-label="Letter" value="gamma" />);
      expect(input).toHaveValue('gamma');
      rerender(<Combobox options={[]} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('beta');
    });

    it('forgets the label of a pick once the value has been another one', async () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="alpha" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.click(input);
      await userEvent.click(screen.getByRole('option', { name: 'Beta' }));
      for (const value of ['beta', 'gamma', 'beta']) {
        rerender(<Combobox options={[]} aria-label="Letter" value={value} />);
      }
      expect(input).toHaveValue('beta');
    });

    describe('an option whose value is empty', () => {
      const teams = [
        { value: '', label: 'All teams' },
        { value: 'web', label: 'Web' },
      ];

      it.each([
        ['controlled', { value: '' }],
        ['uncontrolled', {}],
      ])('shows its label once picked, %s, until the box is emptied', async (_, selection) => {
        render(<Combobox {...selection} options={teams} aria-label="Team" />);
        const input = screen.getByRole('combobox', { name: 'Team' });
        await userEvent.click(input);
        await userEvent.click(screen.getByRole('option', { name: 'All teams' }));
        expect(input).toHaveValue('All teams');
        await userEvent.clear(input);
        await userEvent.tab();
        expect(input).toHaveValue('');
      });
    });

    it('shows the label of a pick the caller accepts after its option has gone', async () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="alpha" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.click(input);
      await userEvent.click(screen.getByRole('option', { name: 'Beta' }));
      expect(input).toHaveValue('Alpha');
      rerender(<Combobox options={[]} aria-label="Letter" value="alpha" />);
      expect(input).toHaveValue('Alpha');
      rerender(<Combobox options={[]} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('Beta');
    });

    it.each([
      ['an option whose label is JSX', [{ value: 'x', label: <b>X</b> }]],
      ['an option whose label is empty', [{ value: 'x', label: '' }]],
      ['a value whose option was never given', greek],
    ])('shows the raw value for %s, and typing keeps it selected', async (_, options) => {
      const onValueChange = vi.fn();
      render(
        <Combobox
          options={options}
          aria-label="Letter"
          defaultValue="x"
          onValueChange={onValueChange}
        />,
      );
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
      expect(input).toHaveValue('x');
      await typeOver(input, 'ga');
      await userEvent.tab();
      expect(input).toHaveValue('x');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('lists every option while the label is shown, and the matches while typing', async () => {
      render(<Combobox options={greek} aria-label="Letter" defaultValue="beta" />);
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
      await userEvent.click(input);
      expect(screen.getAllByRole('option')).toHaveLength(greek.length);
      await typeOver(input, 'ga');
      expect(screen.getByRole('option')).toHaveTextContent('Gamma');
    });

    const endings: [string, () => Promise<void> | void][] = [
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['moving focus to another element', () => userEvent.tab()],
      [
        'a press outside',
        () => {
          fireEvent.pointerDown(document.body);
        },
      ],
    ];

    it.each(endings)('puts the label back on %s, without a change of value', async (_, end) => {
      const onValueChange = vi.fn();
      render(
        <>
          <Combobox
            options={greek}
            aria-label="Letter"
            defaultValue="beta"
            onValueChange={onValueChange}
          />
          <button type="button">Next</button>
        </>,
      );
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
      await typeOver(input, 'ga');
      await end();
      expect(input).toHaveValue('Beta');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('reports the emptied query once on Escape', async () => {
      const onQueryChange = vi.fn();
      render(
        <Combobox
          options={greek}
          aria-label="Letter"
          defaultValue="beta"
          onQueryChange={onQueryChange}
        />,
      );
      await typeOver(screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' }), 'ga');
      onQueryChange.mockClear();
      await userEvent.keyboard('{Escape}');
      expect(onQueryChange.mock.calls).toEqual([['']]);
    });

    it('empties the query on Escape while the list is closed', async () => {
      const onQueryChange = vi.fn();
      render(
        <Combobox
          options={greek}
          aria-label="Letter"
          value="beta"
          query="ga"
          onQueryChange={onQueryChange}
        />,
      );
      await userEvent.tab();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      onQueryChange.mockClear();
      await userEvent.keyboard('{Escape}');
      expect(onQueryChange.mock.calls).toEqual([['']]);
    });

    it('goes on with a search when focus moves into the list', async () => {
      render(<Combobox options={greek} aria-label="Letter" defaultValue="beta" />);
      const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
      await typeOver(input, 'ga');
      act(() => screen.getByRole('listbox').focus());
      expect(input).not.toHaveFocus();
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(input).toHaveValue('ga');
    });

    it.each(endings)('removes the typed text on %s when nothing is selected', async (_, end) => {
      const onQueryChange = vi.fn();
      render(
        <>
          <Combobox options={greek} aria-label="Letter" onQueryChange={onQueryChange} />
          <button type="button">Next</button>
        </>,
      );
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'ga');
      await end();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(input).toHaveValue('');
      expect(onQueryChange.mock.calls).toEqual([['g'], ['ga'], ['']]);
    });

    describe('typed text that names an option', () => {
      const [escape, ...leavings] = endings;

      it.each(leavings)('picks it on %s, ignoring case and outer spaces', async (_, leave) => {
        const onValueChange = vi.fn();
        const onQueryChange = vi.fn();
        render(
          <>
            <Combobox
              options={greek}
              aria-label="Letter"
              defaultValue="beta"
              onValueChange={onValueChange}
              onQueryChange={onQueryChange}
            />
            <button type="button">Next</button>
          </>,
        );
        const input = screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' });
        await typeOver(input, ' gAMMA ');
        onQueryChange.mockClear();
        await leave();
        expect(input).toHaveValue('Gamma');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(onValueChange.mock.calls).toEqual([['gamma']]);
        expect(onQueryChange.mock.calls).toEqual([['']]);
      });

      it('is not picked on Escape', async () => {
        const onValueChange = vi.fn();
        render(<Combobox options={greek} aria-label="Letter" onValueChange={onValueChange} />);
        const input = screen.getByRole('combobox', { name: 'Letter' });
        await userEvent.type(input, 'Gamma');
        await escape![1]();
        await userEvent.tab();
        expect(input).toHaveValue('');
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it.each([
        ['a disabled option', 'Off', ''],
        ['two enabled options', 'Twin', ''],
        ['an enabled and a disabled option', 'Half', 'Half'],
        ['the textValue of an option', 'Ex', 'Ex'],
        ['the value of an option without a label', 'plain', 'plain'],
        ['only the value of an option with a label', 'gamma-id', ''],
        ['only the value of an option with a JSX label', 'crown-id', ''],
      ])('that is the text of %s', async (_, text, shown) => {
        render(
          <Combobox
            aria-label="Letter"
            options={[
              { value: 'off', label: 'Off', disabled: true },
              { value: 'twin-1', label: 'Twin' },
              { value: 'twin-2', label: 'Twin' },
              { value: 'half-1', label: 'Half' },
              { value: 'half-2', label: 'Half', disabled: true },
              { value: 'x', label: <b>X</b>, textValue: 'Ex' },
              { value: 'plain' },
              { value: 'gamma-id', label: 'Gamma' },
              { value: 'crown-id', label: <b>Crown</b> },
            ]}
          />,
        );
        const input = screen.getByRole('combobox', { name: 'Letter' });
        await userEvent.type(input, text);
        await userEvent.tab();
        expect(input).toHaveValue(shown);
      });
    });

    // The browser leaves the input as `document.activeElement` when its window
    // loses focus, and gives it focus again when the window does.
    it('closes the list and keeps the typed text when the window loses focus', async () => {
      const onValueChange = vi.fn();
      render(<Combobox options={greek} aria-label="Letter" onValueChange={onValueChange} />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'Gamma');
      fireEvent.blur(input);
      expect(document.activeElement).toBe(input);
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(input).toHaveValue('Gamma');
      expect(onValueChange).not.toHaveBeenCalled();
      fireEvent.pointerDown(document.body);
      expect(input).toHaveValue('Gamma');
      expect(onValueChange.mock.calls).toEqual([['gamma']]);
    });

    it('removes the typed text when focus leaves by way of the list', async () => {
      render(
        <>
          <Combobox options={greek} aria-label="Letter" />
          <button type="button">Next</button>
        </>,
      );
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'ga');
      act(() => screen.getByRole('listbox').focus());
      expect(input).toHaveValue('ga');
      act(() => screen.getByRole('button', { name: 'Next' }).focus());
      expect(input).toHaveValue('');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('puts the label back when the caller refuses to clear the value', async () => {
      render(<Combobox options={greek} aria-label="Letter" value="beta" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.clear(input);
      expect(input).toHaveValue('');
      await userEvent.tab();
      expect(input).toHaveValue('Beta');
    });

    it('does not bring typed text back after the caller sets and empties the value', async () => {
      const { rerender } = render(<Combobox options={greek} aria-label="Letter" value="" />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'ga');
      await userEvent.tab();
      rerender(<Combobox options={greek} aria-label="Letter" value="beta" />);
      expect(input).toHaveValue('Beta');
      rerender(<Combobox options={greek} aria-label="Letter" value="" />);
      expect(input).toHaveValue('');
    });

    it('clears the selection once when the box is emptied, and stays empty after blur', async () => {
      const onValueChange = vi.fn();
      render(
        <Combobox
          options={greek}
          aria-label="Letter"
          defaultValue="beta"
          onValueChange={onValueChange}
        />,
      );
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.clear(input);
      await userEvent.tab();
      expect(input).not.toHaveFocus();
      expect(input).toHaveValue('');
      expect(onValueChange.mock.calls).toEqual([['']]);
    });

    it('is empty after a pick when the caller always passes an empty value', async () => {
      const onValueChange = vi.fn();
      render(
        <Combobox options={greek} aria-label="Letter" value="" onValueChange={onValueChange} />,
      );
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'be');
      await userEvent.click(screen.getByRole('option', { name: 'Beta' }));
      expect(onValueChange.mock.calls).toEqual([['beta']]);
      expect(input).toHaveValue('');
    });

    it('empties a controlled query when a typed search ends in a pick', async () => {
      const onQueryChange = vi.fn();
      function Controlled() {
        const [query, setQuery] = useState('');
        return (
          <Combobox
            options={greek}
            aria-label="Letter"
            query={query}
            onQueryChange={(next) => {
              onQueryChange(next);
              setQuery(next);
            }}
          />
        );
      }
      render(<Controlled />);
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'ga');
      await userEvent.click(screen.getByRole('option', { name: 'Gamma' }));
      expect(onQueryChange.mock.calls).toEqual([['g'], ['ga'], ['']]);
      expect(input).toHaveValue('Gamma');
    });

    it('shows the value after picking an option that has no text form', async () => {
      const onValueChange = vi.fn();
      const onQueryChange = vi.fn();
      render(
        <Combobox
          options={[{ value: 'x', label: <b>X</b>, description: 'cross' }]}
          aria-label="Letter"
          onValueChange={onValueChange}
          onQueryChange={onQueryChange}
        />,
      );
      const input = screen.getByRole('combobox', { name: 'Letter' });
      await userEvent.type(input, 'cro');
      await userEvent.click(screen.getByRole('option'));
      expect(onValueChange).toHaveBeenCalledWith('x');
      expect(input).toHaveValue('x');
      expect(onQueryChange).toHaveBeenLastCalledWith('');
    });

    it('submits the current selection while text is being typed', async () => {
      render(
        <form aria-label="Letters">
          <Combobox options={greek} aria-label="Letter" name="letter" defaultValue="beta" />
        </form>,
      );
      await typeOver(screen.getByRole<HTMLInputElement>('combobox', { name: 'Letter' }), 'ga');
      const form = screen.getByRole<HTMLFormElement>('form', { name: 'Letters' });
      expect(new FormData(form).getAll('letter')).toEqual(['beta']);
    });
  });

  describe('what a form submits is what the box shows', () => {
    const plans = [
      { value: 'a', label: 'Alpha' },
      { value: 'b', label: 'Beta' },
      { value: 'g', label: 'Gamma' },
    ];
    const withJsx = [{ value: 'x', label: <b>Crown</b> }, ...plans];
    const getBox = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Plan' });
    const getForm = () => screen.getByRole<HTMLFormElement>('form', { name: 'Order' });

    /** Renders the Combobox in a form, and returns what the form's last `submit` event sent. */
    const renderInForm = (props: Partial<ComboboxProps> = {}) => {
      let sent: FormDataEntryValue | null | undefined;
      render(
        <form
          aria-label="Order"
          onSubmit={(event) => {
            event.preventDefault();
            sent = new FormData(event.currentTarget).get('plan');
          }}
        >
          <Combobox name="plan" aria-label="Plan" options={plans} {...props} />
          <button type="submit">Save</button>
        </form>,
      );
      return () => sent;
    };

    const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const typeInBox = async (text: string) => {
      await userEvent.click(getBox());
      await userEvent.keyboard(text);
    };
    /** A submission by the app, such as from a shortcut, with the box still focused. */
    const submitWhileTyping = () => {
      act(() => getForm().requestSubmit());
      expect(getBox()).toHaveFocus();
    };

    it.each<
      [string, Partial<ComboboxProps>, () => Promise<void> | void, { box: string; sent: string }]
    >([
      [
        'a selection, emptied, then part of a label and Save',
        { defaultValue: 'b' },
        async () => {
          await userEvent.clear(getBox());
          await userEvent.type(getBox(), 'ga');
          await save();
        },
        { box: '', sent: '' },
      ],
      [
        'a selection, part of another label typed over it and Save',
        { defaultValue: 'b' },
        async () => {
          await typeInBox('ga');
          await save();
        },
        { box: 'Beta', sent: 'b' },
      ],
      [
        'a selection, part of another label typed over it and a submission while typing',
        { defaultValue: 'b' },
        async () => {
          await typeInBox('ga');
          submitWhileTyping();
        },
        { box: 'Beta', sent: 'b' },
      ],
      [
        'nothing selected, part of a label and Save',
        {},
        async () => {
          await typeInBox('ga');
          await save();
        },
        { box: '', sent: '' },
      ],
      [
        'nothing selected, part of a label, Escape and Enter',
        {},
        () => typeInBox('ga{Escape}{Enter}'),
        { box: '', sent: '' },
      ],
      [
        'nothing selected, a full label and Save',
        {},
        async () => {
          await typeInBox('Gamma');
          await save();
        },
        { box: 'Gamma', sent: 'g' },
      ],
      [
        'nothing selected, a full label and a submission while typing',
        {},
        async () => {
          await typeInBox('gamma');
          submitWhileTyping();
        },
        { box: 'Gamma', sent: 'g' },
      ],
      [
        'a pick of an option with a JSX label and no textValue',
        { options: withJsx },
        async () => {
          await userEvent.click(getBox());
          await userEvent.click(screen.getByRole('option', { name: 'Crown' }));
          await save();
        },
        { box: 'x', sent: 'x' },
      ],
      [
        'such a pick, then text that names nothing',
        { options: withJsx },
        async () => {
          await userEvent.click(getBox());
          await userEvent.click(screen.getByRole('option', { name: 'Crown' }));
          await typeInBox('zz');
          await save();
        },
        { box: 'x', sent: 'x' },
      ],
      [
        'a value that is not in the options',
        { defaultValue: 'nope' },
        save,
        { box: 'nope', sent: 'nope' },
      ],
      ['a default query that names nothing', { defaultQuery: 'ga' }, save, { box: '', sent: '' }],
      [
        'a box the user emptied while the caller keeps the value',
        { value: 'b' },
        async () => {
          await userEvent.clear(getBox());
          submitWhileTyping();
        },
        { box: 'Beta', sent: 'b' },
      ],
      [
        'a full label the caller refuses',
        { value: 'b' },
        async () => {
          await typeInBox('Gamma');
          submitWhileTyping();
        },
        { box: 'Beta', sent: 'b' },
      ],
    ])('%s', async (_, props, act, expected) => {
      const sent = renderInForm(props);
      await act();
      expect({ box: getBox().value, sent: sent() }).toEqual(expected);
    });

    it('closes the list and reports each change once on a submission while typing', async () => {
      const onValueChange = vi.fn();
      const onQueryChange = vi.fn();
      renderInForm({ onValueChange, onQueryChange });
      await typeInBox('Gamma');
      onQueryChange.mockClear();
      submitWhileTyping();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      await userEvent.tab();
      expect(onValueChange.mock.calls).toEqual([['g']]);
      expect(onQueryChange.mock.calls).toEqual([['']]);
    });

    it('gives a submit handler the settled value in a controlled Combobox', async () => {
      const seen: string[] = [];
      function Order() {
        const [plan, setPlan] = useState('');
        return (
          <form
            aria-label="Order"
            onSubmit={(event) => {
              event.preventDefault();
              seen.push(plan, String(new FormData(event.currentTarget).get('plan')));
            }}
          >
            <Combobox
              name="plan"
              aria-label="Plan"
              options={plans}
              value={plan}
              onValueChange={setPlan}
            />
          </form>
        );
      }
      render(<Order />);
      await typeInBox('Gamma');
      submitWhileTyping();
      expect(seen).toEqual(['g', 'g']);
    });

    it('settles the text in a shadow root, where a submit event stays inside', async () => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      try {
        const container = document.createElement('div');
        host.attachShadow({ mode: 'open' }).appendChild(container);
        let sent: FormDataEntryValue | null | undefined;
        const view = render(
          <form
            aria-label="Order"
            onSubmit={(event) => {
              event.preventDefault();
              sent = new FormData(event.currentTarget).get('plan');
            }}
          >
            <Combobox name="plan" aria-label="Plan" options={plans} />
          </form>,
          { container },
        );
        const box = view.getByRole('combobox', { name: 'Plan' }) as HTMLInputElement;
        fireEvent.change(box, { target: { value: 'Gamma' } });
        act(() => box.form!.requestSubmit());
        expect({ box: box.value, sent }).toEqual({ box: 'Gamma', sent: 'g' });
      } finally {
        host.remove();
      }
    });

    it('settles the text after the form has moved into a shadow root', async () => {
      const host = document.createElement('div');
      const container = document.createElement('div');
      document.body.append(host, container);
      try {
        let sent: FormDataEntryValue | null | undefined;
        const view = render(
          <form
            aria-label="Order"
            onSubmit={(event) => {
              event.preventDefault();
              sent = new FormData(event.currentTarget).get('plan');
            }}
          >
            <Combobox name="plan" aria-label="Plan" options={plans} />
          </form>,
          { container },
        );
        host.attachShadow({ mode: 'open' }).appendChild(container);
        const box = view.getByRole('combobox', { name: 'Plan' }) as HTMLInputElement;
        fireEvent.change(box, { target: { value: 'Gamma' } });
        act(() => box.form!.requestSubmit());
        expect({ box: box.value, sent }).toEqual({ box: 'Gamma', sent: 'g' });
      } finally {
        host.remove();
        container.remove();
      }
    });

    it('settles a prefilled text after the box has moved from a fragment to the page', async () => {
      const container = document.createElement('div');
      const fragment = document.createDocumentFragment();
      fragment.append(container);
      const onValueChange = vi.fn();
      let sent: FormDataEntryValue | null | undefined;
      render(
        <form
          aria-label="Order"
          onSubmit={(event) => {
            event.preventDefault();
            sent = new FormData(event.currentTarget).get('plan');
          }}
        >
          <Combobox
            name="plan"
            aria-label="Plan"
            options={plans}
            defaultQuery="Gamma"
            onValueChange={onValueChange}
          />
        </form>,
        { container },
      );
      document.body.append(fragment);
      try {
        act(() => getForm().requestSubmit());
        expect({ box: getBox().value, sent }).toEqual({ box: 'Gamma', sent: 'g' });
        expect(onValueChange.mock.calls).toEqual([['g']]);
      } finally {
        container.remove();
      }
    });

    // Settling one Combobox renders the parent they share, and with it the others,
    // while the `submit` event is still being dispatched.
    describe('several in one form, their values in the parent', () => {
      const names = ['p', 'q', 'r'];

      /** Renders one Combobox per name and returns what the form sent, and each change. */
      const renderSeveral = (propsFor: (name: string) => Partial<ComboboxProps>) => {
        const sent: string[] = [];
        const changes: string[] = [];
        function Order() {
          const [values, setValues] = useState<Record<string, string>>({});
          return (
            <form
              aria-label="Order"
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                sent.push(names.map((name) => `${name}=${String(data.get(name))}`).join('&'));
              }}
            >
              {names.map((name) => (
                <Combobox
                  key={name}
                  name={name}
                  aria-label={name}
                  options={plans}
                  value={values[name] ?? ''}
                  onValueChange={(next) => {
                    changes.push(`${name}=${next}`);
                    setValues((current) => ({ ...current, [name]: next }));
                  }}
                  {...propsFor(name)}
                />
              ))}
              <button type="submit">Save</button>
            </form>
          );
        }
        return { Order, sent, changes };
      };
      const boxes = () => screen.getAllByRole<HTMLInputElement>('combobox').map((box) => box.value);

      it.each([
        ['', false],
        [' in StrictMode', true],
      ])('settles the default query of each on Save%s', async (_, reactStrictMode) => {
        const { Order, sent, changes } = renderSeveral(() => ({ defaultQuery: 'Gamma' }));
        render(<Order />, { reactStrictMode });
        await save();
        expect({ boxes: boxes(), sent, changes: changes.sort() }).toEqual({
          boxes: ['Gamma', 'Gamma', 'Gamma'],
          sent: ['p=g&q=g&r=g'],
          changes: ['p=g', 'q=g', 'r=g'],
        });
      });

      it('settles a controlled query in one while the user types in another', async () => {
        const { Order, sent, changes } = renderSeveral((name) =>
          name === 'q' ? { query: 'Beta' } : {},
        );
        render(<Order />);
        await userEvent.click(screen.getByRole('combobox', { name: 'p' }));
        await userEvent.keyboard('gamma');
        act(() => getForm().requestSubmit());
        expect({ boxes: boxes(), sent, changes: changes.sort() }).toEqual({
          boxes: ['Gamma', 'Beta', ''],
          sent: ['p=g&q=b&r='],
          changes: ['p=g', 'q=b'],
        });
      });
    });

    describe('submitted from onValueChange', () => {
      const pickGamma = async () => {
        await userEvent.click(getBox());
        await userEvent.click(screen.getByRole('option', { name: 'Gamma' }));
      };
      const picked = { box: 'Gamma', sent: ['g'], changes: ['g'] };
      const cases: [string, string, () => Promise<void>, typeof picked][] = [
        ['a click on an option', '', pickGamma, picked],
        ['Enter on an option', '', () => typeInBox('ga{Enter}'), picked],
        ['a full label and Enter', '', () => typeInBox('gamma{Enter}'), picked],
        ['a full label and Tab', '', () => typeInBox('gamma{Tab}'), picked],
        ['a full label typed over a selection and Tab', 'b', () => typeInBox('gamma{Tab}'), picked],
        [
          'emptying the box',
          'b',
          () => userEvent.clear(getBox()),
          { box: '', sent: [''], changes: [''] },
        ],
      ];

      it.each(
        cases.flatMap(([what, initial, act, expected]) =>
          ['controlled', 'uncontrolled'].map((mode) => ({ what, mode, initial, act, expected })),
        ),
      )('sends the new value once on $what, $mode', async ({ mode, initial, act, expected }) => {
        const sent: string[] = [];
        const changes: string[] = [];
        // A browser ignores `requestSubmit()` while the form's `submit` event is
        // being dispatched; jsdom does not.
        let isSubmitting = false;
        const submit = () => {
          if (isSubmitting) return;
          isSubmitting = true;
          getForm().requestSubmit();
          isSubmitting = false;
        };
        function Order() {
          const [plan, setPlan] = useState(initial);
          return (
            <form
              aria-label="Order"
              onSubmit={(event) => {
                event.preventDefault();
                sent.push(String(new FormData(event.currentTarget).get('plan')));
              }}
            >
              <Combobox
                name="plan"
                aria-label="Plan"
                options={plans}
                {...(mode === 'controlled' ? { value: plan } : { defaultValue: initial })}
                onValueChange={(next) => {
                  changes.push(next);
                  setPlan(next);
                  submit();
                }}
              />
              <button type="button">Next</button>
            </form>
          );
        }
        render(<Order />);
        await act();
        expect({ box: getBox().value, sent, changes }).toEqual(expected);
      });

      it('reports the emptied query before the new value on a pick', async () => {
        const calls: string[] = [];
        renderInForm({
          onQueryChange: (next) => calls.push(`query=${next}`),
          onValueChange: (next) => calls.push(`value=${next}`),
        });
        await typeInBox('g{Enter}');
        expect(calls).toEqual(['query=g', 'query=', 'value=g']);
      });

      it('reports a pick once to a caller that submits before it sets its state', async () => {
        const changes: string[] = [];
        let isSubmitting = false;
        function Order() {
          const [plan, setPlan] = useState('');
          return (
            <form aria-label="Order" onSubmit={(event) => event.preventDefault()}>
              <Combobox
                name="plan"
                aria-label="Plan"
                options={plans}
                value={plan}
                onValueChange={(next) => {
                  changes.push(next);
                  // As in a browser, which ignores a submission during another.
                  if (!isSubmitting) {
                    isSubmitting = true;
                    getForm().requestSubmit();
                    isSubmitting = false;
                  }
                  setPlan(next);
                }}
              />
            </form>
          );
        }
        render(<Order />);
        await typeInBox('gamma{Enter}');
        expect({ box: getBox().value, changes }).toEqual({ box: 'Gamma', changes: ['g'] });
      });
    });

    it('sends a value the app set in the handler that submits', async () => {
      const sent: string[] = [];
      function Order() {
        const [plan, setPlan] = useState('b');
        return (
          <form
            aria-label="Order"
            onSubmit={(event) => {
              event.preventDefault();
              sent.push(String(new FormData(event.currentTarget).get('plan')));
            }}
          >
            <Combobox name="plan" aria-label="Plan" options={plans} value={plan} />
            <button
              type="button"
              onClick={() => {
                setPlan('g');
                getForm().requestSubmit();
              }}
            >
              Choose Gamma
            </button>
          </form>
        );
      }
      render(<Order />);
      await userEvent.click(screen.getByRole('button', { name: 'Choose Gamma' }));
      expect({ box: getBox().value, sent }).toEqual({ box: 'Gamma', sent: ['g'] });
    });

    it('reports each change once on Save when the caller applies the query late', async () => {
      const onValueChange = vi.fn();
      const onQueryChange = vi.fn();
      // Never applied here, as if it came after the form was submitted.
      renderInForm({ query: 'Gamma', onValueChange, onQueryChange });
      await userEvent.click(getBox());
      await save();
      expect(getBox()).toHaveValue('Gamma');
      expect(onValueChange.mock.calls).toEqual([['g']]);
      expect(onQueryChange.mock.calls).toEqual([['']]);
    });

    describe('on a touch screen', () => {
      const touch = { pointerType: 'touch' };

      it('keeps the typed text on a swipe outside, and settles it when the box is left', async () => {
        const onValueChange = vi.fn();
        renderInForm({ onValueChange });
        await typeInBox('Gamma');
        // The browser cancels the pointer when it starts to scroll: no click follows.
        fireEvent.pointerDown(document.body, touch);
        fireEvent.pointerCancel(document.body, touch);
        expect(getBox()).toHaveValue('Gamma');
        expect(getBox()).toHaveFocus();
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(onValueChange).not.toHaveBeenCalled();
        await userEvent.tab();
        expect(onValueChange.mock.calls).toEqual([['g']]);
      });

      // A press that prevents the default of its `mousedown` moves no focus.
      it.each([
        ['Gamma', 'Gamma', [['g']]],
        ['ga', '', []],
      ])('settles %s on a tap outside that moves no focus', async (text, shown, changes) => {
        const onValueChange = vi.fn();
        renderInForm({ onValueChange });
        await typeInBox(text);
        fireEvent.pointerDown(document.body, touch);
        fireEvent.pointerUp(document.body, touch);
        fireEvent.click(document.body, { detail: 1 });
        expect(getBox()).toHaveValue(shown);
        expect(onValueChange.mock.calls).toEqual(changes);
      });

      const tapOutside = () => {
        fireEvent.pointerDown(document.body, touch);
        fireEvent.pointerUp(document.body, touch);
        fireEvent.click(document.body, { detail: 1 });
      };

      describe.each([
        ['Gamma', 'Gamma', [['g']]],
        ['ga', '', []],
      ])('with a default query of %s', (defaultQuery, shown, changes) => {
        it('settles it on a tap outside that moves no focus', async () => {
          const onValueChange = vi.fn();
          renderInForm({ defaultQuery, onValueChange });
          await userEvent.click(getBox());
          tapOutside();
          expect(getBox()).toHaveValue(shown);
          expect(onValueChange.mock.calls).toEqual(changes);
        });

        it('settles it on such a tap after a swipe has closed the list', async () => {
          const onValueChange = vi.fn();
          renderInForm({ defaultQuery, onValueChange });
          await userEvent.click(getBox());
          fireEvent.pointerDown(document.body, touch);
          fireEvent.pointerCancel(document.body, touch);
          expect(getBox()).toHaveValue(defaultQuery);
          tapOutside();
          expect(getBox()).toHaveValue(shown);
          expect(onValueChange.mock.calls).toEqual(changes);
        });

        it('leaves it alone on a press outside a box the user never touched', () => {
          const onValueChange = vi.fn();
          const onQueryChange = vi.fn();
          renderInForm({ defaultQuery, onValueChange, onQueryChange });
          tapOutside();
          fireEvent.pointerDown(document.body, { pointerType: 'mouse' });
          fireEvent.click(document.body, { detail: 1 });
          expect(getBox()).toHaveValue(defaultQuery);
          expect(onValueChange).not.toHaveBeenCalled();
          expect(onQueryChange).not.toHaveBeenCalled();
        });
      });

      it('reports the emptied query once on a tap that moves focus, when the caller keeps it', async () => {
        const onQueryChange = vi.fn();
        renderInForm({ query: 'ga', onQueryChange });
        await userEvent.click(getBox());
        fireEvent.pointerDown(document.body, touch);
        act(() => getBox().blur());
        fireEvent.click(document.body, { detail: 1 });
        expect(onQueryChange.mock.calls).toEqual([['']]);
      });

      it('keeps the typed text on a click by a script after a swipe', async () => {
        renderInForm();
        await typeInBox('ga');
        fireEvent.pointerDown(document.body, touch);
        act(() => document.body.click());
        expect(getBox()).toHaveValue('ga');
      });
    });

    it('leaves the typed text alone when another form is submitted', async () => {
      renderInForm();
      render(<form aria-label="Other" onSubmit={(event) => event.preventDefault()} />);
      await typeInBox('ga');
      act(() => screen.getByRole<HTMLFormElement>('form', { name: 'Other' }).requestSubmit());
      expect(getBox()).toHaveValue('ga');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    // Reading the form is not submitting it, so it does not take the user's text.
    it('leaves the typed text alone when the app reads the form', async () => {
      renderInForm({ defaultValue: 'b' });
      await typeInBox('Gamma');
      expect(new FormData(getForm()).get('plan')).toBe('b');
      expect(getBox()).toHaveValue('Gamma');
    });
  });

  describe('ARIA wiring', () => {
    it('puts aria-labelledby, aria-describedby and aria-invalid on the input', () => {
      render(
        <>
          <span id="repo-label">Repository</span>
          <span id="repo-hint">Where the service lives</span>
          <Combobox
            options={repos}
            aria-labelledby="repo-label"
            aria-describedby="repo-hint"
            aria-invalid
          />
        </>,
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveAttribute('aria-labelledby', 'repo-label');
      expect(input).toHaveAttribute('aria-describedby', 'repo-hint');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleName('Repository');
      expect(input).toHaveAccessibleDescription('Where the service lives');
    });

    it('names the listbox by aria-labelledby instead of its fallback name', async () => {
      render(
        <>
          <span id="repo-label">Repository</span>
          <Combobox options={repos} aria-labelledby="repo-label" />
        </>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      const listbox = screen.getByRole('listbox');
      expect(listbox).toHaveAttribute('aria-labelledby', 'repo-label');
      expect(listbox).not.toHaveAttribute('aria-label');
      expect(listbox).toHaveAccessibleName('Repository');
    });

    it('is labelled, described and marked invalid by a Field with an error', () => {
      render(
        <Field label="Repository" error="Pick a repository">
          {(p) => <Combobox options={repos} {...p} />}
        </Field>,
      );
      const input = screen.getByRole('combobox', { name: 'Repository' });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleDescription('Pick a repository');
    });
  });

  describe('as a plain child of a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Status" error="Choose one">
          <Combobox options={repos} />
        </Field>,
      );
      const input = screen.getByRole('combobox');
      expect(input).toHaveAccessibleName(/Status/);
      expect(input).toHaveAccessibleDescription('Choose one');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveClass('border-err');
      expect(input).not.toHaveClass('border-border');
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Status" required>
          <Combobox options={repos} />
        </Field>,
      );
      expect(screen.getByRole('combobox', { name: /Status/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Status" hint="Where the service lives">
          <Combobox options={repos} />
        </Field>,
      );
      const input = screen.getByRole('combobox', { name: /Status/ });
      expect(input).toHaveAccessibleDescription('Where the service lives');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(input).not.toHaveClass('border-err');
    });

    it('has no a11y violations, with the list closed and open', async () => {
      render(
        <Field label="Status" hint="Where the service lives" error="Choose one" required>
          <Combobox options={repos} />
        </Field>,
      );
      expect(await axe(document.body, bodyRules)).toHaveNoViolations();
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(await axe(document.body, bodyRules)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when given aria-invalid', () => {
      render(<Combobox options={repos} aria-label="Repos" aria-invalid />);
      const input = screen.getByRole('combobox', { name: 'Repos' });
      expect(input).toHaveClass('border-err');
      expect(input).not.toHaveClass('border-border');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      expect(screen.getByRole('combobox', { name: 'Repos' })).not.toHaveClass('border-err');
    });

    it('still gives its input an id, and points the input at its list', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox', { name: 'Repos' });
      expect(input.id).not.toBe('');
      await userEvent.click(input);
      const listbox = screen.getByRole('listbox');
      expect(listbox.id).not.toBe('');
      expect(input).toHaveAttribute('aria-controls', listbox.id);
      expect(document.getElementById(input.id)).toBe(input);
    });
  });

  describe('loading', () => {
    it('mounts an empty status element when not loading', () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('shows the loading text in the open list and the status element, not the empty state', async () => {
      render(<Combobox options={[]} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(within(screen.getByRole('listbox')).getByText('Loading…')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Loading…');
      expect(screen.queryByText('No matches')).not.toBeInTheDocument();
    });

    it('keeps showing the options that are already there', async () => {
      render(<Combobox options={repos} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getAllByRole('option')).toHaveLength(repos.length);
      expect(within(screen.getByRole('listbox')).getByText('Loading…')).toBeInTheDocument();
    });

    it('fills the status element that was already mounted when the list opens while loading', async () => {
      const { rerender } = render(<Combobox options={repos} aria-label="Repos" />);
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
      rerender(<Combobox options={repos} aria-label="Repos" loading />);
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toBeEmptyDOMElement();
      await userEvent.click(screen.getByRole('combobox'));
      expect(screen.getByRole('status')).toBe(status);
      expect(status).toHaveTextContent('Loading…');
      rerender(<Combobox options={repos} aria-label="Repos" />);
      expect(status).toBeEmptyDOMElement();
    });

    it('does not announce loading while the list is closed', async () => {
      render(<Combobox options={repos} loading aria-label="Repos" />);
      const status = screen.getByRole('status');
      expect(status).toBeEmptyDOMElement();
      await userEvent.click(screen.getByRole('combobox'));
      expect(status).toHaveTextContent('Loading…');
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(status).toBeEmptyDOMElement();
    });

    it('shows custom loading text and announces "Loading" when that text is not a string', async () => {
      render(
        <Combobox options={[]} loading loadingText={<em>Fetching repos</em>} aria-label="Repos" />,
      );
      await userEvent.click(screen.getByRole('combobox'));
      expect(within(screen.getByRole('listbox')).getByText('Fetching repos')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(/^Loading$/);
    });

    it('has no a11y violations with the list open while loading', async () => {
      render(<Combobox options={repos} loading aria-label="Repos" />);
      await userEvent.click(screen.getByRole('combobox'));
      expect(await axe(document.body, bodyRules)).toHaveNoViolations();
    });
  });

  // The list opens when the input is focused, so each test closes it with
  // Escape before pressing the key under test.
  describe('keys on a closed list', () => {
    it('Home and End move the caret within the text', async () => {
      render(<Combobox options={repos} aria-label="Repos" defaultValue="repo:shipit-api" />);
      const input = screen.getByRole<HTMLInputElement>('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      await userEvent.keyboard('{Home}');
      expect(input.selectionStart).toBe(0);
      await userEvent.keyboard('{End}');
      expect(input.selectionStart).toBe('repo:shipit-api'.length);
    });

    it('Enter does not choose an option', async () => {
      const onValueChange = vi.fn();
      render(<Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />);
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox')).toHaveValue('');
    });

    it('Enter submits the enclosing form', async () => {
      const onValueChange = vi.fn();
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Combobox options={repos} aria-label="Repos" onValueChange={onValueChange} />
          <button type="submit">Save</button>
        </form>,
      );
      await userEvent.click(screen.getByRole('combobox'));
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{Enter}');
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('ArrowDown opens the list with the first option highlighted', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{Escape}');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const first = screen.getByRole('option', { name: 'repo:shipit-api' });
      expect(input).toHaveAttribute('aria-activedescendant', first.id);
    });

    it('ArrowUp opens the list with the last option highlighted', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowUp}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const last = screen.getByRole('option', { name: 'repo:shipit-graph' });
      expect(input).toHaveAttribute('aria-activedescendant', last.id);
    });

    it('ArrowDown reopens the list on the first option after the highlight had moved', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      const second = screen.getByRole('option', { name: 'repo:shipit-web' });
      expect(input).toHaveAttribute('aria-activedescendant', second.id);
      await userEvent.keyboard('{Escape}');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      await userEvent.keyboard('{ArrowDown}');
      expect(input).toHaveAttribute('aria-expanded', 'true');
      const first = screen.getByRole('option', { name: 'repo:shipit-api' });
      expect(input).toHaveAttribute('aria-activedescendant', first.id);
    });

    it('ArrowUp reopens the list on the last option after the highlight had moved', async () => {
      render(<Combobox options={repos} aria-label="Repos" />);
      const input = screen.getByRole('combobox');
      await userEvent.click(input);
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Escape}');
      await userEvent.keyboard('{ArrowUp}');
      const last = screen.getByRole('option', { name: 'repo:shipit-graph' });
      expect(input).toHaveAttribute('aria-activedescendant', last.id);
    });
  });

  describe('opening the list', () => {
    const plans = [
      { value: 'alpha', label: 'Alpha plan' },
      { value: 'beta', label: 'Beta plan' },
      { value: 'unit', label: 'Unit plan' },
      { value: 'union', label: 'Union plan' },
    ];
    const getInput = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Plan' });
    const expectActive = (name: string) => {
      expect(getInput()).toHaveAttribute(
        'aria-activedescendant',
        screen.getByRole('option', { name }).id,
      );
    };

    it('opens on one click after a pick, on every option with the chosen one highlighted', async () => {
      render(<Combobox options={plans} aria-label="Plan" />);
      await userEvent.click(getInput());
      await userEvent.click(screen.getByRole('option', { name: 'Unit plan' }));
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      await userEvent.click(getInput());
      expect(screen.getAllByRole('option')).toHaveLength(plans.length);
      expectActive('Unit plan');
    });

    it('opens on one click after Escape, and a further click leaves it open', async () => {
      render(<Combobox options={plans} aria-label="Plan" />);
      await userEvent.click(getInput());
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      await userEvent.click(getInput());
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      await userEvent.click(getInput());
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('stays closed on a click when disabled', async () => {
      render(<Combobox options={plans} aria-label="Plan" disabled />);
      await userEvent.click(getInput());
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('selects the shown label on a click, so typing replaces it', async () => {
      const user = userEvent.setup();
      render(<Combobox options={plans} aria-label="Plan" defaultValue="beta" />);
      await user.tab();
      await user.keyboard('{Escape}');
      await user.click(getInput());
      expect(getInput().selectionStart).toBe(0);
      expect(getInput().selectionEnd).toBe('Beta plan'.length);
      await user.keyboard('uni');
      expect(getInput()).toHaveValue('uni');
      expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
        'Unit plan',
        'Union plan',
      ]);
    });

    it('leaves a range the user selected in the label alone', () => {
      render(<Combobox options={plans} aria-label="Plan" defaultValue="beta" />);
      act(() => getInput().focus());
      getInput().setSelectionRange(1, 4);
      fireEvent.click(getInput());
      expect(getInput().selectionStart).toBe(1);
      expect(getInput().selectionEnd).toBe(4);
    });

    // jsdom places no caret, so the range stays where the test puts it. What
    // Chrome does after the click is in picker-checks/combobox-click-replaces.mjs.
    const pressAt = (x: number, upX = x, button = 0) => {
      fireEvent.mouseDown(getInput(), { button, clientX: x });
      const isDefaultKept = fireEvent.mouseUp(getInput(), { button, clientX: upX });
      if (button === 0) fireEvent.click(getInput());
      return { isDefaultKept };
    };
    const highlight = (start: number, end: number) => {
      render(<Combobox options={plans} aria-label="Plan" defaultValue="beta" />);
      act(() => getInput().focus());
      getInput().setSelectionRange(start, end);
    };
    const getRange = () => [getInput().selectionStart, getInput().selectionEnd];

    it('selects the whole label on a click inside a highlighted part of it', () => {
      highlight(1, 4);
      expect(pressAt(30)).toEqual({ isDefaultKept: false });
      expect(getRange()).toEqual([0, 'Beta plan'.length]);
    });

    it('leaves the highlighted part alone when the pointer was dragged', () => {
      highlight(1, 4);
      expect(pressAt(30, 60)).toEqual({ isDefaultKept: true });
      expect(getRange()).toEqual([1, 4]);
    });

    it.each([
      ['part of the label', 1, 4],
      ['the whole label', 0, 'Beta plan'.length],
    ])('leaves a secondary button over %s to the browser', (_, start, end) => {
      highlight(start, end);
      expect(pressAt(30, 30, 2)).toEqual({ isDefaultKept: true });
      expect(getRange()).toEqual([start, end]);
    });

    it('does not select a typed search on a click', async () => {
      render(<Combobox options={plans} aria-label="Plan" />);
      await userEvent.type(getInput(), 'uni');
      await userEvent.click(getInput());
      expect(getInput().selectionStart).toBe(getInput().selectionEnd);
    });

    it.each(['{ArrowDown}', '{ArrowUp}'])(
      'opens on the selected option on %s while its label is shown',
      async (key) => {
        render(<Combobox options={plans} aria-label="Plan" defaultValue="beta" />);
        await userEvent.tab();
        expectActive('Beta plan');
        await userEvent.keyboard('{Escape}');
        await userEvent.keyboard(key);
        expectActive('Beta plan');
      },
    );

    it('highlights the selected option when focused as it mounts', () => {
      function FocusedOnMount() {
        const ref = useRef<HTMLInputElement>(null);
        useLayoutEffect(() => ref.current?.focus(), []);
        return <Combobox ref={ref} options={plans} aria-label="Plan" defaultValue="beta" />;
      }
      render(<FocusedOnMount />);
      expectActive('Beta plan');
    });

    it('highlights the first option when the box is emptied', async () => {
      render(<Combobox options={plans} aria-label="Plan" defaultValue="beta" />);
      await userEvent.clear(getInput());
      expectActive('Alpha plan');
    });

    describe('when the options change while the list is open', () => {
      const [alpha, beta, unit, union] = plans as [
        ComboboxOption,
        ComboboxOption,
        ComboboxOption,
        ComboboxOption,
      ];
      const renderPlans = (options: ComboboxOption[], props?: Partial<ComboboxProps>) => {
        const plan = (current: ComboboxOption[]) => (
          <Combobox options={current} aria-label="Plan" {...props} />
        );
        const { rerender } = render(plan(options));
        return (next: ComboboxOption[]) => rerender(plan(next));
      };

      it.each([
        ['no options', []],
        ['other options', [alpha]],
      ])('highlights the selected option when it arrives after %s', async (_, before) => {
        const arrive = renderPlans(before, { value: 'unit' });
        await userEvent.click(getInput());
        arrive(plans);
        expectActive('Unit plan');
      });

      it('keeps the highlight the user moved on the same option', async () => {
        const onValueChange = vi.fn();
        const arrive = renderPlans([alpha, unit], { onValueChange });
        await userEvent.click(getInput());
        await userEvent.keyboard('{ArrowDown}');
        expectActive('Unit plan');
        arrive([alpha, beta, union, unit]);
        expectActive('Unit plan');
        arrive([unit]);
        expectActive('Unit plan');
        arrive([union, unit, alpha]);
        expectActive('Unit plan');
        await userEvent.keyboard('{Enter}');
        expect(onValueChange.mock.calls).toEqual([['unit']]);
      });

      it('keeps the option under the pointer, not the selected one', async () => {
        const arrive = renderPlans([alpha, beta], { defaultValue: 'alpha' });
        await userEvent.click(getInput());
        await userEvent.hover(screen.getByRole('option', { name: 'Beta plan' }));
        arrive([union, unit, alpha, beta]);
        expectActive('Beta plan');
      });

      it('keeps the last option that ArrowUp opened the list on', async () => {
        const arrive = renderPlans([alpha, beta]);
        await userEvent.click(getInput());
        await userEvent.keyboard('{Escape}{ArrowUp}');
        arrive([alpha, beta, unit]);
        expectActive('Beta plan');
      });

      it('goes back to the first option when the highlighted one is gone', async () => {
        const arrive = renderPlans([alpha, beta, unit]);
        await userEvent.click(getInput());
        await userEvent.keyboard('{ArrowDown}');
        arrive([alpha, unit, union]);
        expectActive('Alpha plan');
      });

      it('stays on the first match while the user types and has not moved it', async () => {
        const arrive = renderPlans([unit], { defaultValue: 'alpha' });
        await userEvent.type(getInput(), 'un', {
          initialSelectionStart: 0,
          initialSelectionEnd: getInput().value.length,
        });
        expectActive('Unit plan');
        arrive([union, unit]);
        expectActive('Union plan');
      });
    });

    it('scrolls the list to keep the highlighted option in view', async () => {
      // jsdom has no layout: 40px options in a list that shows 100px.
      const spies = [
        vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
          this: HTMLElement,
        ) {
          return Array.from(this.parentElement?.children ?? []).indexOf(this) * 40;
        }),
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40),
        vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100),
      ];
      try {
        render(<Combobox options={plans} aria-label="Plan" defaultValue="union" />);
        await userEvent.click(getInput());
        const listbox = screen.getByRole('listbox');
        expect(listbox.scrollTop).toBe(60);
        await userEvent.keyboard('{Home}');
        expect(listbox.scrollTop).toBe(0);
        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        expect(listbox.scrollTop).toBe(20);
      } finally {
        spies.forEach((spy) => spy.mockRestore());
      }
    });

    it('reveals the last option by the arrow keys when options are 44px high', async () => {
      // jsdom has no layout: 44px options, as at touch density, in a list that shows 100px.
      const spies = [
        vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
          this: HTMLElement,
        ) {
          return Array.from(this.parentElement?.children ?? []).indexOf(this) * 44;
        }),
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(44),
        vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(100),
      ];
      try {
        render(<Combobox options={repos} aria-label="Repos" />);
        await userEvent.click(screen.getByRole('combobox', { name: 'Repos' }));
        const listbox = screen.getByRole('listbox');
        expect(listbox.scrollTop).toBe(0);
        await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
        expect(screen.getByRole('option', { name: 'repo:shipit-graph' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
        // The four options are 176px high, of which the list shows the last 100.
        expect(listbox.scrollTop).toBe(76);
      } finally {
        spies.forEach((spy) => spy.mockRestore());
      }
    });
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  describe('size', () => {
    it.each(['sm', 'md', 'lg'] as const)('is as high as a Select at size %s', (size) => {
      render(
        <>
          <Select aria-label="Env" options={['A', 'B']} size={size} />
          <Combobox aria-label="Repos" options={repos} size={size} />
        </>,
      );
      const input = screen.getByRole('combobox', { name: 'Repos' });
      const height = heightClassOf(screen.getByRole('combobox', { name: 'Env' }));
      expect(height).toEqual([`h-[var(--field-h-${size})]`]);
      expect(heightClassOf(input)).toEqual(height);
      expect(input).toHaveClass(
        `px-[var(--field-px-${size})]`,
        `text-[length:var(--field-text-${size})]`,
        'rounded-[var(--field-radius)]',
        'pe-[32px]',
      );
      expect(input).not.toHaveClass('py-2');
      expect(input).not.toHaveClass('rounded-md');
      expect(input).not.toHaveClass('min-h-[var(--picker-min-h)]');
    });

    it('keeps its padding and takes a minimum height from the density without one', () => {
      render(<Combobox aria-label="Repos" options={repos} />);
      const input = screen.getByRole('combobox', { name: 'Repos' });
      expect(input).toHaveClass(
        'min-h-[var(--picker-min-h)]',
        'text-[length:var(--field-text-md)]',
        'rounded-md',
        'py-2',
        'ps-3',
        'pe-[32px]',
      );
      expect(heightClassOf(input)).toEqual([]);
    });
  });

  it('puts className on its outermost element, beside width', () => {
    const { container } = render(
      <Combobox aria-label="Repos" options={repos} className="static mt-4" width={300} />,
    );
    expect(container.firstElementChild).toHaveClass('static', 'mt-4');
    expect(container.firstElementChild).not.toHaveClass('relative');
    expect(container.firstElementChild).toHaveStyle({ width: '300px' });
  });

  it('gives an option the smallest tap height, its text centred in it', async () => {
    render(<Combobox aria-label="Repos" options={repos} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Repos' }));
    expect(screen.getByRole('option', { name: 'repo:shipit-web' })).toHaveClass(
      'min-h-[var(--tap-min)]',
      'flex',
      'flex-col',
      'justify-center',
    );
  });

  it('draws an arrow beside the input, hidden from assistive technology', async () => {
    const { container } = render(<Combobox options={repos} aria-label="Repos" />);
    const input = screen.getByRole('combobox', { name: 'Repos' });
    expect(input.parentElement?.querySelector('[aria-hidden="true"] svg')).toBeInTheDocument();
    expect(input).toHaveClass('ps-3', 'pe-[32px]');
    expect(await axe(container)).toHaveNoViolations();
  });

  // jsdom loads no Tailwind CSS: `peer-disabled` fades the arrow with the input.
  it('fades the arrow with a disabled input', () => {
    render(<Combobox options={repos} aria-label="Repos" disabled />);
    const input = screen.getByRole('combobox', { name: 'Repos' });
    expect(input).toHaveClass('peer', 'disabled:opacity-40');
    expect(
      input.parentElement?.querySelector('svg')?.closest('[aria-hidden="true"].absolute'),
    ).toHaveClass('peer-disabled:opacity-40');
  });

  it('Enter with the list open and no matches does not submit the enclosing form', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Combobox options={repos} aria-label="Repos" />
        <button type="submit">Save</button>
      </form>,
    );
    await userEvent.type(screen.getByRole('combobox'), 'zzz');
    expect(screen.getByText('No matches')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps its list closed when a dialog it opened gives focus back', async () => {
    function OpensDialog() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Combobox options={repos} aria-label="Repos" onValueChange={() => setOpen(true)} />
          <Dialog open={open} onOpenChange={setOpen} title="Confirm" />
        </>
      );
    }
    render(<OpensDialog />);
    const input = screen.getByRole('combobox', { name: 'Repos' });
    await userEvent.type(input, 'graph{Enter}');
    expect(screen.getByRole('dialog', { name: 'Confirm' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(input).toHaveFocus());
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});
