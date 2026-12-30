import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, type MouseEventHandler } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Card } from '../../components/Card';
import { LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { RecordRow } from '../RecordRow';

import { RecordCard } from './RecordCard';

const RING_CLASSES = [
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-[3px]',
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-focus-ring',
];

/** The outline forced colours draw in place of the ring, which is a box-shadow they remove. */
const FORCED_COLORS_OUTLINE_CLASS =
  '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:outline-hidden';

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

/** The address a record links to when the user may open it, else `undefined`. */
function hrefFor(canOpen: boolean): string | undefined {
  return canOpen ? '/s/1' : undefined;
}

// Type-level checks, never called: `href` and `onClick` each accept a value
// that may be `undefined`, and the two together are a type error. `typecheck`
// fails if the expected error stops happening.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function controlPropsTypes(x: unknown, y: unknown) {
  const maybeLink = <RecordCard title="payment-webhook-v2" href={x as string | undefined} />;
  const maybeButton = (
    <RecordCard
      title="payment-webhook-v2"
      onClick={y as MouseEventHandler<HTMLButtonElement> | undefined}
    />
  );
  // @ts-expect-error `href` and `onClick` are exclusive.
  const both = <RecordCard title="payment-webhook-v2" href="/s/1" onClick={() => {}} />;
  return [maybeLink, maybeButton, both];
}

function root(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('[data-record]');
  if (!element) throw new Error('RecordCard root not found');
  return element;
}

function headerRow(container: HTMLElement): HTMLElement {
  const element = container.querySelector<HTMLElement>('[data-record-head]');
  if (!element) throw new Error('RecordCard header row not found');
  return element;
}

afterEach(() => {
  navigate.mockClear();
  vi.restoreAllMocks();
});

describe('RecordCard', () => {
  describe('title', () => {
    it('is a level-3 heading by default', () => {
      render(<RecordCard title="payment-webhook-v2" />);
      expect(screen.getByRole('heading', { level: 3, name: 'payment-webhook-v2' })).toHaveProperty(
        'tagName',
        'H3',
      );
    });

    it('is a heading of the level titleAs gives', () => {
      render(<RecordCard title="payment-webhook-v2" titleAs="h2" />);
      expect(screen.getByRole('heading', { level: 2, name: 'payment-webhook-v2' })).toHaveProperty(
        'tagName',
        'H2',
      );
      expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    });

    it('truncates in the element that holds it', () => {
      render(<RecordCard title="payment-webhook-v2" href="/s/1" />);
      expect(screen.getByRole('heading', { level: 3, name: 'payment-webhook-v2' })).toHaveClass(
        'truncate',
      );
    });

    it('lets the title take the lines titleLines gives', () => {
      const { rerender } = render(<RecordCard title="payment-webhook-v2" titleLines={2} />);
      const heading = screen.getByRole('heading', { level: 3, name: 'payment-webhook-v2' });
      expect(heading).toHaveClass('line-clamp-2');
      expect(heading).not.toHaveClass('truncate');
      rerender(<RecordCard title="payment-webhook-v2" titleLines="all" />);
      expect(screen.getByRole('heading', { level: 3 }).className).not.toMatch(
        /truncate|line-clamp/,
      );
    });
  });

  describe('parts', () => {
    it('renders each part it is given', () => {
      const { container } = render(
        <RecordCard
          title="payment-webhook-v2"
          subtitle="Payments team"
          media={<span>PW</span>}
          status={<span>Healthy</span>}
          description="Receives payment events and forwards them to the ledger."
          actions={<button type="button">Restart</button>}
          footer="Updated 4 minutes ago"
        >
          <p>Region eu-west-1</p>
        </RecordCard>,
      );
      expect(screen.getByText('Payments team')).toBeInTheDocument();
      expect(screen.getByText('PW')).toBeInTheDocument();
      expect(screen.getByText('Healthy')).toBeInTheDocument();
      expect(
        screen.getByText('Receives payment events and forwards them to the ledger.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Restart' })).toBeInTheDocument();
      expect(screen.getByText('Updated 4 minutes ago')).toBeInTheDocument();
      expect(screen.getByText('Region eu-west-1')).toBeInTheDocument();
      // Header row: media, text block, status, actions.
      expect(headerRow(container).children).toHaveLength(4);
      // Root: header row, description, body, footer.
      expect(root(container).children).toHaveLength(4);
    });

    it('renders none of the wrappers of the parts it is not given', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" />);
      const head = headerRow(container);
      // Header row: the text block alone, holding the title alone.
      expect(head.children).toHaveLength(1);
      expect(head.firstElementChild!.children).toHaveLength(1);
      // Root: the header row alone.
      expect(root(container).children).toHaveLength(1);
    });

    it('puts the subtitle in the text block under the title', () => {
      const { container } = render(
        <RecordCard title="payment-webhook-v2" subtitle="Payments team" />,
      );
      const textBlock = headerRow(container).firstElementChild!;
      expect(textBlock.children).toHaveLength(2);
      expect(textBlock.lastElementChild).toHaveTextContent('Payments team');
    });
  });

  describe('wrap', () => {
    const parts = {
      title: 'payment-webhook-v2',
      media: <span>PW</span>,
      status: <span>Healthy</span>,
      actions: <button type="button">Restart</button>,
    };

    it('lets the status and the actions drop to another line, with the actions kept at the end', () => {
      const { container } = render(<RecordCard {...parts} wrap />);
      const head = headerRow(container);
      const [media, text, status, actions] = Array.from(head.children);
      expect(head).toHaveClass('flex', 'flex-wrap');
      expect(root(container)).not.toHaveClass('flex-wrap');
      expect(media).toHaveClass('shrink-0');
      expect(text).toHaveClass('min-w-0', 'grow', 'basis-[8rem]');
      expect(text).not.toHaveClass('flex-1');
      expect(status).toHaveClass('min-w-0', 'max-w-full');
      expect(status).not.toHaveClass('shrink-0');
      expect(actions).toHaveClass('ms-auto', 'max-w-full', 'flex-wrap');
    });

    it('keeps the header on one line without it', () => {
      const { container } = render(<RecordCard {...parts} />);
      const head = headerRow(container);
      const [, text, status, actions] = Array.from(head.children);
      expect(head).toHaveAttribute('class', 'flex items-start gap-3');
      expect(text).toHaveAttribute('class', 'min-w-0 flex-1');
      expect(status).toHaveAttribute('class', 'shrink-0');
      expect(actions).toHaveAttribute('class', 'flex shrink-0 gap-1');
    });
  });

  describe('with href', () => {
    function renderLinked(onRestart = vi.fn()) {
      render(
        <LinkProvider component={RecordingLink}>
          <RecordCard
            title="payment-webhook-v2"
            href="/s/1"
            description="Receives payment events."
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

    it('follows the link once when the description is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByText('Receives payment events.'));
      expect(navigate.mock.calls).toEqual([['/s/1']]);
    });

    it('focuses the link when the description is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByText('Receives payment events.'));
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveFocus();
    });

    it('follows the link once, not twice, when the title is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByRole('link', { name: 'payment-webhook-v2' }));
      expect(navigate.mock.calls).toEqual([['/s/1']]);
    });

    it("follows the link once when the card's own padding is clicked", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <LinkProvider component={RecordingLink}>
          <RecordCard title="payment-webhook-v2" href="/s/1" />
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

    it('has no link and no pointer cursor when href holds undefined', () => {
      const maybe: string | undefined = hrefFor(false);
      const { container, rerender } = render(
        <RecordCard title="payment-webhook-v2" href={maybe} />,
      );
      expect(screen.queryByRole('link')).toBeNull();
      expect(root(container)).not.toHaveClass('cursor-pointer');

      rerender(<RecordCard title="payment-webhook-v2" href={hrefFor(true)} />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'href',
        '/s/1',
      );
      expect(root(container)).toHaveClass('cursor-pointer');
    });
  });

  describe('with onClick', () => {
    function renderClickable() {
      const onOpen = vi.fn();
      const onRestart = vi.fn();
      render(
        <RecordCard
          title="payment-webhook-v2"
          onClick={onOpen}
          description="Receives payment events."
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

    it('calls onClick once when the description is clicked', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderClickable();
      await user.click(screen.getByText('Receives payment events.'));
      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    it('has focus on its button when onClick runs, for a click on the description', async () => {
      const user = userEvent.setup();
      const { onOpen } = renderClickable();
      const button = screen.getByRole('button', { name: 'payment-webhook-v2' });
      const focusedOnClick: Array<Element | null> = [];
      onOpen.mockImplementation(() => focusedOnClick.push(document.activeElement));
      await user.click(screen.getByText('Receives payment events.'));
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

    it('leaves a click on a link in the body to that link', async () => {
      const user = userEvent.setup();
      const onOpen = vi.fn();
      const onBodyLink = vi.fn();
      render(
        <RecordCard title="payment-webhook-v2" onClick={onOpen}>
          <a
            href="/x"
            onClick={(event) => {
              event.preventDefault();
              onBodyLink();
            }}
          >
            Runbook
          </a>
        </RecordCard>,
      );
      await user.click(screen.getByRole('link', { name: 'Runbook' }));
      expect(onBodyLink).toHaveBeenCalledTimes(1);
      expect(onOpen).not.toHaveBeenCalled();
    });

    it('lets a record nested in its body handle a click on its own body', async () => {
      const user = userEvent.setup();
      const onOuter = vi.fn();
      const onInner = vi.fn();
      render(
        <RecordCard title="payments" onClick={onOuter} description="The payments domain.">
          <RecordCard
            title="payment-webhook-v2"
            titleAs="h4"
            onClick={onInner}
            description="Receives payment events."
          />
        </RecordCard>,
      );
      await user.click(screen.getByText('Receives payment events.'));
      expect(onInner).toHaveBeenCalledTimes(1);
      expect(onOuter).not.toHaveBeenCalled();

      await user.click(screen.getByText('The payments domain.'));
      expect(onOuter).toHaveBeenCalledTimes(1);
      expect(onInner).toHaveBeenCalledTimes(1);
    });
  });

  describe('nested in another clickable container', () => {
    it("follows a nested row's link, and does not call a Card's onClick, when the row's subtitle is clicked", async () => {
      const user = userEvent.setup();
      const onCard = vi.fn();
      render(
        <LinkProvider component={RecordingLink}>
          <Card title="Payments" onClick={onCard}>
            <RecordRow title="payment-webhook-v2" href="/s/1" subtitle="Receives payment events." />
          </Card>
        </LinkProvider>,
      );
      await user.click(screen.getByText('Receives payment events.'));
      expect(navigate.mock.calls).toEqual([['/s/1']]);
      expect(onCard).not.toHaveBeenCalled();
    });

    it("follows the card's link when the text of a plain row in its body is clicked", async () => {
      const user = userEvent.setup();
      render(
        <LinkProvider component={RecordingLink}>
          <RecordCard title="payments" href="/d/1">
            <RecordRow title="payment-webhook-v2" />
          </RecordCard>
        </LinkProvider>,
      );
      await user.click(screen.getByText('payment-webhook-v2'));
      expect(navigate.mock.calls).toEqual([['/d/1']]);
    });
  });

  describe('data-interactive', () => {
    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)(
      'is on the root of a card with %s, so a container around it leaves its clicks alone',
      (_, props) => {
        const { container } = render(<RecordCard title="payment-webhook-v2" {...props} />);
        expect(root(container)).toHaveAttribute('data-interactive', '');
      },
    );

    it('is not on the root of a card without a control', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveAttribute('data-interactive');
    });
  });

  describe('with neither href nor onClick', () => {
    it('has no link and no button other than the actions, and a click on the body does nothing', async () => {
      const user = userEvent.setup();
      const onRestart = vi.fn();
      render(
        <LinkProvider component={RecordingLink}>
          <RecordCard
            title="payment-webhook-v2"
            description="Receives payment events."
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
      await user.click(screen.getByText('Receives payment events.'));
      expect(onRestart).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('pointer cursor and focus ring', () => {
    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)('are on a card with %s', (_, props) => {
      const { container } = render(<RecordCard title="payment-webhook-v2" {...props} />);
      expect(root(container)).toHaveClass('cursor-pointer', ...RING_CLASSES);
    });

    it.each([
      ['href', { href: '/s/1' }],
      ['onClick', { onClick: () => {} }],
    ] as const)('has the forced-colours outline on a card with %s', (_, props) => {
      const { container } = render(<RecordCard title="payment-webhook-v2" {...props} />);
      expect(root(container)).toHaveClass(FORCED_COLORS_OUTLINE_CLASS);
    });

    it('are not on a card without a control', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveClass('cursor-pointer');
      expect(root(container).className).not.toMatch(/ring/);
      expect(root(container)).not.toHaveClass(FORCED_COLORS_OUTLINE_CLASS);
    });
  });

  describe('current', () => {
    it('gives the link aria-current="page" and leaves it off the root', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" href="/s/1" current />);
      expect(screen.getByRole('link', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(root(container)).not.toHaveAttribute('aria-current');
    });

    it('gives the button aria-current="true"', () => {
      render(<RecordCard title="payment-webhook-v2" onClick={() => {}} current />);
      expect(screen.getByRole('button', { name: 'payment-webhook-v2' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });

    it('gives the root aria-current="true" on a card with no control', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" current />);
      expect(root(container)).toHaveAttribute('aria-current', 'true');
    });

    it('gives the root the accent border', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" href="/s/1" current />);
      expect(root(container)).toHaveClass('border-accent', 'hover:border-accent');
    });

    it('leaves aria-current and the accent border off without it', () => {
      const { container } = render(<RecordCard title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveAttribute('aria-current');
      expect(root(container)).not.toHaveClass('border-accent');
    });
  });

  describe('root', () => {
    it('takes the ref, merges className and passes other props', () => {
      const ref = createRef<HTMLDivElement>();
      const { container } = render(
        <RecordCard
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
      expect(element).toHaveClass('max-w-[320px]', 'p-[var(--card-pad)]', 'relative');
      expect(element).toHaveAttribute('id', 'record-1');
      expect(element).toBe(screen.getByTestId('record'));
      expect(element).toHaveAttribute('aria-label', 'Service payment-webhook-v2');
    });

    it('takes variant and density', () => {
      const { container, rerender } = render(<RecordCard title="payment-webhook-v2" />);
      expect(root(container)).not.toHaveClass('shadow');
      expect(root(container)).not.toHaveAttribute('data-density');
      rerender(<RecordCard title="payment-webhook-v2" variant="elevated" density="touch" />);
      expect(root(container)).toHaveClass('shadow');
      expect(root(container)).toHaveAttribute('data-density', 'touch');
    });
  });

  describe('accessibility', () => {
    const actions = (
      <>
        <button type="button">Restart</button>
        <button type="button">Archive</button>
      </>
    );

    it('has no violations as a link with two actions', async () => {
      const { container } = render(
        <RecordCard
          title="payment-webhook-v2"
          href="/s/1"
          current
          subtitle="Payments team"
          description="Receives payment events."
          actions={actions}
          footer="Updated 4 minutes ago"
        />,
      );
      expect(within(container).getAllByRole('button')).toHaveLength(2);
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no violations as a button with two actions', async () => {
      const { container } = render(
        <RecordCard
          title="payment-webhook-v2"
          onClick={() => {}}
          current
          subtitle="Payments team"
          description="Receives payment events."
          actions={actions}
          footer="Updated 4 minutes ago"
        />,
      );
      expect(within(container).getAllByRole('button')).toHaveLength(3);
      expect(await axe(container)).toHaveNoViolations();
    });

    it('has no violations as a plain record', async () => {
      const { container } = render(
        <RecordCard
          title="payment-webhook-v2"
          current
          subtitle="Payments team"
          description="Receives payment events."
          footer="Updated 4 minutes ago"
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
