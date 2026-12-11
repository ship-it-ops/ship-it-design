import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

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
        'padding-right': '4px',
        'padding-left': '10px',
        'font-size': '12px',
        gap: '6px',
      },
      '10px',
      { height: '18px', width: '18px', 'font-size': '10px' },
    ],
    [
      'touch',
      {
        height: '40px',
        'padding-block': '5px',
        'padding-right': '6px',
        'padding-left': '12px',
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

    const removeSizes = await resolvedSizes(screen.getByRole('button', { name: 'Remove' }));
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
