import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { Checkbox } from '../components/Checkbox/Checkbox';
import { Radio, RadioGroup } from '../components/Radio/Radio';
import { Switch } from '../components/Switch/Switch';
import { TOGGLE_TAP_AREA } from '../utils/tap-area';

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

/** Renders `ui` inside a touch scope, as an app or a section of one sets it. */
function renderInTouchScope(ui: ReactElement) {
  return render(<div data-density="touch">{ui}</div>);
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
      { height: '20px', width: '36px' },
      { height: '16px', width: '16px' },
      '16px',
    ],
    ['touch', 'sm', { height: '26px', width: '44px' }, { height: '22px', width: '22px' }, '18px'],
    ['touch', 'md', { height: '30px', width: '50px' }, { height: '26px', width: '26px' }, '20px'],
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

  it.each([
    [
      'no prop',
      undefined,
      'sm',
      { height: '26px', width: '44px' },
      { height: '22px', width: '22px' },
      '18px',
      '15px',
    ],
    [
      'no prop',
      undefined,
      'md',
      { height: '30px', width: '50px' },
      { height: '26px', width: '26px' },
      '20px',
      '15px',
    ],
    [
      'density="comfortable"',
      'comfortable',
      'sm',
      { height: '16px', width: '28px' },
      { height: '12px', width: '12px' },
      '12px',
      '13px',
    ],
    [
      'density="comfortable"',
      'comfortable',
      'md',
      { height: '20px', width: '36px' },
      { height: '16px', width: '16px' },
      '16px',
      '13px',
    ],
  ] as const)(
    '%s, %s inside a touch scope',
    async (_case, density, size, track, thumb, travel, fontSize) => {
      renderInTouchScope(<Switch density={density} size={size} label="Wi-Fi" />);
      const trackEl = screen.getByRole('switch');
      const thumbEl = childOf(trackEl, 'span');
      expect(await resolvedSizes(trackEl)).toMatchObject(track);
      expect(await resolvedSizes(thumbEl)).toMatchObject(thumb);
      expect(
        await resolvedVariant(thumbEl, 'data-[state=checked]:translate-x-', '--tw-translate-x'),
      ).toBe(travel);
      expect(await resolvedSizes(screen.getByText('Wi-Fi'))).toMatchObject({
        'font-size': fontSize,
      });
    },
  );

  it('sets data-density on its root only when the prop is given', () => {
    const { unmount } = render(<Switch density="touch" label="Wi-Fi" />);
    expect(parentOf(screen.getByRole('switch'))).toHaveAttribute('data-density', 'touch');
    unmount();
    render(<Switch label="Wi-Fi" />);
    expect(parentOf(screen.getByRole('switch'))).not.toHaveAttribute('data-density');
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

  it('comfortable, no minimum row height', async () => {
    render(<Checkbox checked label="Remember me" />);
    expect(await resolvedSizes(parentOf(screen.getByRole('checkbox')))).toMatchObject({
      'min-height': 'auto',
    });
  });

  it.each([
    [
      'no prop',
      undefined,
      { gap: '12px', 'min-height': '44px' },
      { height: '22px', width: '22px', 'border-radius': '6px', 'border-width': '1.5px' },
      '14px',
      '15px',
    ],
    [
      'density="comfortable"',
      'comfortable',
      { gap: '8px', 'min-height': 'auto' },
      { height: '16px', width: '16px', 'border-radius': '4px', 'border-width': '1px' },
      '11px',
      '13px',
    ],
  ] as const)(
    '%s inside a touch scope',
    async (_case, density, wrapper, boxSizes, markSize, labelSize) => {
      renderInTouchScope(<Checkbox checked density={density} label="Remember me" />);
      const box = screen.getByRole('checkbox');
      expect(await resolvedSizes(parentOf(box))).toMatchObject(wrapper);
      expect(await resolvedSizes(box)).toMatchObject(boxSizes);
      const mark = await resolvedSizes(childOf(box, 'span'));
      expect(mark).toMatchObject({ 'font-size': markSize });
      expect(mark).not.toHaveProperty('line-height');
      expect(await resolvedSizes(screen.getByText('Remember me'))).toMatchObject({
        'font-size': labelSize,
      });
    },
  );

  it('sets data-density on its root only when the prop is given', () => {
    const { unmount } = render(<Checkbox density="touch" label="Remember me" />);
    expect(parentOf(screen.getByRole('checkbox'))).toHaveAttribute('data-density', 'touch');
    unmount();
    render(<Checkbox label="Remember me" />);
    expect(parentOf(screen.getByRole('checkbox'))).not.toHaveAttribute('data-density');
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

  it('item, dot and label inside a touch scope', async () => {
    renderInTouchScope(
      <RadioGroup defaultValue="team" aria-label="Visibility">
        <Radio value="team" label="Everyone on team" />
      </RadioGroup>,
    );
    const item = screen.getByRole('radio');
    expect(await resolvedSizes(parentOf(item))).toMatchObject({
      gap: '12px',
      'min-height': '44px',
    });
    expect(await resolvedSizes(item)).toMatchObject({
      height: '22px',
      width: '22px',
      'border-width': '1.5px',
    });
    expect(await resolvedSizes(childOf(item, 'span'))).toMatchObject({
      height: '10px',
      width: '10px',
    });
    expect(await resolvedSizes(screen.getByText('Everyone on team'))).toMatchObject({
      'font-size': '15px',
    });
  });
});

describe('the area that takes a press', () => {
  const toggles = [
    ['switch', <Switch key="switch" label="Wi-Fi" />],
    ['switch', <Switch key="switch-sm" size="sm" label="Wi-Fi" />],
    ['checkbox', <Checkbox key="checkbox" label="Remember me" />],
    [
      'radio',
      <RadioGroup key="radio" aria-label="Visibility">
        <Radio value="team" label="Everyone on team" />
      </RadioGroup>,
    ],
  ] as const;

  async function areaOf(control: HTMLElement) {
    return {
      height: await resolvedVariant(control, 'after:h-', 'height'),
      width: await resolvedVariant(control, 'after:w-', 'width'),
    };
  }

  it.each(toggles)('%s: is centred on the control', (role, ui) => {
    render(ui);
    expect(screen.getByRole(role)).toHaveClass('relative', ...TOGGLE_TAP_AREA.split(' '));
  });

  it.each(toggles)('%s: is at least 24px, and 44px inside a touch scope', async (role, ui) => {
    const { unmount } = render(ui);
    expect(await areaOf(screen.getByRole(role))).toEqual({
      height: 'max(100%, 24px)',
      width: 'max(100%, 24px)',
    });
    unmount();
    renderInTouchScope(ui);
    expect(await areaOf(screen.getByRole(role))).toEqual({
      height: 'max(100%, 44px)',
      width: 'max(100%, 44px)',
    });
  });

  it.each([
    ['comfortable', 'auto'],
    ['touch', '44px'],
  ] as const)('a switch has the minimum row height, %s', async (density, minHeight) => {
    render(<Switch density={density} label="Wi-Fi" />);
    expect(await resolvedSizes(parentOf(screen.getByRole('switch')))).toMatchObject({
      'min-height': minHeight,
    });
  });
});
