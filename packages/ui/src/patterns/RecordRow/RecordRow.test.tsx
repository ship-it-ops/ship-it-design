import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, type MouseEventHandler } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { DataTable } from '../DataTable';
import { RecordCard } from '../RecordCard';

import { RecordRow } from './RecordRow';

const RING_CLASSES = [
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-[3px]',
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-inset',
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-focus-ring',
];

/**
 * The outline forced colours draw in place of the ring, which is a box-shadow
 * they remove, drawn inside the row so its list does not clip it.
 */
const FORCED_COLORS_OUTLINE_CLASSES = [
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:outline-hidden',
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:-outline-offset-2',
];

/** The bar at the start of a current row, which marks it without relying on colour. */
const CURRENT_BAR_CLASSES = [
  'before:absolute',
  'before:inset-y-0',
  'before:start-0',
  'before:w-[3px]',
  'before:bg-accent',
  "before:content-['']",
  'forced-colors:before:bg-[CanvasText]',
];

/** Records the address of every link followed. */
const navigate = vi.fn<(href: string) => void>();

/** A router link that records the navigation and, like a router, stops the page load. */
const RecordingLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function RecordingLink(
  { href, onClick, children, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

// Type-level checks, never called: `href` and `onClick` each accept a value
// that may be `undefined`, and the two together are a type error. `typecheck`
// fails if the expected error stops happening.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function controlPropsTypes(x: unknown, y: unknown) {
  const maybeLink = <RecordRow title="payment-webhook-v2" href={x as string | undefined} />;
  const maybeButton = (
    <RecordRow
      title="payment-webhook-v2"
      onClick={y as MouseEventHandler<HTMLButtonElement> | undefined}
    />
  );
  // @ts-expect-error `href` and `onClick` are exclusive.
  const both = <RecordRow title="payment-webhook-v2" href="/s/1" onClick={() => {}} />;
  // @ts-expect-error A row has no body, so it takes no children.
  const withChildren = <RecordRow title="payment-webhook-v2">Ledger</RecordRow>;
  return [maybeLink, maybeButton, both, withChildren];
}

function root(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('[data-record]');
  if (!element) throw new Error('RecordRow root not found');
  return element;
}

function textBlock(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('[data-record-head]');
  if (!element) throw new Error('RecordRow text block not found');
  return element;
}

afterEach(() => {
  navigate.mockClear();
  vi.restoreAllMocks();
});

describe('RecordRow', () => {
  describe('title', () => {
    it('is not a heading by default', () => {
      render(<RecordRow title="payment-webhook-v2" />);
      expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
      expect(screen.queryByRole('heading')).toBeNull();
    });

    it('is a heading of the level titleAs gives', () => {
      render(<RecordRow title="payment-webhook-v2" titleAs="h3" />);
      expect(screen.getByRole('heading', { level: 3, name: 'payment-webhook-v2' })).toHaveProperty(
        'tagName',
        'H3',
      );
    });

    it.each([
      ['without titleAs', {}],
      ['with titleAs="h3"', { titleAs: 'h3' }],
    ] as const)('keeps the body typeface, not the heading one, %s', (_, props) => {
      const { container } = render(<RecordRow title="payment-webhook-v2" {...props} />);
      const title = textBlock(container).firstElementChild!;
      expect(title).toHaveTextContent('payment-webhook-v2');
      expect(title).toHaveClass('font-sans');
      expect(title).not.toHaveClass('font-heading');
    });

    it('truncates in the element that holds it', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" href="/s/1" />);
      const title = textBlock(container).firstElementChild!;
      expect(title).toContainElement(screen.getByRole('link', { name: 'payment-webhook-v2' }));
      expect(title).toHaveClass('truncate');
    });

    it('lets the title take the lines titleLines gives', () => {
      const { container, rerender } = render(
        <RecordRow title="payment-webhook-v2" onClick={() => {}} titleLines={3} />,
      );
      expect(textBlock(container).firstElementChild).toHaveClass('line-clamp-3');
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveClass(
        'line-clamp-3',
      );
      rerender(<RecordRow title="payment-webhook-v2" onClick={() => {}} titleLines="all" />);
      expect(textBlock(container).firstElementChild!.className).not.toMatch(/truncate|line-clamp/);
    });
  });

  describe('parts', () => {
    it('renders each part it is given', () => {
      const { container } = render(
        <RecordRow
          title="payment-webhook-v2"
          subtitle="Payments team"
          media={<span>PW</span>}
          status={<span>Healthy</span>}
          meta="2 hours ago"
          actions={<button type="button">Restart</button>}
        />,
      );
      expect(screen.getByText('Payments team')).toBeInTheDocument();
      expect(screen.getByText('PW')).toBeInTheDocument();
      expect(screen.getByText('Healthy')).toBeInTheDocument();
      expect(screen.getByText('2 hours ago')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Restart' })).toBeInTheDocument();
      // Root: media, text block, status, meta, actions.
      const children = Array.from(root(container).children);
      expect(children).toHaveLength(5);
      expect(children[0]).toHaveTextContent('PW');
      expect(children[1]).toBe(textBlock(container));
      expect(children[2]).toHaveTextContent('Healthy');
      expect(children[3]).toHaveTextContent('2 hours ago');
      expect(children[4]).toHaveTextContent('Restart');
    });

    it('renders none of the wrappers of the parts it is not given', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" />);
      // Root: the text block alone, holding the title alone.
      expect(root(container).children).toHaveLength(1);
      expect(textBlock(container).children).toHaveLength(1);
    });

    it('puts the subtitle in the text block under the title', () => {
      const { container } = render(
        <RecordRow title="payment-webhook-v2" subtitle="Payments team" />,
      );
      const block = textBlock(container);
      expect(block.children).toHaveLength(2);
      expect(block.firstElementChild).toHaveTextContent('payment-webhook-v2');
      expect(block.lastElementChild).toHaveTextContent('Payments team');
    });
  });

  describe('wrap', () => {
    const parts = {
      title: 'payment-webhook-v2',
      media: <span>PW</span>,
      status: <span>Healthy</span>,
      meta: '2 hours ago',
      actions: <button type="button">Restart</button>,
    };

    it('lets the trailing parts drop to another line, with the actions kept at the end', () => {
      const { container } = render(<RecordRow {...parts} wrap />);
      const [media, text, status, meta, actions] = Array.from(root(container).children);
      expect(root(container)).toHaveClass('flex', 'flex-wrap');
      expect(media).toHaveClass('shrink-0');
      expect(text).toBe(textBlock(container));
      expect(text).toHaveClass('min-w-0', 'grow', 'basis-[8rem]');
      expect(text).not.toHaveClass('flex-1');
      expect(status).toHaveClass('min-w-0', 'max-w-full');
      expect(status).not.toHaveClass('shrink-0');
      expect(meta).toHaveClass('shrink-0');
      expect(actions).toHaveClass('ms-auto', 'max-w-full', 'flex-wrap');
    });

    // jsdom has no layout, so this pins the classes that keep the text inside.
    it('keeps a long meta text inside the row, breaking a word that does not fit', () => {
      render(<RecordRow {...parts} wrap />);
      expect(screen.getByText('2 hours ago')).toHaveClass('max-w-full', 'break-words');
    });

    it('keeps every part on one line without it', () => {
      const { container } = render(<RecordRow {...parts} />);
      const [, text, status, meta, actions] = Array.from(root(container).children);
      expect(root(container)).not.toHaveClass('flex-wrap');
      expect(text).toHaveAttribute('class', 'min-w-0 flex-1');
      expect(status).toHaveAttribute('class', 'shrink-0');
      expect(meta).toHaveAttribute('class', 'text-text-dim text-caption shrink-0');
      expect(actions).toHaveAttribute('class', 'flex shrink-0 gap-1');
    });
  });

  describe('with href', () => {
    function renderLinked(onRestart = vi.fn()) {
      render(
        <LinkProvider component={RecordingLink}>
          <RecordRow
            title="payment-webhook-v2"
            href="/s/1"
            subtitle="Payments team"
            actions={
              <button type="button" onClick={onRestart}>
                Restart
              </button>
            }
          />
        </LinkProvider>,
      );
      return onRestart;
    }

    it('has exactly one link, named by the title', () => {
      renderLinked();
      const links = screen.getAllByRole('link');
      expect(links).toHaveLength(1);
      expect(links[0]).toHaveAccessibleName('payment-webhook-v2');
      expect(links[0]).toHaveAttribute('href', '/s/1');
    });

    it('follows the link once when the subtitle is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByText('Payments team'));
      expect(navigate.mock.calls).toEqual([['/s/1']]);
    });

    it('focuses the link when the subtitle is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByText('Payments team'));
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveFocus();
    });

    it("follows the link once when the row's own padding is clicked", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <LinkProvider component={RecordingLink}>
          <RecordRow title="payment-webhook-v2" href="/s/1" />
        </LinkProvider>,
      );
      await user.click(root(container));
      expect(navigate.mock.calls).toEqual([['/s/1']]);
    });

    it("calls an action's handler and does not follow the link when the action is clicked", async () => {
      const user = userEvent.setup();
      const onRestart = renderLinked();
      await user.click(screen.getByRole('button', { name: 'Restart' }));
      expect(onRestart).toHaveBeenCalledTimes(1);
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('with onClick', () => {
    function renderClickable() {
      const onOpen = vi.fn();
      const onRestart = vi.fn();
      render(
        <RecordRow
          title="payment-webhook-v2"
          onClick={onOpen}
          subtitle="Payments team"
          actions={
            <button type="button" onClick={onRestart}>
              Restart
            </button>
          }
        />,
      );
      return { onOpen, onRestart };
    }

    it('has exactly one button named by the title, besides the actions', () => {
      renderClickable();
      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(2);
      expect(buttons[0]).toHaveAccessibleName('payment-webhook-v2');
      expect(buttons[1]).toHaveAccessibleName('Restart');
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('calls onClick once when the title is clicked', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderClickable();
      await user.click(screen.getByRole('button', { name: 'payment-webhook-v2' }));
      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('calls onClick once when the subtitle is clicked', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderClickable();
      await user.click(screen.getByText('Payments team'));
      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('has focus on its button when onClick runs, for a click on the subtitle', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderClickable();
      const button = screen.getByRole('button', { name: 'payment-webhook-v2' });
      const focusedOnClick: Array<Element | null> = [];
      onOpen.mockImplementation(() => focusedOnClick.push(document.activeElement));
      await user.click(screen.getByText('Payments team'));
      expect(focusedOnClick).toEqual([button]);
      expect(button).toHaveFocus();
    });

    it('does not call onClick when an action is clicked', async () => {
      const user = userEvent.setup();
      const { onOpen, onRestart } = renderClickable();
      await user.click(screen.getByRole('button', { name: 'Restart' }));
      expect(onRestart).toHaveBeenCalledTimes(1);
      expect(onOpen).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Restart' })).toHaveFocus();
    });
  });

  describe('with neither href nor onClick', () => {
    it('has no link and no button other than the actions, and a click on the row does nothing', async () => {
      const user = userEvent.setup();
      const onRestart = vi.fn();
      const { container } = render(
        <LinkProvider component={RecordingLink}>
          <RecordRow
            title="payment-webhook-v2"
            subtitle="Payments team"
            actions={
              <button type="button" onClick={onRestart}>
                Restart
              </button>
            }
          />
        </LinkProvider>,
      );
      expect(screen.queryByRole('link')).toBeNull();
      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAccessibleName('Restart');
      expect(root(container)).not.toHaveClass('cursor-pointer');
      await user.click(screen.getByText('Payments team'));
      await user.click(screen.getByText('payment-webhook-v2'));
      expect(onRestart).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('pointer cursor, hover and focus ring', () => {
    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)('are on a row with %s', (_, props) => {
      const { container } = render(<RecordRow title="payment-webhook-v2" {...props} />);
      expect(root(container)).toHaveClass('cursor-pointer', 'hover:bg-panel-2', ...RING_CLASSES);
    });

    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)('has the forced-colours outline, drawn inside, on a row with %s', (_, props) => {
      const { container } = render(<RecordRow title="payment-webhook-v2" {...props} />);
      expect(root(container)).toHaveClass(...FORCED_COLORS_OUTLINE_CLASSES);
    });

    it('are not on a row without a control', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveClass('cursor-pointer');
      expect(root(container)).not.toHaveClass('hover:bg-panel-2');
      expect(root(container).className).not.toMatch(/ring/);
      for (const name of FORCED_COLORS_OUTLINE_CLASSES) {
        expect(root(container)).not.toHaveClass(name);
      }
    });
  });

  describe('data-interactive', () => {
    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)(
      'is on the root of a row with %s, so a container around it leaves its clicks alone',
      (_, props) => {
        const { container } = render(<RecordRow title="payment-webhook-v2" {...props} />);
        expect(root(container)).toHaveAttribute('data-interactive', '');
      },
    );

    it('is not on the root of a row without a control', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveAttribute('data-interactive');
    });
  });

  describe('current', () => {
    it('gives the link aria-current="page" and leaves it off the root', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" href="/s/1" current />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(root(container)).not.toHaveAttribute('aria-current');
    });

    it('gives the button aria-current="true"', () => {
      render(<RecordRow title="payment-webhook-v2" onClick={() => {}} current />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    it('gives the root aria-current="true" on a row with no control', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" current />);
      expect(root(container)).toHaveAttribute('aria-current', 'true');
    });

    it('gives the root the selected background in place of the hover one', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" href="/s/1" current />);
      expect(root(container)).toHaveClass('bg-accent-dim/50');
      expect(root(container)).not.toHaveClass('hover:bg-panel-2');
    });

    it('gives a row with no control the selected background', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" current />);
      expect(root(container)).toHaveClass('bg-accent-dim/50');
    });

    it('leaves aria-current and the selected background off without it', () => {
      const { container } = render(<RecordRow title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveAttribute('aria-current');
      expect(root(container)).not.toHaveClass('bg-accent-dim/50');
    });

    it.each([
      ['with href', { href: '/s/1' }],
      ['with no control', {}],
    ] as const)(
      'draws a bar at the start of a current row %s, and none on a row that is not current',
      (_, props) => {
        const { container, rerender } = render(
          <RecordRow title="payment-webhook-v2" {...props} current />,
        );
        expect(root(container)).toHaveClass(...CURRENT_BAR_CLASSES);

        rerender(<RecordRow title="payment-webhook-v2" {...props} />);
        expect(root(container)).not.toHaveClass('before:bg-accent');
        expect(root(container)).not.toHaveClass('before:w-[3px]');
      },
    );
  });

  describe('root', () => {
    it('takes the ref, merges className and passes other props', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <RecordRow
          ref={ref}
          title="payment-webhook-v2"
          className="max-w-[320px]"
          id="record-1"
          data-testid="record"
          aria-label="Service payment-webhook-v2"
        />,
      );
      const element = root(container);
      expect(ref.current).toBe(element);
      expect(element).toHaveClass('max-w-[320px]', 'relative', 'flex', 'items-center', 'px-3');
      expect(element).toHaveAttribute('id', 'record-1');
      expect(element).toBe(screen.getByTestId('record'));
      expect(element).toHaveAttribute('aria-label', 'Service payment-webhook-v2');
    });
  });

  describe('inside a RecordCard', () => {
    it("handles a click on its own subtitle and does not activate the card's control", async () => {
      const user = userEvent.setup();
      const onCard = vi.fn();
      const onRow = vi.fn();
      render(
        <RecordCard title="payments" onClick={onCard} description="The payments domain.">
          <RecordRow
            title="payment-webhook-v2"
            onClick={onRow}
            subtitle="Receives payment events."
          />
        </RecordCard>,
      );
      await user.click(screen.getByText('Receives payment events.'));
      expect(onRow).toHaveBeenCalledTimes(1);
      expect(onCard).not.toHaveBeenCalled();

      await user.click(screen.getByText('The payments domain.'));
      expect(onCard).toHaveBeenCalledTimes(1);
      expect(onRow).toHaveBeenCalledTimes(1);
    });
  });

  describe('inside a DataTable row with rowHref', () => {
    it("follows only its own link when its subtitle is clicked, and the table row's link for a click elsewhere in the row", async () => {
      const user = userEvent.setup();
      render(
        <LinkProvider component={RecordingLink}>
          <DataTable
            data={[{ id: '1', name: 'payments', region: 'eu-west-1' }]}
            rowKey={(row) => row.id}
            rowHref={(row) => `/d/${row.id}`}
            columns={[
              { key: 'name', header: 'Domain', accessor: (row) => row.name },
              {
                key: 'service',
                header: 'Service',
                cell: () => (
                  <RecordRow
                    title="payment-webhook-v2"
                    href="/s/1"
                    subtitle="Receives payment events."
                  />
                ),
              },
              { key: 'region', header: 'Region', accessor: (row) => row.region },
            ]}
          />
        </LinkProvider>,
      );
      await user.click(screen.getByText('Receives payment events.'));
      expect(navigate.mock.calls).toEqual([['/s/1']]);

      navigate.mockClear();
      await user.click(screen.getByText('eu-west-1'));
      expect(navigate.mock.calls).toEqual([['/d/1']]);
    });
  });

  describe('accessibility', () => {
    it('has no violations for a list of rows, one per mode, each with an action', async () => {
      const { container } = render(
        <ul>
          <li>
            <RecordRow
              title="payment-webhook-v2"
              href="/s/1"
              current
              subtitle="Payments team"
              meta="2 hours ago"
              actions={<button type="button">Restart payment-webhook-v2</button>}
            />
          </li>
          <li>
            <RecordRow
              title="ledger-core"
              onClick={() => {}}
              subtitle="Payments team"
              meta="1 day ago"
              actions={<button type="button">Restart ledger-core</button>}
            />
          </li>
          <li>
            <RecordRow
              title="notify-dispatch"
              subtitle="Platform team"
              meta="3 days ago"
              actions={<button type="button">Restart notify-dispatch</button>}
            />
          </li>
        </ul>,
      );
      expect(within(container).getAllByRole('listitem')).toHaveLength(3);
      expect(within(container).getAllByRole('link')).toHaveLength(1);
      expect(within(container).getAllByRole('button')).toHaveLength(4);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
