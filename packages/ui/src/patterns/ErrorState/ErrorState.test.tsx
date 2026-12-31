import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { buttonStyles } from '../../components/Button';

import { ErrorState } from './ErrorState';

const DEFAULT_TITLE = 'We lost the thread.';

/** The icon plate: the first child of the root, drawn by `EmptyState`. */
function plate(container: HTMLElement) {
  const el = container.firstElementChild?.firstElementChild;
  if (!el || el.getAttribute('aria-hidden') !== 'true') throw new Error('no icon plate rendered');
  return el;
}

afterEach(() => vi.restoreAllMocks());

describe('ErrorState', () => {
  it('with no props is one alert holding the default title, and has no button', () => {
    render(<ErrorState />);
    const alerts = screen.getAllByRole('alert');
    expect(alerts).toHaveLength(1);
    expect(within(alerts[0]!).getByRole('heading', { name: DEFAULT_TITLE })).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows a custom title in place of the default', () => {
    render(<ErrorState title="Sync failed" />);
    expect(
      within(screen.getByRole('alert')).getByRole('heading', { name: 'Sync failed' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(DEFAULT_TITLE)).toBeNull();
  });

  it('shows the description inside the alert', () => {
    render(<ErrorState description="The service catalogue did not answer." />);
    expect(screen.getByRole('alert')).toHaveTextContent('The service catalogue did not answer.');
  });

  it('renders the title at the level titleAs gives', () => {
    render(<ErrorState titleAs="h2" />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveAccessibleName(DEFAULT_TITLE);
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });

  it('renders the title as an h3 by default', () => {
    render(<ErrorState />);
    expect(screen.getByRole('heading', { level: 3 })).toHaveAccessibleName(DEFAULT_TITLE);
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('draws the default glyph in the icon plate without icon', () => {
    const { container } = render(<ErrorState />);
    expect(plate(container).querySelector('svg')).not.toBeNull();
  });

  it('draws a custom icon in place of the default glyph', () => {
    const { container } = render(<ErrorState icon={<span data-testid="custom-icon">!</span>} />);
    const iconPlate = plate(container);
    expect(iconPlate).toContainElement(screen.getByTestId('custom-icon'));
    expect(iconPlate.querySelector('svg')).toBeNull();
  });

  it('shows the reference inside the alert', () => {
    render(<ErrorState description="Try again in a minute." reference="req_123" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Reference');
    expect(alert).toHaveTextContent('req_123');
    expect(alert).toHaveTextContent('Try again in a minute.');
  });

  it('shows no reference line without reference', () => {
    render(<ErrorState description="Try again in a minute." />);
    expect(screen.getByRole('alert')).not.toHaveTextContent('Reference');
  });

  it('names the reference with referenceLabel', () => {
    render(<ErrorState reference="req_123" referenceLabel="Request id" />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Request id');
    expect(alert).toHaveTextContent('req_123');
    expect(alert).not.toHaveTextContent('Reference');
  });

  it('with onRetry shows a Retry button outside the alert that calls onRetry once', async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(screen.getByRole('alert').contains(button)).toBe(false);
    await userEvent.click(button);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('while retrying keeps the button focusable and busy, and ignores a click', async () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} retrying />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).not.toHaveAttribute('disabled');
    button.focus();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('without retrying the button is neither disabled nor busy', () => {
    render(<ErrorState onRetry={() => {}} />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(button).not.toHaveAttribute('aria-busy');
  });

  it('while retrying shows a decorative spinner in the button in place of the glyph', () => {
    render(<ErrorState onRetry={() => {}} retrying />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(within(button).queryByRole('status')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const ring = button.querySelector('.rounded-full');
    expect(ring).not.toBeNull();
    expect(ring!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(button.querySelector('svg')).toBeNull();
  });

  it('without retrying shows the refresh glyph in the button and no spinner', () => {
    render(<ErrorState onRetry={() => {}} />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button.querySelector('svg')).not.toBeNull();
    expect(button.querySelector('.rounded-full')).toBeNull();
  });

  it('has no a11y violations while retrying', async () => {
    const { container } = render(
      <ErrorState
        description="The service catalogue did not answer."
        onRetry={() => {}}
        retrying
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('names the retry button with retryLabel', () => {
    render(<ErrorState onRetry={() => {}} retryLabel="Try again" />);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('renders action after the retry button, outside the alert', () => {
    render(
      <ErrorState onRetry={() => {}} action={<button type="button">Contact support</button>} />,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['Retry', 'Contact support']);
    expect(screen.getByRole('alert')).not.toContainElement(buttons[1]!);
  });

  it('renders action without onRetry, and no Retry button', () => {
    render(<ErrorState action={<button type="button">Contact support</button>} />);
    expect(screen.getByRole('button', { name: 'Contact support' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('with live="off" renders no alert and no status, and still shows the title', () => {
    render(<ErrorState live="off" />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('heading', { name: DEFAULT_TITLE })).toBeInTheDocument();
  });

  it('with live="polite" renders a status in place of the alert', () => {
    render(<ErrorState live="polite" />);
    expect(
      within(screen.getByRole('status')).getByRole('heading', { name: DEFAULT_TITLE }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a new announceKey mounts a new alert while Retry keeps its focus', () => {
    const onRetry = () => {};
    const { rerender } = render(
      <ErrorState
        description="The service catalogue did not answer."
        onRetry={onRetry}
        announceKey={1}
      />,
    );
    const alertBefore = screen.getByRole('alert');
    const button = screen.getByRole('button', { name: 'Retry' });
    button.focus();
    expect(button).toHaveFocus();

    rerender(
      <ErrorState
        description="The service catalogue did not answer."
        onRetry={onRetry}
        announceKey={2}
      />,
    );

    const alertAfter = screen.getByRole('alert');
    expect(alertAfter).not.toBe(alertBefore);
    expect(alertBefore).not.toBeInTheDocument();
    expect(alertAfter).toHaveTextContent('The service catalogue did not answer.');
    expect(screen.getByRole('button', { name: 'Retry' })).toBe(button);
    expect(button).toHaveFocus();
  });

  it('forwards its ref to the root div and merges className', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<ErrorState ref={ref} className="min-h-[200px]" />);
    const root = container.firstElementChild;
    expect(root?.tagName).toBe('DIV');
    expect(ref.current).toBe(root);
    expect(root).toHaveClass('min-h-[200px]', 'border-dashed');
  });

  it('has no a11y violations with a description, a reference and a retry', async () => {
    const { container } = render(
      <ErrorState
        description="The service catalogue did not answer."
        reference="req_123"
        onRetry={() => {}}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('gives the heading to titleRef, and the heading takes focus from script', () => {
    const titleRef = createRef<HTMLHeadingElement>();
    render(<ErrorState titleAs="h1" titleRef={titleRef} live="off" />);
    act(() => titleRef.current!.focus());
    expect(screen.getByRole('heading', { level: 1, name: DEFAULT_TITLE })).toHaveFocus();
  });

  it('without titleRef the heading has no tabindex', () => {
    render(<ErrorState />);
    expect(screen.getByRole('heading', { name: DEFAULT_TITLE })).not.toHaveAttribute('tabindex');
  });

  it('with title={null} draws no heading and still announces the description', () => {
    render(<ErrorState title={null} description="The service catalogue did not answer." />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('The service catalogue did not answer.');
  });

  it('with plain has no border, background or padding', () => {
    const { container } = render(<ErrorState plain />);
    const root = container.firstElementChild;
    for (const name of ['border', 'border-dashed', 'bg-panel', 'p-6']) {
      expect(root).not.toHaveClass(name);
    }
    expect(root).toHaveClass('flex', 'flex-col', 'items-center');
  });

  it('draws a small secondary retry button by default', () => {
    render(<ErrorState onRetry={() => {}} />);
    expect(screen.getByRole('button', { name: 'Retry' })).toHaveClass(
      buttonStyles({ variant: 'secondary', size: 'sm' }),
    );
  });

  it('gives the retry button the look of retryVariant and retrySize, and it keeps focus while retrying', () => {
    const look = { onRetry: () => {}, retryVariant: 'primary', retrySize: 'md' } as const;
    const { rerender } = render(<ErrorState {...look} />);
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button).toHaveClass(buttonStyles({ variant: 'primary', size: 'md' }));
    act(() => button.focus());

    rerender(<ErrorState {...look} retrying />);

    expect(screen.getByRole('button', { name: 'Retry' })).toBe(button);
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveFocus();
  });
});
