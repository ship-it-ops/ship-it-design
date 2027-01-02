import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Alert, type AlertTone } from './Alert';

describe('Alert', () => {
  it('renders title and description', () => {
    render(<Alert title="Saved" description="142 entities committed." />);
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('142 entities committed.')).toBeInTheDocument();
  });

  it('defaults to role="status" with aria-live="polite" regardless of tone', () => {
    const { rerender } = render(<Alert tone="err" title="Boom" />);
    let alert = screen.getByRole('status');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveAttribute('aria-live', 'polite');
    rerender(<Alert tone="warn" title="Heads up" />);
    alert = screen.getByRole('status');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveAttribute('aria-live', 'polite');
  });

  it('uses role="alert" only when live="assertive" is set', () => {
    render(<Alert tone="err" live="assertive" title="Boom" />);
    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveAttribute('aria-live', 'assertive');
  });

  it('sets aria-live="off" when live="off" to override role="status"\'s implicit polite region', () => {
    render(<Alert tone="ok" live="off" title="Synced" />);
    const alert = screen.getByRole('status');
    // role="status" implies aria-live="polite"; an explicit "off" is required
    // to actually suppress announcements (omitting the attribute would not).
    expect(alert).toHaveAttribute('aria-live', 'off');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Alert tone="warn" title="Token expires soon" description="Renew before Friday." />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('draws the info tone with the info role on its rule and glyph', () => {
    render(<Alert tone="info" title="New version available" />);
    const alert = screen.getByRole('status');
    expect(alert).toHaveClass('border-s-info');
    const glyph = alert.querySelector('[aria-hidden]');
    expect(glyph).toHaveClass('text-info');
    const icon = glyph?.querySelector('svg');
    expect(icon).toBeInTheDocument();
    expect(Array.from(icon?.classList ?? []).filter((name) => name.startsWith('text-'))).toEqual(
      [],
    );
    expect(glyph).not.toHaveTextContent('ℹ');
  });

  it.each<AlertTone>(['accent', 'info', 'ok', 'warn', 'err'])(
    'draws the %s tone glyph as an icon',
    (tone) => {
      render(<Alert tone={tone} title="Heads up" />);
      const glyph = screen.getByRole('status').querySelector(':scope > span[aria-hidden]');
      expect(glyph?.querySelector('svg')).toBeInTheDocument();
      expect(glyph?.textContent).toBe('');
    },
  );

  it.each<AlertTone>(['accent', 'info', 'ok', 'warn', 'err'])(
    'draws the rule of the %s tone on the start side, whichever side that is',
    (tone) => {
      render(<Alert tone={tone} title="Heads up" />);
      const alert = screen.getByRole('status');
      expect(alert).toHaveClass('border-s-2', `border-s-${tone}`);
      expect(alert).not.toHaveClass('border-l-2');
      expect(alert).not.toHaveClass(`border-l-${tone}`);
    },
  );

  it('keeps the gap before the action on its start side, whichever side that is', () => {
    render(<Alert title="Token expires soon" action={<button type="button">Renew</button>} />);
    const slot = screen.getByRole('button', { name: 'Renew' }).parentElement;
    expect(slot).toHaveClass('ms-1');
    expect(slot).not.toHaveClass('ml-1');
  });

  it('has no a11y violations (info tone)', async () => {
    const { container } = render(
      <Alert tone="info" title="New version available" description="Reload to update." />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('dismiss', () => {
    it('renders a "Dismiss" button that calls onDismiss when clicked', async () => {
      const onDismiss = vi.fn();
      render(<Alert title="Token expires soon" onDismiss={onDismiss} />);
      await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('names the button with dismissLabel', async () => {
      const onDismiss = vi.fn();
      render(
        <Alert title="Token expires soon" onDismiss={onDismiss} dismissLabel="Hide warning" />,
      );
      expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Hide warning' }));
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('renders no dismiss button without onDismiss', () => {
      render(<Alert title="Token expires soon" />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('places the dismiss button after the action', () => {
      render(
        <Alert
          title="Token expires soon"
          onDismiss={() => {}}
          action={<button type="button">Renew</button>}
        />,
      );
      const [first, second] = screen.getAllByRole('button');
      expect(first).toHaveAccessibleName('Renew');
      expect(second).toHaveAccessibleName('Dismiss');
    });

    it('has no a11y violations when dismissible', async () => {
      const { container } = render(
        <Alert
          tone="warn"
          title="Token expires soon"
          description="Renew before Friday."
          onDismiss={() => {}}
          action={
            <>
              <button type="button">Renew</button>
              <button type="button">Remind me later</button>
            </>
          }
        />,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
