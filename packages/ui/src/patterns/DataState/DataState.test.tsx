import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState, type ReactElement, type RefObject } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Drawer } from '../../components/Dialog';
import { Radio, RadioGroup } from '../../components/Radio';
import { Rating } from '../../components/Rating';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Tab, Tabs, TabsContent, TabsList } from '../Tabs';

import { DataState, type DataStateProps } from './DataState';

const LOADING = 'Reading your world.';
const EMPTY = 'Nothing to show';

/**
 * Finds text drawn on screen, leaving out the visually hidden status region,
 * which can hold the same words.
 */
const shown = { ignore: '[role="status"], script, style' };

/** A small component, so a loading state and a child can share one type. */
function Panel({ label }: { label: string }) {
  return <div data-testid="panel">{label}</div>;
}

/**
 * Moves fake time on by `ms` and lets React apply what the timers set. The
 * status region takes its first message 100ms after it mounts.
 */
function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const noop = () => {};
const failure = new Error('The service catalogue did not answer.');

/** Content with one control in it. */
const services = (
  <section data-testid="content">
    <p>checkout-api</p>
    <button type="button">Open service</button>
  </section>
);

/** Content with nothing in it that takes focus. */
const plainServices = (
  <ul data-testid="content">
    <li>checkout-api</li>
  </ul>
);

/** A custom error state with its own control. */
const customError = (
  <div data-testid="custom-error">
    <p>The catalogue did not answer.</p>
    <button type="button">Try again</button>
  </div>
);

/** DataState on a page that has a control of its own before it. */
function Page({ children = services, ...props }: DataStateProps) {
  return (
    <>
      <button type="button">Outside</button>
      <DataState onRetry={noop} {...props}>
        {children}
      </DataState>
    </>
  );
}

/** DataState in an open Drawer, whose focus trap moves focus that falls to the page. */
function DrawerPage(props: DataStateProps) {
  return (
    <Drawer open title="Services">
      <DataState onRetry={noop} {...props}>
        {services}
      </DataState>
    </Drawer>
  );
}

const button = (name: string) => screen.getByRole('button', { name });

/** Moves focus to an element, as a click or Tab would. */
function focusOn(element: HTMLElement) {
  act(() => element.focus());
}

/**
 * Lets the microtasks queued by focus events run, as a browser runs them
 * before the next task (the response that ends a retry).
 */
async function flushMicrotasks() {
  await act(async () => {});
}

afterEach(() => vi.restoreAllMocks());

describe('DataState', () => {
  describe('what it shows', () => {
    it('with loading shows the default loading state and not the children', () => {
      render(
        <DataState loading>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with none of loading, error and empty shows the children and no state', () => {
      render(
        <DataState>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByText('Rows')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it('with an error and loading together shows the alert and no loading state', () => {
      render(
        <DataState error={new Error('x')} loading>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with an error and empty together shows the alert and no empty state', () => {
      render(<DataState error={new Error('x')} empty />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it.each([
      { name: 'false', error: false },
      { name: 'null', error: null },
      { name: 'undefined', error: undefined },
    ])('does not count error={$name} as an error', ({ error }) => {
      render(
        <DataState error={error}>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('Rows')).toBeInTheDocument();
    });

    it.each([
      { name: '"timeout"', error: 'timeout' },
      { name: 'an empty string', error: '' },
      { name: '0', error: 0 },
    ])('counts error={$name} as an error', ({ error }) => {
      render(
        <DataState error={error}>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with empty shows the default empty state with a "Nothing to show" heading', () => {
      render(
        <DataState empty>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('heading', { name: EMPTY })).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with loading and empty together shows the loading state and no empty state', () => {
      render(<DataState loading empty />);
      expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });
  });

  describe('a function child', () => {
    it('is called exactly once when the content shows', () => {
      const child = vi.fn(() => <p>Rows</p>);
      render(<DataState>{child}</DataState>);
      expect(child).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Rows')).toBeInTheDocument();
    });

    it.each<{ name: string; props: DataStateProps }>([
      { name: 'loading', props: { loading: true } },
      { name: 'error', props: { error: new Error('x') } },
      { name: 'empty', props: { empty: true } },
    ])('is not called in the $name state', ({ props }) => {
      const child = vi.fn(() => <p>Rows</p>);
      render(<DataState {...props}>{child}</DataState>);
      expect(child).not.toHaveBeenCalled();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    describe('while the status region gets ready', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      it('is not called again when the status region takes its text', () => {
        const child = vi.fn(() => <p>Rows</p>);
        const { rerender } = render(<DataState loading>{child}</DataState>);
        expect(child).not.toHaveBeenCalled();
        rerender(<DataState>{child}</DataState>);
        expect(child).toHaveBeenCalledTimes(1);
        advance(100);
        expect(child).toHaveBeenCalledTimes(1);
        expect(screen.getByText('Rows')).toBeInTheDocument();
      });
    });
  });

  describe('what it announces', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it.each<{ name: string; props: DataStateProps; message: string }>([
      { name: 'loading', props: { loading: true }, message: LOADING },
      { name: 'empty', props: { empty: true }, message: EMPTY },
      { name: 'error', props: { error: new Error('x') }, message: '' },
      { name: 'content', props: {}, message: '' },
    ])('in the $name state has one status region, holding "$message"', ({ props, message }) => {
      render(
        <DataState {...props}>
          <p>Rows</p>
        </DataState>,
      );
      advance(100);
      const regions = screen.getAllByRole('status');
      expect(regions).toHaveLength(1);
      expect(regions[0]!.textContent).toBe(message);
    });

    it('renders the status region empty on the server, with the loading state elsewhere', () => {
      const host = document.createElement('div');
      host.innerHTML = renderToString(<DataState loading />);
      const regions = host.querySelectorAll('[role="status"]');
      expect(regions).toHaveLength(1);
      expect(regions[0]!.textContent).toBe('');
      expect(host).toHaveTextContent(LOADING);
    });

    it('is in the page and empty straight after render, and takes its text 100ms later', () => {
      render(<DataState loading />);
      const region = screen.getByRole('status');
      expect(region).toBeInTheDocument();
      expect(region.textContent).toBe('');
      advance(99);
      expect(region.textContent).toBe('');
      advance(1);
      expect(region.textContent).toBe(LOADING);
    });

    it('once ready, takes each new text in the same render as the state change', () => {
      const { rerender } = render(<DataState loading />);
      advance(100);
      const region = screen.getByRole('status');
      expect(region.textContent).toBe(LOADING);
      rerender(<DataState empty />);
      expect(region.textContent).toBe(EMPTY);
      rerender(<DataState />);
      expect(region.textContent).toBe('');
      expect(vi.getTimerCount()).toBe(0);
    });

    it('clears its timer when unmounted before the delay ends', () => {
      const { unmount } = render(<DataState loading />);
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('is visually hidden', () => {
      render(<DataState loading />);
      expect(screen.getByRole('status')).toHaveStyle({ position: 'absolute' });
    });

    it('takes loadingLabel as the visible default and the announced text', () => {
      render(<DataState loading loadingLabel="Fetching deploys" />);
      advance(100);
      expect(screen.getByText('Fetching deploys', shown)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Fetching deploys');
      expect(screen.queryByText(LOADING)).toBeNull();
    });

    it('takes emptyLabel as the visible default and the announced text', () => {
      render(<DataState empty emptyLabel="No deploys yet" />);
      advance(100);
      expect(screen.getByRole('heading', { name: 'No deploys yet' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('No deploys yet');
      expect(screen.queryByText(EMPTY)).toBeNull();
    });

    it('announces loadingLabel when a custom loadingState is shown', () => {
      render(<DataState loading loadingState={<p>Custom loading</p>} />);
      advance(100);
      expect(screen.getByText('Custom loading')).toBeInTheDocument();
      expect(screen.getByRole('status').textContent).toBe(LOADING);
    });

    it('announces emptyLabel when a custom emptyState is shown', () => {
      render(<DataState empty emptyLabel="No orders" emptyState={<p>Custom empty</p>} />);
      advance(100);
      expect(screen.getByText('Custom empty')).toBeInTheDocument();
      expect(screen.getByRole('status').textContent).toBe('No orders');
    });

    it('keeps the same status element from loading to content', () => {
      const { rerender } = render(
        <DataState loading>
          <p>Rows</p>
        </DataState>,
      );
      advance(100);
      const before = screen.getByRole('status');
      expect(before).toHaveTextContent(LOADING);
      rerender(
        <DataState>
          <p>Rows</p>
        </DataState>,
      );
      advance(100);
      const after = screen.getByRole('status');
      expect(after).toBe(before);
      expect(after.textContent).toBe('');
    });

    it('clears the loading label from the status region 1,500ms after it appears, and keeps the visible label', () => {
      render(<DataState loading />);
      advance(100);
      const region = screen.getByRole('status');
      expect(region.textContent).toBe(LOADING);
      advance(1499);
      expect(region.textContent).toBe(LOADING);
      advance(1);
      expect(region.textContent).toBe('');
      expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
    });
  });

  it('keeps one DOM node when the loading state and the child are the same component', () => {
    const { rerender } = render(
      <DataState loading loadingState={<Panel label="loading" />}>
        <Panel label="ready" />
      </DataState>,
    );
    const before = screen.getByTestId('panel');
    expect(before).toHaveTextContent('loading');
    rerender(
      <DataState loadingState={<Panel label="loading" />}>
        <Panel label="ready" />
      </DataState>,
    );
    const after = screen.getByTestId('panel');
    expect(after).toBe(before);
    expect(after).toHaveTextContent('ready');
  });

  describe('retrying', () => {
    it('passes onRetry to the default error state', async () => {
      const onRetry = vi.fn();
      render(<DataState error={new Error('x')} onRetry={onRetry} />);
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('passes retrying to the default error state', () => {
      const { rerender } = render(<DataState error={new Error('x')} onRetry={() => {}} />);
      expect(screen.getByRole('button', { name: 'Retry' })).not.toHaveAttribute('aria-disabled');
      rerender(<DataState error={new Error('x')} onRetry={() => {}} retrying />);
      expect(screen.getByRole('button', { name: 'Retry' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('keeps focus on Retry while the same error is passed with loading and retrying', async () => {
      const error = new Error('x');
      const onRetry = vi.fn();
      const { rerender } = render(<DataState error={error} onRetry={onRetry} />);
      await userEvent.tab();
      const button = screen.getByRole('button', { name: 'Retry' });
      expect(button).toHaveFocus();
      rerender(<DataState error={error} loading retrying onRetry={onRetry} />);
      const after = screen.getByRole('button', { name: 'Retry' });
      expect(after).toBe(button);
      expect(after).toHaveFocus();
      expect(after).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('focus after the error state goes', () => {
    it('(a) moves focus from Retry to the first control of the content', () => {
      const { rerender } = render(<Page error={failure} />);
      focusOn(button('Retry'));
      rerender(<Page />);
      expect(button('Open service')).toHaveFocus();
    });

    it.each<{ name: string; errorState: DataStateProps['errorState'] }>([
      { name: 'an element', errorState: customError },
      { name: 'a function', errorState: () => customError },
    ])(
      '(a2) moves focus to the first control of the content from a custom error state given as $name',
      ({ errorState }) => {
        const { rerender } = render(<Page error={failure} errorState={errorState} />);
        focusOn(button('Try again'));
        rerender(<Page errorState={errorState} />);
        expect(button('Open service')).toHaveFocus();
      },
    );

    function WithTarget({ failed, focusable = true }: { failed: boolean; focusable?: boolean }) {
      const heading = useRef<HTMLHeadingElement>(null);
      return (
        <DataState error={failed ? failure : undefined} onRetry={noop} focusAfterRetry={heading}>
          <section>
            <button type="button">Open service</button>
            <h2 ref={heading} tabIndex={focusable ? -1 : undefined}>
              Services
            </h2>
          </section>
        </DataState>
      );
    }

    it('(b) moves focus to the element of focusAfterRetry', () => {
      const { rerender } = render(<WithTarget failed />);
      focusOn(button('Retry'));
      rerender(<WithTarget failed={false} />);
      expect(screen.getByRole('heading', { name: 'Services' })).toHaveFocus();
    });

    it('moves focus to the first control when the element of focusAfterRetry cannot take focus', () => {
      // A heading without `tabIndex` ignores `focus()`.
      const { rerender } = render(<WithTarget failed focusable={false} />);
      focusOn(button('Retry'));
      rerender(<WithTarget failed={false} focusable={false} />);
      expect(button('Open service')).toHaveFocus();
    });

    it.each<{ name: string; target: RefObject<HTMLElement | null> }>([
      { name: 'holds null', target: { current: null } },
      {
        name: 'holds an element that is not in the page',
        target: { current: document.createElement('button') },
      },
    ])('(b2) moves focus to the first control when focusAfterRetry $name', ({ target }) => {
      const { rerender } = render(<Page error={failure} focusAfterRetry={target} />);
      focusOn(button('Retry'));
      rerender(<Page focusAfterRetry={target} />);
      expect(button('Open service')).toHaveFocus();
    });

    it.each<{ name: string; hidden: ReactElement }>([
      {
        name: 'inside a hidden element',
        hidden: (
          <div hidden>
            <button type="button">Hidden</button>
          </div>
        ),
      },
      {
        name: 'inside an inert element',
        hidden: (
          <div inert>
            <button type="button">Hidden</button>
          </div>
        ),
      },
      {
        name: 'with display: none',
        hidden: (
          <button type="button" style={{ display: 'none' }}>
            Hidden
          </button>
        ),
      },
      {
        name: 'inside an element with display: none',
        hidden: (
          <div style={{ display: 'none' }}>
            <button type="button">Hidden</button>
          </div>
        ),
      },
      {
        name: 'with visibility: hidden',
        hidden: (
          <div style={{ visibility: 'hidden' }}>
            <button type="button">Hidden</button>
          </div>
        ),
      },
      {
        name: 'that is disabled',
        hidden: (
          <button type="button" disabled>
            Hidden
          </button>
        ),
      },
      { name: 'with tabindex -1', hidden: <span tabIndex={-1}>Hidden</span> },
    ])('looks past a control $name for the first control', ({ hidden }) => {
      const content = (
        <section>
          {hidden}
          <button type="button">Open service</button>
        </section>
      );
      const { rerender } = render(<Page error={failure}>{content}</Page>);
      focusOn(button('Retry'));
      rerender(<Page>{content}</Page>);
      expect(button('Open service')).toHaveFocus();
    });

    it('does not try a control disabled by its fieldset', () => {
      const content = (
        <section>
          <fieldset disabled>
            <legend>Filters</legend>
            <button type="button">Apply</button>
          </fieldset>
          <button type="button">Open service</button>
        </section>
      );
      const { rerender } = render(<Page error={failure}>{content}</Page>);
      focusOn(button('Retry'));
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      rerender(<Page>{content}</Page>);
      expect(button('Open service')).toHaveFocus();
      // Left out by the choice of target, not by a `focus()` that did nothing.
      expect(focus.mock.contexts).not.toContain(button('Apply'));
    });

    it('tries the next control when the first one does not take focus', () => {
      // Chrome does not focus what a closed `details` hides, though its styles
      // do not hide it; jsdom does, so here `focus()` ignores it as Chrome does.
      const focus = HTMLElement.prototype.focus;
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
        this: HTMLElement,
        options?: FocusOptions,
      ) {
        if (this.closest('details:not([open]) > :not(summary)')) return;
        focus.call(this, options);
      });
      const content = (
        <section>
          <details>
            <summary>Filters</summary>
            <button type="button">Apply</button>
          </details>
          <button type="button">Open service</button>
        </section>
      );
      const { rerender } = render(<Page error={failure}>{content}</Page>);
      focusOn(button('Retry'));
      rerender(<Page>{content}</Page>);
      expect(button('Open service')).toHaveFocus();
    });

    it('moves focus to the first control in document order, whatever its kind', () => {
      const content = (
        <section>
          <input aria-label="Owner" />
          <button type="button">Open service</button>
        </section>
      );
      const { rerender } = render(<Page error={failure}>{content}</Page>);
      focusOn(button('Retry'));
      rerender(<Page>{content}</Page>);
      expect(screen.getByRole('textbox', { name: 'Owner' })).toHaveFocus();
    });

    describe('in a roving group whose items have not yet taken their tab stop', () => {
      // A Radix group's items register in a layout effect whose update lands in
      // the next render, so when DataState decides, the group and every item
      // in it have tabindex -1.

      const visibleTo = (
        <RadioGroup value="admins" onValueChange={noop} aria-label="Visible to">
          <Radio value="team" label="Everyone on team" />
          <Radio value="admins" label="Admins only" />
        </RadioGroup>
      );

      /** Shows the error, focuses Retry and shows `content` in its place. */
      function retryInto(content: ReactElement) {
        const { rerender } = render(<Page error={failure}>{content}</Page>);
        focusOn(button('Retry'));
        rerender(<Page>{content}</Page>);
      }

      it('moves focus to the checked radio of a RadioGroup that is the whole content', () => {
        retryInto(visibleTo);
        expect(screen.getByRole('radio', { name: 'Admins only' })).toHaveFocus();
      });

      it('moves focus to the selected segment of a SegmentedControl that is the whole content', () => {
        retryInto(
          <SegmentedControl
            aria-label="View"
            value="grid"
            onValueChange={noop}
            options={[
              { value: 'list', label: 'List' },
              { value: 'grid', label: 'Grid' },
            ]}
          />,
        );
        expect(screen.getByRole('radio', { name: 'Grid' })).toHaveFocus();
      });

      it('moves focus to the active tab of Tabs', () => {
        retryInto(
          <Tabs defaultValue="owners">
            <TabsList aria-label="Views">
              <Tab value="services">Services</Tab>
              <Tab value="owners">Owners</Tab>
            </TabsList>
            <TabsContent value="services">All services</TabsContent>
            <TabsContent value="owners">All owners</TabsContent>
          </Tabs>,
        );
        expect(screen.getByRole('tab', { name: 'Owners' })).toHaveFocus();
      });

      it('moves focus to a RadioGroup that comes before a button, not to the button', () => {
        retryInto(
          <section>
            {visibleTo}
            <button type="button">Open service</button>
          </section>,
        );
        expect(screen.getByRole('radio', { name: 'Admins only' })).toHaveFocus();
        expect(button('Open service')).not.toHaveFocus();
      });
    });

    it('moves focus to the tab stop of a roving group that starts the content, not its first item', () => {
      const content = (
        <section>
          <Rating value={3} onValueChange={noop} aria-label="Score" />
          <button type="button">Open service</button>
        </section>
      );
      const { rerender } = render(<Page error={failure}>{content}</Page>);
      focusOn(button('Retry'));
      rerender(<Page>{content}</Page>);
      expect(screen.getByRole('radio', { name: '1 star' })).toHaveAttribute('tabindex', '-1');
      const checked = screen.getByRole('radio', { name: '3 stars' });
      expect(checked).toHaveAttribute('tabindex', '0');
      expect(checked).toHaveFocus();
    });

    it('(d) leaves focus on a control outside that the user moved to before the error went', () => {
      const { rerender } = render(<Page error={failure} />);
      focusOn(button('Retry'));
      focusOn(button('Outside'));
      rerender(<Page />);
      expect(button('Outside')).toHaveFocus();
    });

    it('(d2) does not move focus that left Retry for the page before the error went', async () => {
      const { rerender } = render(<Page error={failure} />);
      const retry = button('Retry');
      focusOn(retry);
      act(() => retry.blur());
      await flushMicrotasks();
      rerender(<Page />);
      expect(document.body).toHaveFocus();
    });

    it('(e) does not move focus on a first load from loading to content', () => {
      const { rerender } = render(<Page loading />);
      rerender(<Page />);
      expect(document.body).toHaveFocus();
    });

    it('(f) moves focus to the content after the error, then loading, then the content', async () => {
      const { rerender } = render(<Page error={failure} />);
      focusOn(button('Retry'));
      rerender(<Page loading />);
      await flushMicrotasks();
      rerender(<Page />);
      expect(button('Open service')).toHaveFocus();
    });

    it('(f2) leaves focus on a control outside that the user moved to while loading', async () => {
      const { rerender } = render(<Page error={failure} />);
      focusOn(button('Retry'));
      rerender(<Page loading />);
      await flushMicrotasks();
      focusOn(button('Outside'));
      rerender(<Page />);
      expect(button('Outside')).toHaveFocus();
    });

    it('drops a waiting move when the error shows again', async () => {
      const { rerender } = render(<Page error={failure} />);
      focusOn(button('Retry'));
      rerender(<Page loading />);
      await flushMicrotasks();
      rerender(<Page error={failure} />);
      rerender(<Page />);
      expect(document.body).toHaveFocus();
    });

    it('(g2) moves focus to the first control of an empty state', () => {
      const emptyState = (
        <div>
          <p>No services yet</p>
          <button type="button">Add a service</button>
        </div>
      );
      const { rerender } = render(<Page error={failure} emptyState={emptyState} />);
      focusOn(button('Retry'));
      rerender(<Page empty emptyState={emptyState} />);
      expect(button('Add a service')).toHaveFocus();
    });

    describe('with fake timers', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      it.each<{ name: string; props: DataStateProps; message: string }>([
        { name: 'the default loadedLabel', props: {}, message: 'Loaded.' },
        {
          name: 'a given loadedLabel',
          props: { loadedLabel: 'Services loaded.' },
          message: 'Services loaded.',
        },
      ])(
        '(c) announces $name when the content has nothing to focus, and clears it 1,500ms later',
        ({ props, message }) => {
          const { rerender } = render(
            <Page error={failure} {...props}>
              {plainServices}
            </Page>,
          );
          advance(100);
          focusOn(button('Retry'));
          rerender(<Page {...props}>{plainServices}</Page>);
          expect(document.body).toHaveFocus();
          const region = screen.getByRole('status');
          expect(region.textContent).toBe(message);
          advance(1500);
          expect(region.textContent).toBe('');
        },
      );

      it.each<{ name: string; between: DataStateProps; message: string }>([
        { name: 'loading', between: { loading: true }, message: LOADING },
        { name: 'empty', between: { empty: true }, message: EMPTY },
      ])(
        '(c2) does not announce loadedLabel again for content after $name',
        ({ between, message }) => {
          const { rerender } = render(<Page error={failure}>{plainServices}</Page>);
          advance(100);
          focusOn(button('Retry'));
          rerender(<Page>{plainServices}</Page>);
          const region = screen.getByRole('status');
          expect(region.textContent).toBe('Loaded.');
          rerender(<Page {...between}>{plainServices}</Page>);
          expect(region.textContent).toBe(message);
          rerender(<Page>{plainServices}</Page>);
          expect(region.textContent).toBe('');
        },
      );

      it('announces loadedLabel when every control of the content is disabled by its fieldset', () => {
        const content = (
          <fieldset disabled>
            <legend>Filters</legend>
            <button type="button">Apply</button>
            <input aria-label="Owner" />
          </fieldset>
        );
        const { rerender } = render(<Page error={failure}>{content}</Page>);
        advance(100);
        focusOn(button('Retry'));
        rerender(<Page>{content}</Page>);
        expect(document.body).toHaveFocus();
        expect(screen.getByRole('status').textContent).toBe('Loaded.');
      });

      it('(g) leaves focus alone on an empty state with nothing to focus, and announces emptyLabel', () => {
        const { rerender } = render(<Page error={failure} />);
        advance(100);
        focusOn(button('Retry'));
        rerender(<Page empty />);
        expect(document.body).toHaveFocus();
        expect(screen.getByRole('status').textContent).toBe(EMPTY);
      });
    });

    describe('in a Drawer', () => {
      function RetryInDrawer() {
        const [error, setError] = useState<unknown>(failure);
        return (
          <Drawer open title="Services">
            <DataState
              error={error}
              // The response arrives in a later task, outside act, as in a browser.
              onRetry={() => {
                setTimeout(() => setError(null), 0);
              }}
            >
              {services}
            </DataState>
          </Drawer>
        );
      }

      it('(h) moves focus to the content when the error goes outside act', async () => {
        render(<RetryInDrawer />);
        const retry = button('Retry');
        focusOn(retry);
        act(() => retry.click());
        await waitFor(() => expect(button('Open service')).toHaveFocus());
      });

      it('(h2) moves focus to the content after the error, then loading, then the content', async () => {
        const { rerender } = render(<DrawerPage error={failure} />);
        focusOn(button('Retry'));
        rerender(<DrawerPage loading />);
        // The drawer's focus trap has moved the focus that fell to the page to
        // the drawer itself.
        await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());
        rerender(<DrawerPage />);
        expect(button('Open service')).toHaveFocus();
      });
    });

    describe('when the browser reports the removal of the focused element', () => {
      // Chrome fires a bubbling `focusout` with no `relatedTarget` on the
      // focused element when it is removed, while it is still in the page and
      // after focus has already gone to the body; jsdom fires none.
      const removeChild = Node.prototype.removeChild;

      /** Moves focus from `element` to the body without the events jsdom's `blur()` fires. */
      function blurSilently(element: HTMLElement) {
        const swallow = (event: Event) => event.stopImmediatePropagation();
        window.addEventListener('blur', swallow, true);
        window.addEventListener('focusout', swallow, true);
        element.blur();
        window.removeEventListener('blur', swallow, true);
        window.removeEventListener('focusout', swallow, true);
      }

      beforeEach(() => {
        Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
          const active = document.activeElement;
          if (active instanceof HTMLElement && active !== document.body && child.contains(active)) {
            blurSilently(active);
            // As in Chrome, focus is on the body when the event fires.
            expect(document.activeElement).toBe(document.body);
            active.dispatchEvent(
              new FocusEvent('focusout', { bubbles: true, relatedTarget: null }),
            );
          }
          return removeChild.call(this, child) as T;
        };
      });
      afterEach(() => {
        Node.prototype.removeChild = removeChild;
      });

      it('(k) still moves focus from Retry to the content (a)', () => {
        const { rerender } = render(<Page error={failure} />);
        focusOn(button('Retry'));
        rerender(<Page />);
        expect(button('Open service')).toHaveFocus();
      });

      it.each<{ name: string; errorState: DataStateProps['errorState'] }>([
        { name: 'an element', errorState: customError },
        { name: 'a function', errorState: () => customError },
      ])(
        '(k) still moves focus to the content from a custom error state given as $name (a2)',
        ({ errorState }) => {
          const { rerender } = render(<Page error={failure} errorState={errorState} />);
          focusOn(button('Try again'));
          rerender(<Page errorState={errorState} />);
          expect(button('Open service')).toHaveFocus();
        },
      );

      it('(k) still moves focus to the content after the error, then loading (f)', async () => {
        const { rerender } = render(<Page error={failure} />);
        focusOn(button('Retry'));
        rerender(<Page loading />);
        await flushMicrotasks();
        rerender(<Page />);
        expect(button('Open service')).toHaveFocus();
      });

      it('(k) still moves focus into a custom error state remounted for a new failure', async () => {
        const { rerender } = render(<Page error={new Error('first')} errorState={customError} />);
        focusOn(button('Try again'));
        rerender(<Page error={new Error('second')} errorState={customError} />);
        expect(button('Try again')).toHaveFocus();
        await flushMicrotasks();
        rerender(<Page errorState={customError} />);
        expect(button('Open service')).toHaveFocus();
      });
    });

    describe('what it adds to the page', () => {
      function Row(props: DataStateProps) {
        return (
          <>
            <button type="button">Outside</button>
            <div data-testid="row">
              <span>first</span>
              <DataState onRetry={noop} {...props}>
                {services}
              </DataState>
              <span>last</span>
            </div>
          </>
        );
      }

      /** Checks that the row holds first, the status span, `state` and last. */
      function expectSettled(state: HTMLElement) {
        const children = Array.from(screen.getByTestId('row').children);
        expect(children).toHaveLength(4);
        expect(children[0]).toHaveTextContent('first');
        expect(children[1]).toHaveAttribute('role', 'status');
        expect(children[2]).toContainElement(state);
        expect(children[3]).toHaveTextContent('last');
        expect(document.querySelector('[data-data-state-end]')).toBeNull();
      }

      /** Checks that a hidden end marker follows the error state. */
      function expectErrorWithMarker() {
        const children = Array.from(screen.getByTestId('row').children);
        expect(children).toHaveLength(5);
        expect(children[1]).toHaveAttribute('role', 'status');
        expect(children[2]).toContainElement(screen.getByRole('alert'));
        expect(children[3]).toHaveAttribute('data-data-state-end', '');
        expect(children[3]).toHaveAttribute('hidden');
        expect(children[4]).toHaveTextContent('last');
      }

      const content = () => screen.getByTestId('content');
      const emptyHeading = () => screen.getByRole('heading', { name: EMPTY });

      it.each<{
        name: string;
        focus: string;
        steps: ReadonlyArray<DataStateProps>;
        state: () => HTMLElement;
      }>([
        { name: 'error → content, focus on Retry', focus: 'Retry', steps: [{}], state: content },
        { name: 'error → content, focus elsewhere', focus: 'Outside', steps: [{}], state: content },
        { name: 'error → empty', focus: 'Retry', steps: [{ empty: true }], state: emptyHeading },
        {
          name: 'error → loading → content',
          focus: 'Retry',
          steps: [{ loading: true }, {}],
          state: content,
        },
        {
          name: 'error → content → error → content',
          focus: 'Retry',
          steps: [{}, { error: failure }, {}],
          state: content,
        },
      ])('(i) $name leaves only the status span and the state', async ({ focus, steps, state }) => {
        const { rerender } = render(<Row error={failure} />);
        expectErrorWithMarker();
        focusOn(button(focus));
        for (const step of steps) {
          rerender(<Row {...step} />);
          if (step.error) expectErrorWithMarker();
          await flushMicrotasks();
        }
        expectSettled(state());
      });
    });
  });

  describe('a retry that fails again', () => {
    it('announces the default error state again and keeps focus on Retry', () => {
      const { rerender } = render(<Page error={new Error('first')} />);
      const retry = button('Retry');
      focusOn(retry);
      const alert = screen.getByRole('alert');
      rerender(<Page error={new Error('second')} />);
      expect(screen.getByRole('alert')).not.toBe(alert);
      expect(button('Retry')).toBe(retry);
      expect(retry).toHaveFocus();
    });

    it('keeps the alert while the same error is passed again', () => {
      const { rerender } = render(<Page error={failure} />);
      const alert = screen.getByRole('alert');
      rerender(<Page error={failure} retrying />);
      rerender(<Page error={failure} />);
      expect(screen.getByRole('alert')).toBe(alert);
    });

    it('remounts a custom error state and moves focus to its first control', () => {
      const { rerender } = render(<Page error={new Error('first')} errorState={customError} />);
      const before = screen.getByTestId('custom-error');
      focusOn(button('Try again'));
      rerender(<Page error={new Error('second')} errorState={customError} />);
      expect(screen.getByTestId('custom-error')).not.toBe(before);
      expect(button('Try again')).toHaveFocus();
    });
  });

  describe('slots', () => {
    it('shows loadingState in place of the default loading state', () => {
      render(<DataState loading loadingState={<p>Custom loading</p>} />);
      expect(screen.getByText('Custom loading')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
    });

    it('shows emptyState in place of the default empty state', () => {
      render(<DataState empty emptyState={<p>Custom empty</p>} />);
      expect(screen.getByText('Custom empty')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it('shows errorState in place of the default error state', () => {
      render(<DataState error={new Error('x')} errorState={<p>Custom error</p>} />);
      expect(screen.getByText('Custom error')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('calls a function errorState with the error', () => {
      const error = new Error('The catalogue timed out');
      const errorState = vi.fn((e: unknown) => <p>{(e as Error).message}</p>);
      render(<DataState error={error} errorState={errorState} />);
      expect(errorState).toHaveBeenCalledWith(error);
      expect(screen.getByText('The catalogue timed out')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    describe('given null', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      it('loadingState={null} shows no loading state and still announces loadingLabel', () => {
        const { rerender } = render(
          <DataState loading loadingState={null}>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.queryByText(LOADING, shown)).toBeNull();
        expect(screen.queryByText('Rows')).toBeNull();
        advance(100);
        expect(screen.getByRole('status').textContent).toBe(LOADING);
        // Left out, the default shows.
        rerender(
          <DataState loading>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
      });

      it('emptyState={null} shows no empty state and still announces emptyLabel', () => {
        const { rerender } = render(
          <DataState empty emptyState={null}>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.queryByRole('heading')).toBeNull();
        expect(screen.queryByText('Rows')).toBeNull();
        advance(100);
        expect(screen.getByRole('status').textContent).toBe(EMPTY);
        // Left out, the default shows.
        rerender(
          <DataState empty>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.getByRole('heading', { name: EMPTY })).toBeInTheDocument();
      });

      it('errorState={null} shows no error state', () => {
        const error = new Error('x');
        const { rerender } = render(
          <DataState error={error} errorState={null}>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByText('Rows')).toBeNull();
        // Left out, the default shows.
        rerender(
          <DataState error={error}>
            <p>Rows</p>
          </DataState>,
        );
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });
  });

  describe('the words of the default error state', () => {
    const words = {
      errorTitle: "We couldn't load your services.",
      errorDescription: 'The service catalogue did not answer.',
      errorReference: 'req_123',
      errorTitleAs: 'h2',
    } as const;

    it('shows the title, the description and the reference in its alert, at the given level', () => {
      render(<DataState error={failure} {...words} />);
      const alert = screen.getByRole('alert');
      expect(
        within(alert).getByRole('heading', { level: 2, name: words.errorTitle }),
      ).toBeInTheDocument();
      expect(alert).toHaveTextContent(words.errorDescription);
      expect(alert).toHaveTextContent('Reference: req_123');
    });

    it('left out, keeps the default title and level, with no description or reference', () => {
      render(<DataState error={failure} errorTitle={undefined} />);
      const alert = screen.getByRole('alert');
      expect(
        within(alert).getByRole('heading', { level: 3, name: 'We lost the thread.' }),
      ).toBeInTheDocument();
      expect(alert).toHaveTextContent(/^We lost the thread\.$/);
    });

    it('does nothing with a custom errorState', () => {
      render(<DataState error={failure} errorState={customError} {...words} />);
      expect(screen.getByTestId('custom-error')).toBeInTheDocument();
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.queryByText(words.errorDescription)).toBeNull();
      expect(screen.queryByText(words.errorReference)).toBeNull();
    });
  });

  it('adds no element between its parent and the content other than the status span', () => {
    render(
      <div data-testid="row">
        <span>first</span>
        <DataState>
          <span>middle</span>
        </DataState>
        <span>last</span>
      </div>,
    );
    const row = screen.getByTestId('row');
    const children = Array.from(row.children);
    expect(children).toHaveLength(4);
    expect(children[0]).toHaveTextContent('first');
    expect(children[1]!.tagName).toBe('SPAN');
    expect(children[1]).toHaveAttribute('role', 'status');
    expect(children[2]).toHaveTextContent('middle');
    expect(screen.getByText('middle').parentElement).toBe(row);
    expect(children[3]).toHaveTextContent('last');
  });

  it.each<{ name: string; props: DataStateProps }>([
    { name: 'loading', props: { loading: true } },
    { name: 'error', props: { error: new Error('x'), onRetry: () => {} } },
    { name: 'empty', props: { empty: true } },
    { name: 'content', props: {} },
  ])('has no a11y violations in the $name state', async ({ props }) => {
    const { container } = render(
      <DataState {...props}>
        <p>Rows</p>
      </DataState>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
