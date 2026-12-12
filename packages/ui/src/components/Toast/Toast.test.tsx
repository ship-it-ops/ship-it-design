import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { ToastProvider, useToast, type ToastVariant } from './Toast';

function Trigger() {
  const { toast } = useToast();
  return <button onClick={() => toast({ title: 'Hello', description: 'World' })}>fire</button>;
}

function InfoTrigger() {
  const { toast } = useToast();
  return <button onClick={() => toast({ variant: 'info', title: 'Heads up' })}>fire info</button>;
}

function VariantTrigger({ variant }: { variant: ToastVariant }) {
  const { toast } = useToast();
  return (
    <button onClick={() => toast({ variant, title: `A ${variant} toast` })}>fire {variant}</button>
  );
}

/** The classes on `element` that set a text colour or size. */
const textClasses = (element: Element | null | undefined) =>
  Array.from(element?.classList ?? []).filter((name) => name.startsWith('text-'));

describe('Toast', () => {
  it('shows toast on demand', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire'));
    expect(await screen.findByText('Hello')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { baseElement } = render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    // Fire the toast first — without this, axe runs against an empty Radix
    // viewport and never evaluates the live region, dismiss button, or contrast.
    await userEvent.click(screen.getByText('fire'));
    await screen.findByText('Hello');
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('draws the info variant with the info role', async () => {
    render(
      <ToastProvider>
        <InfoTrigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire info'));
    const title = await screen.findByText('Heads up');
    const root = title.closest('li');
    expect(root).toHaveClass('border-l-info');
    const glyph = root?.querySelector('.text-info');
    const icon = glyph?.querySelector('svg');
    expect(icon).toBeInTheDocument();
    expect(textClasses(icon)).toEqual([]);
    expect(glyph).not.toHaveTextContent('ℹ');
  });

  it.each<ToastVariant>(['default', 'info', 'ok', 'warn', 'err'])(
    'draws the %s variant glyph as an icon hidden from screen readers',
    async (variant) => {
      render(
        <ToastProvider>
          <VariantTrigger variant={variant} />
        </ToastProvider>,
      );
      await userEvent.click(screen.getByText(`fire ${variant}`));
      const title = await screen.findByText(`A ${variant} toast`);
      const glyph = title.closest('li')?.querySelector(':scope > span');
      expect(glyph).toHaveAttribute('aria-hidden', 'true');
      const icon = glyph?.querySelector('svg');
      expect(icon).toBeInTheDocument();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(glyph?.textContent).toBe('');
    },
  );

  it('has no a11y violations (info variant)', async () => {
    const { baseElement } = render(
      <ToastProvider>
        <InfoTrigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText('fire info'));
    await screen.findByText('Heads up');
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
