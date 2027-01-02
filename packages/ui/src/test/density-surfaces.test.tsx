import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { Button } from '../components/Button/Button';
import { Card, CardLink } from '../components/Card/Card';
import { Chip } from '../components/Chip/Chip';

import { resolvedSizes } from './resolve-styles';

/**
 * The sizes chips and cards render today, in pixels, per density. A change
 * that moves these sizes onto variables must keep every number here.
 */

function firstChild(element: HTMLElement): HTMLElement {
  const child = element.firstElementChild;
  if (!(child instanceof HTMLElement)) throw new Error('The element has no child element.');
  return child;
}

describe('Chip', () => {
  it.each([
    [
      'comfortable',
      {
        height: '26px',
        'padding-block': '4px',
        'padding-inline-end': '4px',
        'padding-inline-start': '10px',
        'font-size': '12px',
        gap: '6px',
      },
      '10px',
      { height: '18px', width: '18px', 'font-size': '10px' },
    ],
    [
      'touch',
      {
        height: '32px',
        'padding-block': '5px',
        'padding-inline-end': '6px',
        'padding-inline-start': '12px',
        'font-size': '12px',
      },
      '12px',
      { height: '22px', width: '22px', 'font-size': '12px' },
    ],
  ] as const)('%s', async (density, root, iconFontSize, remove) => {
    render(
      <Chip data-testid="chip" density={density} icon="@" onRemove={() => {}}>
        Owner
      </Chip>,
    );
    const chip = screen.getByTestId('chip');
    expect(await resolvedSizes(chip)).toMatchObject(root);
    expect(await resolvedSizes(firstChild(chip))).toMatchObject({ 'font-size': iconFontSize });

    const removeSizes = await resolvedSizes(screen.getByRole('button', { name: 'Remove Owner' }));
    expect(removeSizes).toMatchObject(remove);
    expect(removeSizes).not.toHaveProperty('line-height');
  });
});

describe('Card', () => {
  it.each([
    ['comfortable', { 'border-radius': '10px', padding: '18px' }],
    ['touch', { 'border-radius': '16px', padding: '16px' }],
  ] as const)('%s', async (density, root) => {
    render(
      <Card
        data-testid="card"
        density={density}
        title="Deploys"
        description="Last seven days"
        footer="Updated now"
      />,
    );
    expect(await resolvedSizes(screen.getByTestId('card'))).toMatchObject(root);
    expect(await resolvedSizes(screen.getByText('Deploys'))).toMatchObject({ 'font-size': '14px' });
    expect(await resolvedSizes(screen.getByText('Last seven days'))).toMatchObject({
      'font-size': '12px',
      'line-height': '1.55',
    });
    expect(await resolvedSizes(screen.getByText('Updated now'))).toMatchObject({
      'font-size': '11px',
    });
  });
});

describe('CardLink', () => {
  it.each([
    ['comfortable', { 'border-radius': '10px', padding: '18px' }],
    ['touch', { 'border-radius': '16px', padding: '16px' }],
  ] as const)('%s', async (density, root) => {
    render(<CardLink href="#deploys" density={density} title="Deploys" />);
    expect(await resolvedSizes(screen.getByRole('link'))).toMatchObject(root);
  });
});

/* ───── Inside a density scope ───── */

/** Renders `ui` inside an element that sets touch density. */
function renderInTouchScope(ui: ReactElement) {
  return render(<div data-density="touch">{ui}</div>);
}

describe('Chip in a touch scope', () => {
  it('with no density renders its touch sizes', async () => {
    renderInTouchScope(
      <Chip data-testid="chip" icon="@" onRemove={() => {}}>
        Owner
      </Chip>,
    );
    const chip = screen.getByTestId('chip');
    expect(await resolvedSizes(chip)).toMatchObject({
      height: '32px',
      'padding-block': '5px',
      'padding-inline-end': '6px',
      'padding-inline-start': '12px',
      'font-size': '12px',
    });
    expect(await resolvedSizes(firstChild(chip))).toMatchObject({ 'font-size': '12px' });

    const removeSizes = await resolvedSizes(screen.getByRole('button', { name: 'Remove Owner' }));
    expect(removeSizes).toMatchObject({ height: '22px', width: '22px', 'font-size': '12px' });
    expect(removeSizes).not.toHaveProperty('line-height');
  });

  it('with density="comfortable" renders its comfortable sizes', async () => {
    renderInTouchScope(
      <Chip data-testid="chip" density="comfortable" icon="@" onRemove={() => {}}>
        Owner
      </Chip>,
    );
    const chip = screen.getByTestId('chip');
    expect(await resolvedSizes(chip)).toMatchObject({
      height: '26px',
      'padding-block': '4px',
      'padding-inline-end': '4px',
      'padding-inline-start': '10px',
      'font-size': '12px',
      gap: '6px',
    });
    expect(await resolvedSizes(firstChild(chip))).toMatchObject({ 'font-size': '10px' });

    const removeSizes = await resolvedSizes(screen.getByRole('button', { name: 'Remove Owner' }));
    expect(removeSizes).toMatchObject({ height: '18px', width: '18px', 'font-size': '10px' });
    expect(removeSizes).not.toHaveProperty('line-height');
  });
});

describe('Chip density attribute', () => {
  it('density="touch" sets data-density="touch" on the root', () => {
    render(
      <Chip data-testid="chip" density="touch">
        Owner
      </Chip>,
    );
    expect(screen.getByTestId('chip')).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<Chip data-testid="chip">Owner</Chip>);
    expect(screen.getByTestId('chip')).not.toHaveAttribute('data-density');
  });
});

describe('Card in a touch scope', () => {
  it.each([
    [
      'with no density renders its touch sizes',
      undefined,
      { 'border-radius': '16px', padding: '16px' },
    ],
    [
      'with density="comfortable" renders its comfortable sizes',
      'comfortable',
      { 'border-radius': '10px', padding: '18px' },
    ],
  ] as const)('%s', async (_, density, root) => {
    renderInTouchScope(
      <Card
        data-testid="card"
        density={density}
        title="Deploys"
        description="Last seven days"
        footer="Updated now"
      />,
    );
    expect(await resolvedSizes(screen.getByTestId('card'))).toMatchObject(root);
    expect(await resolvedSizes(screen.getByText('Deploys'))).toMatchObject({ 'font-size': '14px' });
    expect(await resolvedSizes(screen.getByText('Last seven days'))).toMatchObject({
      'font-size': '12px',
      'line-height': '1.55',
    });
    expect(await resolvedSizes(screen.getByText('Updated now'))).toMatchObject({
      'font-size': '11px',
    });
  });
});

describe('Card density attribute', () => {
  it('density="touch" sets data-density="touch" on the root', () => {
    render(<Card data-testid="card" density="touch" />);
    expect(screen.getByTestId('card')).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<Card data-testid="card" />);
    expect(screen.getByTestId('card')).not.toHaveAttribute('data-density');
  });

  it('a button with no density inside a touch card takes its scope from the card', () => {
    render(
      <Card data-testid="card" density="touch">
        <Button>Save</Button>
      </Card>,
    );
    expect(screen.getByRole('button', { name: 'Save' }).closest('[data-density]')).toBe(
      screen.getByTestId('card'),
    );
  });
});

describe('CardLink in a touch scope', () => {
  it.each([
    [
      'with no density renders its touch sizes',
      undefined,
      { 'border-radius': '16px', padding: '16px' },
    ],
    [
      'with density="comfortable" renders its comfortable sizes',
      'comfortable',
      { 'border-radius': '10px', padding: '18px' },
    ],
  ] as const)('%s', async (_, density, root) => {
    renderInTouchScope(<CardLink href="#deploys" density={density} title="Deploys" />);
    expect(await resolvedSizes(screen.getByRole('link'))).toMatchObject(root);
  });
});

describe('CardLink density attribute', () => {
  it('density="touch" sets data-density="touch" on the root', () => {
    render(<CardLink href="#deploys" density="touch" title="Deploys" />);
    expect(screen.getByRole('link')).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<CardLink href="#deploys" title="Deploys" />);
    expect(screen.getByRole('link')).not.toHaveAttribute('data-density');
  });
});
