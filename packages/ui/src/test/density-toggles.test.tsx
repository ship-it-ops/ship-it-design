import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Checkbox } from '../components/Checkbox/Checkbox';
import { Radio, RadioGroup } from '../components/Radio/Radio';
import { Switch } from '../components/Switch/Switch';

import { resolvedSizes, resolvedVariant } from './resolve-styles';

/**
 * The sizes toggles render today, in pixels, per size and density. A change
 * that moves these sizes onto variables must keep every number here.
 */

function childOf(element: HTMLElement, selector: string): HTMLElement {
  const child = element.querySelector<HTMLElement>(selector);
  if (!child) throw new Error(`No \`${selector}\` inside the element.`);
  return child;
}

function parentOf(element: HTMLElement): HTMLElement {
  const parent = element.parentElement;
  if (!parent) throw new Error('The element has no parent.');
  return parent;
}

describe('Switch', () => {
  it.each([
    [
      'comfortable',
      'sm',
      { height: '16px', width: '28px' },
      { height: '12px', width: '12px' },
      '12px',
    ],
    [
      'comfortable',
      'md',
      { height: '22px', width: '36px' },
      { height: '16px', width: '16px' },
      '16px',
    ],
    ['touch', 'sm', { height: '26px', width: '44px' }, { height: '22px', width: '22px' }, '18px'],
    ['touch', 'md', { height: '30px', width: '50px' }, { height: '26px', width: '26px' }, '22px'],
  ] as const)('%s %s', async (density, size, track, thumb, travel) => {
    render(<Switch density={density} size={size} label="Wi-Fi" />);
    const trackEl = screen.getByRole('switch');
    const thumbEl = childOf(trackEl, 'span');
    expect(await resolvedSizes(trackEl)).toMatchObject(track);
    expect(await resolvedSizes(thumbEl)).toMatchObject(thumb);
    expect(
      await resolvedVariant(thumbEl, 'data-[state=checked]:translate-x-', '--tw-translate-x'),
    ).toBe(travel);
  });

  it.each([
    ['comfortable', '13px'],
    ['touch', '15px'],
  ] as const)('label, %s', async (density, fontSize) => {
    render(<Switch density={density} label="Wi-Fi" />);
    expect(await resolvedSizes(screen.getByText('Wi-Fi'))).toMatchObject({
      'font-size': fontSize,
    });
  });
});

describe('Checkbox', () => {
  it('comfortable', async () => {
    render(<Checkbox checked label="Remember me" />);
    const box = screen.getByRole('checkbox');
    expect(await resolvedSizes(parentOf(box))).toMatchObject({ gap: '8px' });
    expect(await resolvedSizes(box)).toMatchObject({
      height: '16px',
      width: '16px',
      'border-radius': '4px',
      'border-width': '1px',
    });
    const mark = await resolvedSizes(childOf(box, 'span'));
    expect(mark).toMatchObject({ 'font-size': '11px' });
    expect(mark).not.toHaveProperty('line-height');
    expect(await resolvedSizes(screen.getByText('Remember me'))).toMatchObject({
      'font-size': '13px',
    });
  });

  it('touch', async () => {
    render(<Checkbox checked density="touch" label="Remember me" />);
    const box = screen.getByRole('checkbox');
    expect(await resolvedSizes(parentOf(box))).toMatchObject({
      gap: '12px',
      'min-height': '44px',
    });
    expect(await resolvedSizes(box)).toMatchObject({
      height: '22px',
      width: '22px',
      'border-radius': '6px',
      'border-width': '1.5px',
    });
    const mark = await resolvedSizes(childOf(box, 'span'));
    expect(mark).toMatchObject({ 'font-size': '14px' });
    expect(mark).not.toHaveProperty('line-height');
    expect(await resolvedSizes(screen.getByText('Remember me'))).toMatchObject({
      'font-size': '15px',
    });
  });
});

describe('Radio', () => {
  it('item, dot and label', async () => {
    render(
      <RadioGroup defaultValue="team" aria-label="Visibility">
        <Radio value="team" label="Everyone on team" />
      </RadioGroup>,
    );
    const item = screen.getByRole('radio');
    expect(await resolvedSizes(parentOf(item))).toMatchObject({ gap: '8px' });
    expect(await resolvedSizes(item)).toMatchObject({
      height: '16px',
      width: '16px',
      'border-width': '1px',
    });
    expect(await resolvedSizes(childOf(item, 'span'))).toMatchObject({
      height: '7px',
      width: '7px',
    });
    expect(await resolvedSizes(screen.getByText('Everyone on team'))).toMatchObject({
      'font-size': '13px',
    });
  });
});
