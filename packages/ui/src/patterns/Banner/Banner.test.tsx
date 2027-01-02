import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Banner, type BannerTone } from './Banner';

describe('Banner', () => {
  it('renders its content', () => {
    render(<Banner>Trial expires in 4 days.</Banner>);
    expect(screen.getByText('Trial expires in 4 days.')).toBeInTheDocument();
  });

  it('defaults to role="status" with aria-live="polite" so initial page render is not announced assertively', () => {
    render(<Banner tone="warn">Heads up</Banner>);
    const banner = screen.getByRole('status');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('aria-live', 'polite');
  });

  it('uses role="alert" only when live="assertive" is set', () => {
    render(
      <Banner tone="err" live="assertive">
        Outage
      </Banner>,
    );
    const banner = screen.getByRole('alert');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('aria-live', 'assertive');
  });

  it('sets aria-live="off" when live="off" to override role="status"\'s implicit polite region', () => {
    render(
      <Banner tone="accent" live="off">
        Quiet
      </Banner>,
    );
    const banner = screen.getByRole('status');
    // role="status" implies aria-live="polite"; an explicit "off" is required
    // to actually suppress announcements (omitting the attribute would not).
    expect(banner).toHaveAttribute('aria-live', 'off');
  });

  it('renders trailing action', () => {
    render(<Banner action={<a href="/upgrade">Upgrade</a>}>Trial</Banner>);
    expect(screen.getByRole('link', { name: 'Upgrade' })).toBeInTheDocument();
  });

  it('pushes the action to the end of the row, whichever side that is', () => {
    render(<Banner action={<a href="/upgrade">Upgrade</a>}>Trial</Banner>);
    const slot = screen.getByRole('link', { name: 'Upgrade' }).parentElement;
    expect(slot).toHaveClass('ms-auto');
    expect(slot).not.toHaveClass('ml-auto');
  });

  it('uses the contrast-safe accent-text token for the accent tone', () => {
    render(<Banner tone="accent">News</Banner>);
    const banner = screen.getByRole('status');
    expect(banner).toHaveClass('text-accent-text');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Banner tone="accent">News</Banner>);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('uses the info-text token for the info tone', () => {
    render(<Banner tone="info">Maintenance on Sunday.</Banner>);
    expect(screen.getByRole('status')).toHaveClass('text-info-text');
  });

  it.each<BannerTone>(['info', 'ok', 'warn', 'err'])(
    'draws the %s tone glyph as an icon',
    (tone) => {
      render(<Banner tone={tone}>Heads up</Banner>);
      const glyph = screen.getByRole('status').querySelector(':scope > span[aria-hidden]');
      expect(glyph?.querySelector('svg')).toBeInTheDocument();
      expect(glyph?.textContent).toBe('');
    },
  );

  it('keeps the brand mark character for the accent tone', () => {
    render(<Banner tone="accent">News</Banner>);
    const glyph = screen.getByRole('status').querySelector(':scope > span[aria-hidden]');
    expect(glyph).toHaveTextContent('✦');
    expect(glyph?.querySelector('svg')).not.toBeInTheDocument();
  });

  it('has no a11y violations (info tone)', async () => {
    const { container } = render(<Banner tone="info">Maintenance on Sunday.</Banner>);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('dismiss', () => {
    it('renders a "Dismiss" button that calls onDismiss when clicked', async () => {
      const onDismiss = vi.fn();
      render(<Banner onDismiss={onDismiss}>Trial expires in 4 days.</Banner>);
      await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('names the button with dismissLabel', async () => {
      const onDismiss = vi.fn();
      render(
        <Banner onDismiss={onDismiss} dismissLabel="Hide notice">
          Trial expires in 4 days.
        </Banner>,
      );
      expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Hide notice' }));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('renders no dismiss button without onDismiss', () => {
      render(<Banner>Trial expires in 4 days.</Banner>);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('places the dismiss button after the action', () => {
      render(
        <Banner onDismiss={() => {}} action={<button type="button">Upgrade</button>}>
          Trial
        </Banner>,
      );
      const [first, second] = screen.getAllByRole('button');
      expect(first).toHaveAccessibleName('Upgrade');
      expect(second).toHaveAccessibleName('Dismiss');
    });

    it('has no a11y violations when dismissible', async () => {
      const { container } = render(
        <Banner
          tone="warn"
          onDismiss={() => {}}
          action={
            <>
              <button type="button">Upgrade</button>
              <button type="button">Remind me later</button>
            </>
          }
        >
          Trial expires in 4 days.
        </Banner>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
