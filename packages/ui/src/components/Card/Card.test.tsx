import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { LinkProvider, type LinkComponentProps } from '../LinkProvider';
import { Slider } from '../Slider';

import { Card, CardLink, cardStyles } from './Card';
import { StatCard } from './StatCard';

const Stub = forwardRef<HTMLAnchorElement, LinkComponentProps>(function Stub(
  { children, ...props },
  ref,
) {
  return (
    <a data-router="" {...props} ref={ref}>
      {children}
    </a>
  );
});

// Restores console spies even when an assertion before the end of a test fails.
afterEach(() => {
  vi.restoreAllMocks();
});

// Radix Slider captures the pointer on pointerdown, and jsdom has no pointer
// capture; the shared test setup stubs only `has`/`releasePointerCapture`.
if (!HTMLElement.prototype.setPointerCapture) {
  HTMLElement.prototype.setPointerCapture = () => {};
}

describe('Card', () => {
  it('renders title, description, and children', () => {
    render(
      <Card title="Hello" description="World">
        Body
      </Card>,
    );
    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(screen.getByText('World')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('fires onClick when interactive', async () => {
    const handle = vi.fn();
    render(<Card title="x" onClick={handle} />);
    await userEvent.click(screen.getByText('x'));
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('renders an actions slot in the header', () => {
    render(<Card title="x" actions={<button>Edit</button>} />);
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument();
  });

  it('renders a footer slot', () => {
    render(<Card title="x" footer="updated 2m ago" />);
    expect(screen.getByText('updated 2m ago')).toBeInTheDocument();
  });

  it('returns the same classes from `cardStyles` at every density', () => {
    const withoutDensity = cardStyles({});
    expect(cardStyles({ density: 'touch' })).toBe(withoutDensity);
    expect(cardStyles({ density: 'comfortable' })).toBe(withoutDensity);
  });

  describe('keyboard activation', () => {
    it('prefers onActivate over onClick when both are set', async () => {
      const onActivate = vi.fn();
      const onClick = vi.fn();
      render(<Card title="x" onClick={onClick} onActivate={onActivate} />);
      const card = screen.getByRole('button', { name: 'x' });
      card.focus();
      await userEvent.keyboard('{Enter}');
      expect(onActivate).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('falls back to onClick when onActivate is not provided', async () => {
      const onClick = vi.fn();
      render(<Card title="x" onClick={onClick} />);
      const card = screen.getByRole('button', { name: 'x' });
      card.focus();
      await userEvent.keyboard(' ');
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('a clickable card', () => {
    it('is operated through a <button> named by its title and described by its description', () => {
      render(
        <Card title="Deploys" description="Last seven days" onClick={() => {}}>
          body
        </Card>,
      );
      const button = screen.getByRole('button');
      expect(button.tagName).toBe('BUTTON');
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveClass('pointer-events-none');
      expect(button).toHaveAccessibleName('Deploys');
      expect(button).toHaveAccessibleDescription('Last seven days');
    });

    it("joins the caller's aria-describedby with the description, on the button", () => {
      render(
        <>
          <p id="deploys-note">Updated hourly</p>
          <Card
            data-testid="card"
            title="Deploys"
            description="Last seven days"
            aria-describedby="deploys-note"
            onClick={() => {}}
          />
        </>,
      );
      expect(screen.getByRole('button')).toHaveAccessibleDescription(
        'Last seven days Updated hourly',
      );
      expect(screen.getByTestId('card')).not.toHaveAttribute('aria-describedby');
    });

    it("names its button by the caller's aria-label over its title, and takes it off the root", () => {
      render(
        <Card data-testid="card" title="Deploys" aria-label="Open deploys" onClick={() => {}} />,
      );
      expect(screen.getByRole('button')).toHaveAccessibleName('Open deploys');
      expect(screen.getByTestId('card')).not.toHaveAttribute('aria-label');
    });

    it("names its button by the caller's aria-labelledby, and takes it off the root", () => {
      render(
        <>
          <h2 id="deploys-heading">Deploy history</h2>
          <Card
            data-testid="card"
            title="Deploys"
            aria-labelledby="deploys-heading"
            onClick={() => {}}
          />
        </>,
      );
      expect(screen.getByRole('button')).toHaveAccessibleName('Deploy history');
      expect(screen.getByTestId('card')).not.toHaveAttribute('aria-labelledby');
    });

    it('without a title or a label, names its button by its text and adds no wrapper', () => {
      render(
        <Card data-testid="card" onClick={() => {}}>
          <div>Payments</div>
          <div>Webhook service</div>
        </Card>,
      );
      expect(screen.getByRole('button')).toHaveAccessibleName('Payments Webhook service');
      const card = screen.getByTestId('card');
      expect(screen.getByText('Payments').parentElement).toBe(card);
      expect(screen.getByText('Webhook service').parentElement).toBe(card);
    });

    it("names its button by its text through the caller's id", () => {
      render(
        <Card id="payments-card" onClick={() => {}}>
          Payments
        </Card>,
      );
      expect(screen.getByRole('button')).toHaveAttribute('aria-labelledby', 'payments-card');
      expect(screen.getByRole('button')).toHaveAccessibleName('Payments');
    });

    it('is reached with Tab', async () => {
      render(<Card title="Deploys" onClick={() => {}} />);
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'Deploys' })).toHaveFocus();
    });

    it('is activated with Space after Tab', async () => {
      const onActivate = vi.fn();
      const onClick = vi.fn();
      render(<Card title="Deploys" onClick={onClick} onActivate={onActivate} />);
      await userEvent.tab();
      await userEvent.keyboard(' ');
      expect(onActivate).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('calls onClick and not onActivate for a mouse click on its text', async () => {
      const onActivate = vi.fn();
      const onClick = vi.fn();
      render(
        <Card title="Deploys" onClick={onClick} onActivate={onActivate}>
          body
        </Card>,
      );
      await userEvent.click(screen.getByText('body'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onActivate).not.toHaveBeenCalled();
    });

    it('focuses its button without a ring or a scroll before onClick runs, for a mouse click on its text', async () => {
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      const focusedOnClick: Array<Element | null> = [];
      render(
        <Card title="Deploys" onClick={() => focusedOnClick.push(document.activeElement)}>
          body
        </Card>,
      );
      const button = screen.getByRole('button', { name: 'Deploys' });
      await userEvent.click(screen.getByText('body'));
      expect(focusedOnClick).toEqual([button]);
      expect(button).toHaveFocus();
      expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: false }]]);
    });

    it('leaves focus where onClick moves it', async () => {
      render(
        <>
          <Card title="Deploys" onClick={() => screen.getByRole('textbox').focus()}>
            body
          </Card>
          <input aria-label="Filter" />
        </>,
      );
      await userEvent.click(screen.getByText('body'));
      expect(screen.getByRole('textbox', { name: 'Filter' })).toHaveFocus();
    });

    it('moves no focus for a click on another control inside it', async () => {
      render(
        <Card title="Deploys" actions={<button>Edit</button>} onClick={() => {}}>
          body
        </Card>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
      expect(screen.getByRole('button', { name: 'Edit' })).toHaveFocus();
    });

    it('moves no focus for a programmatic click() on its button or its root', () => {
      const onClick = vi.fn();
      render(<Card data-testid="card" title="Deploys" onClick={onClick} />);
      const button = screen.getByRole('button', { name: 'Deploys' });
      button.click();
      screen.getByTestId('card').click();
      expect(onClick).toHaveBeenCalledTimes(2);
      expect(button).not.toHaveFocus();
    });

    it('does not focus its button again for the keyboard', async () => {
      render(<Card title="Deploys" onClick={() => {}} />);
      await userEvent.tab();
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      await userEvent.keyboard('{Enter}');
      expect(screen.getByRole('button', { name: 'Deploys' })).toHaveFocus();
      expect(focus).not.toHaveBeenCalled();
    });

    it('does not call onClick for a click on a link in its body', async () => {
      const onClick = vi.fn();
      render(
        <Card title="Deploys" onClick={onClick}>
          <a href="#runbook">Runbook</a>
        </Card>,
      );
      await userEvent.click(screen.getByRole('link', { name: 'Runbook' }));
      expect(onClick).not.toHaveBeenCalled();
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Card title="Deploys" description="Last seven days" onClick={() => {}}>
          body
        </Card>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });

    it("puts the caller's aria-* state attributes on its button and not on its root", async () => {
      const { container } = render(
        <Card
          data-testid="card"
          title="Pro"
          aria-pressed
          aria-expanded={false}
          onClick={() => {}}
        />,
      );
      const button = screen.getByRole('button', { name: 'Pro' });
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(button).toHaveAttribute('aria-expanded', 'false');
      const card = screen.getByTestId('card');
      expect(card).not.toHaveAttribute('aria-pressed');
      expect(card).not.toHaveAttribute('aria-expanded');
      expect(await axe(container)).toHaveNoViolations();
    });

    it('keeps aria-hidden and aria-busy on its root and still puts aria-pressed on its button', () => {
      render(
        <Card
          data-testid="card"
          title="Pro"
          aria-hidden
          aria-busy
          aria-pressed
          onClick={() => {}}
        />,
      );
      const card = screen.getByTestId('card');
      // `aria-hidden` on the root hides the button from the accessibility tree.
      const button = screen.getByRole('button', { hidden: true });
      expect(card).toHaveAttribute('aria-hidden', 'true');
      expect(card).toHaveAttribute('aria-busy', 'true');
      expect(button).not.toHaveAttribute('aria-hidden');
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(card).not.toHaveAttribute('aria-pressed');
    });

    it('keeps aria-live, aria-atomic and aria-relevant on its root and off its button', () => {
      render(
        <Card
          data-testid="card"
          title="Deploys"
          aria-live="polite"
          aria-atomic
          aria-relevant="additions text"
          onClick={() => {}}
        />,
      );
      const card = screen.getByTestId('card');
      const button = screen.getByRole('button', { name: 'Deploys' });
      expect(card).toHaveAttribute('aria-live', 'polite');
      expect(card).toHaveAttribute('aria-atomic', 'true');
      expect(card).toHaveAttribute('aria-relevant', 'additions text');
      expect(button).not.toHaveAttribute('aria-live');
      expect(button).not.toHaveAttribute('aria-atomic');
      expect(button).not.toHaveAttribute('aria-relevant');
    });

    it('puts tabIndex on its button and not on its root', () => {
      render(<Card data-testid="card" title="Deploys" tabIndex={-1} onClick={() => {}} />);
      expect(screen.getByRole('button', { name: 'Deploys' })).toHaveAttribute('tabindex', '-1');
      expect(screen.getByTestId('card')).not.toHaveAttribute('tabindex');
    });

    it('draws the focus ring of its button on its root, beside its own shadows', () => {
      render(
        <Card data-testid="card" variant="elevated" title="Deploys" onClick={() => {}}>
          body
        </Card>,
      );
      const card = screen.getByTestId('card');
      const button = screen.getByRole('button', { name: 'Deploys' });
      expect(card).toHaveClass(
        '[&:where(:has(>[data-card-activator]:focus-visible))]:ring-[3px]',
        '[&:where(:has(>[data-card-activator]:focus-visible))]:ring-focus-ring',
        'shadow',
        'hover:shadow',
      );
      expect(button).toHaveAttribute('data-card-activator');
      expect(button.className).not.toMatch(/ring/);
    });

    it('draws the forced-colours focus outline of its button on its root, beside the ring', () => {
      render(<Card data-testid="card" title="Deploys" onClick={() => {}} />);
      expect(screen.getByTestId('card')).toHaveClass(
        '[&:where(:has(>[data-card-activator]:focus-visible))]:ring-[3px]',
        '[&:where(:has(>[data-card-activator]:focus-visible))]:outline-hidden',
      );
      expect(screen.getByRole('button', { name: 'Deploys' })).toHaveClass(
        'forced-colors:!outline-none',
      );
    });

    it('calls onActivate for a programmatic click() on its button or its root', () => {
      const onActivate = vi.fn();
      const onClick = vi.fn();
      render(<Card data-testid="card" title="Deploys" onClick={onClick} onActivate={onActivate} />);
      screen.getByRole('button', { name: 'Deploys' }).click();
      screen.getByTestId('card').click();
      expect(onActivate).toHaveBeenCalledTimes(2);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('calls onClick for a click on its text when it is inside a <label>', async () => {
      const onClick = vi.fn();
      render(
        // The label's control is the button the card renders, which lint cannot see.
        // eslint-disable-next-line jsx-a11y/label-has-associated-control
        <label>
          <Card title="Deploys" onClick={onClick}>
            body
          </Card>
        </label>,
      );
      await userEvent.click(screen.getByText('body'));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('calls onClick once and not onActivate for a click on its text when it is inside a <label>', async () => {
      const onActivate = vi.fn();
      const onClick = vi.fn();
      render(
        // The label's control is the button the card renders, which lint cannot see.
        // eslint-disable-next-line jsx-a11y/label-has-associated-control
        <label>
          <Card title="Deploys" onClick={onClick} onActivate={onActivate}>
            body
          </Card>
        </label>,
      );
      await userEvent.click(screen.getByText('body'));
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onActivate).not.toHaveBeenCalled();
    });

    it('is activated once by a click on the text of a <label> around it, outside the card', async () => {
      const onClick = vi.fn();
      render(
        // The label's control is the button the card renders, which lint cannot see.
        // eslint-disable-next-line jsx-a11y/label-has-associated-control
        <label>
          <span>Pick a plan</span>
          <Card title="Deploys" onClick={onClick}>
            body
          </Card>
        </label>,
      );
      await userEvent.click(screen.getByText('Pick a plan'));
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('puts a caller\'s role="radio" on its button with aria-checked, and no role on its root', async () => {
      const { container } = render(
        <div role="radiogroup" aria-label="Plan">
          <Card data-testid="card" title="Pro" role="radio" aria-checked onClick={() => {}} />
        </div>,
      );
      const radio = screen.getByRole('radio', { name: 'Pro' });
      expect(radio.tagName).toBe('BUTTON');
      expect(radio).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByTestId('card')).not.toHaveAttribute('role');
      expect(await axe(container)).toHaveNoViolations();
    });

    it('puts a caller\'s role="option" on its button with aria-selected, and no role on its root', async () => {
      const { container } = render(
        <div role="listbox" aria-label="Plan">
          <Card data-testid="card" title="Pro" role="option" aria-selected onClick={() => {}} />
        </div>,
      );
      const option = screen.getByRole('option', { name: 'Pro' });
      expect(option.tagName).toBe('BUTTON');
      expect(option).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByTestId('card')).not.toHaveAttribute('role');
      expect(await axe(container)).toHaveNoViolations();
    });

    it('keeps a role that is not a widget role, such as listitem, on its root', () => {
      render(
        <div role="list">
          <Card data-testid="card" title="Pro" role="listitem" onClick={() => {}} />
        </div>,
      );
      expect(screen.getByTestId('card')).toHaveAttribute('role', 'listitem');
      expect(screen.getByRole('button', { name: 'Pro' })).not.toHaveAttribute('role');
    });

    it('does not call onClick for a click on the thumb of a Slider inside it', async () => {
      const onClick = vi.fn();
      render(
        <Card title="Volume" onClick={onClick}>
          <Slider aria-label="Level" defaultValue={50} />
        </Card>,
      );
      await userEvent.click(screen.getByRole('slider', { name: 'Level' }));
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  it('keeps aria-* attributes on its root when it is not interactive', () => {
    render(<Card data-testid="card" title="Deploys" aria-pressed="false" />);
    expect(screen.getByTestId('card')).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps a widget role on its root when it is not interactive', () => {
    render(<Card data-testid="card" title="Pro" role="radio" aria-checked="false" />);
    expect(screen.getByTestId('card')).toHaveAttribute('role', 'radio');
    expect(screen.getByTestId('card')).toHaveAttribute('aria-checked', 'false');
  });

  describe('a clickable card with actions', () => {
    it('keeps its button, named by its title, beside a separately operable action', () => {
      render(
        <Card interactive title="x" actions={<button>Edit</button>}>
          body
        </Card>,
      );
      const card = screen.getByRole('button', { name: 'x' });
      const edit = screen.getByRole('button', { name: 'Edit' });
      expect(card.tagName).toBe('BUTTON');
      expect(card).not.toBe(edit);
      expect(card).not.toContainElement(edit);
    });

    it("calls the action's handler and not the card's onClick for a click on the action", async () => {
      const onClick = vi.fn();
      const onEdit = vi.fn();
      render(
        <Card
          interactive
          title="x"
          onClick={onClick}
          actions={<button onClick={onEdit}>Edit</button>}
        >
          body
        </Card>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
      expect(onEdit).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled();
    });

    it('logs no warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      render(
        <Card interactive title="x" actions={<button>Edit</button>}>
          body
        </Card>,
      );
      expect(warn).not.toHaveBeenCalled();
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Card interactive title="x" actions={<button>Edit</button>}>
          body
        </Card>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('interactive={false} with onClick', () => {
    it('renders no button and calls onClick for a click on its text', async () => {
      const onClick = vi.fn();
      render(
        <Card interactive={false} title="Deploys" onClick={onClick}>
          body
        </Card>,
      );
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      await userEvent.click(screen.getByText('body'));
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Card title="x" description="y">
        body
      </Card>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('titleAs', () => {
    it('renders the title as a heading of that level', () => {
      render(<Card title="Billing" titleAs="h3" />);
      const heading = screen.getByRole('heading', { level: 3, name: 'Billing' });
      expect(heading.tagName).toBe('H3');
    });

    it('with titleAs="h2", renders a level-2 heading and no level-3 heading', () => {
      render(<Card title="Billing" titleAs="h2" />);
      const heading = screen.getByRole('heading', { level: 2, name: 'Billing' });
      expect(heading.tagName).toBe('H2');
      expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    });

    it('without titleAs, renders no heading and still shows the title', () => {
      render(<Card title="Billing" />);
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.getByText('Billing')).toBeInTheDocument();
    });

    it("names a clickable card's button by the heading, as it does without titleAs", () => {
      const { unmount } = render(<Card title="Billing" onClick={() => {}} />);
      expect(screen.getByRole('button')).toHaveAccessibleName('Billing');
      unmount();

      render(<Card title="Billing" titleAs="h3" onClick={() => {}} />);
      const heading = screen.getByRole('heading', { level: 3, name: 'Billing' });
      const button = screen.getByRole('button');
      expect(button).toHaveAccessibleName('Billing');
      expect(button.getAttribute('aria-labelledby')).toBe(heading.id);
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <>
          <Card title="Billing" titleAs="h3" description="Invoices and payment methods">
            body
          </Card>
          <Card title="Usage" titleAs="h3" description="Seats and storage" onClick={() => {}}>
            body
          </Card>
        </>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

describe('the header of a narrow card', () => {
  // jsdom has no layout: the `card-title` check of the docs site measures the
  // header in Chrome, and these tests hold the classes it depends on.
  it.each([
    ['a plain title', undefined],
    ['a title with titleAs', 'h3'],
  ] as const)('%s keeps a minimum width, and breaks a long word', (_, titleAs) => {
    render(<Card title="Deploys" titleAs={titleAs} actions={<button>Edit</button>} />);
    const title = screen.getByText('Deploys');
    expect(title).toHaveClass('min-w-0', 'grow', 'basis-[min(8rem,50%)]', 'wrap-break-word');
    expect(title).not.toHaveClass('flex-1');
    expect(title.parentElement).toHaveClass('flex', 'flex-wrap');
  });

  it('wraps its actions, no wider than the card', () => {
    render(<Card title="Deploys" actions={<button>Edit</button>} />);
    const actions = screen.getByRole('button', { name: 'Edit' }).parentElement;
    expect(actions).toHaveClass('flex', 'max-w-full', 'flex-wrap');
  });

  it.each([
    ['a plain title', undefined],
    ['a title with titleAs', 'h3'],
  ] as const)('%s of a CardLink breaks a long word', (_, titleAs) => {
    render(<CardLink href="/x" title="Deploys" titleAs={titleAs} />);
    expect(screen.getByText('Deploys')).toHaveClass('min-w-0', 'wrap-break-word');
  });
});

describe('CardLink titleAs', () => {
  it('renders the title as a heading of that level inside the link', () => {
    render(<CardLink href="/x" title="Docs" titleAs="h3" />);
    const link = screen.getByRole('link', { name: 'Docs' });
    const heading = screen.getByRole('heading', { level: 3, name: 'Docs' });
    expect(link).toContainElement(heading);
  });

  it('with titleAs="h2", renders a level-2 heading inside the link and no level-3 heading', () => {
    render(<CardLink href="/x" title="Docs" titleAs="h2" />);
    const link = screen.getByRole('link', { name: 'Docs' });
    const heading = screen.getByRole('heading', { level: 2, name: 'Docs' });
    expect(heading.tagName).toBe('H2');
    expect(link).toContainElement(heading);
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  it('without titleAs, renders no heading and still shows the title in the link', () => {
    render(<CardLink href="/x" title="Docs" />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('link', { name: 'Docs' })).toHaveTextContent('Docs');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <CardLink href="/x" title="Docs" titleAs="h3" description="Guides and reference">
        body
      </CardLink>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('CardLink', () => {
  it('renders the entire card as a single link', () => {
    render(
      <CardLink href="/services/payments" title="Payments" description="Webhook service">
        body
      </CardLink>,
    );
    const link = screen.getByRole('link', { name: /payments/i });
    expect(link).toHaveAttribute('href', '/services/payments');
    expect(link).toHaveTextContent('Webhook service');
    expect(link).toHaveTextContent('body');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <CardLink href="/x" title="x" description="y">
        body
      </CardLink>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('StatCard', () => {
  it('renders label, value, and delta', () => {
    render(<StatCard label="Entities" value="12,408" delta="+284 today" trend="up" />);
    expect(screen.getByText('Entities')).toBeInTheDocument();
    expect(screen.getByText('12,408')).toBeInTheDocument();
    expect(screen.getByText('↑ +284 today')).toBeInTheDocument();
  });

  it('renders the icon slot when provided', () => {
    render(<StatCard label="x" value="0" icon={<span>📊</span>} />);
    expect(screen.getByText('📊')).toBeInTheDocument();
  });
});

describe('CardLink under a LinkProvider', () => {
  it('renders an internal href through the provider component', () => {
    render(
      <LinkProvider component={Stub}>
        <CardLink href="/services/payments" title="Payments" />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: /Payments/ });
    expect(link).toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', '/services/payments');
  });

  it('renders an external href as a plain anchor', () => {
    render(
      <LinkProvider component={Stub}>
        <CardLink href="https://example.com/status" title="Status" />
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: /Status/ });
    expect(link).not.toHaveAttribute('data-router');
    expect(link).toHaveAttribute('href', 'https://example.com/status');
  });
});
