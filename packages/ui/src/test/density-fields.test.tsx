import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Input } from '../components/Input/Input';
import { SearchInput } from '../components/Input/SearchInput';
import { NumberInput } from '../components/NumberInput/NumberInput';
import { SelectRoot, SelectTrigger, SelectValue } from '../components/Select/Select';

import { resolvedSizes } from './resolve-styles';

/**
 * The sizes text fields render today, in pixels, per size and density. A
 * change that moves these sizes onto variables must keep every number here.
 */

/** The element that wraps a field's `<input>` and carries its chrome. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

describe('Input', () => {
  it.each([
    ['sm', { height: '28px', 'padding-inline': '8px', 'font-size': '12px' }],
    ['md', { height: '34px', 'padding-inline': '10px', 'font-size': '13px' }],
    ['lg', { height: '40px', 'padding-inline': '12px', 'font-size': '14px' }],
  ] as const)('comfortable %s', async (size, expected) => {
    render(<Input size={size} aria-label="Name" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('textbox')))).toMatchObject({
      ...expected,
      'border-radius': '8px',
      gap: '6px',
    });
  });

  it.each([
    ['sm', { height: '44px', 'padding-inline': '12px', 'font-size': '15px' }],
    ['md', { height: '52px', 'padding-inline': '14px', 'font-size': '15px' }],
    ['lg', { height: '56px', 'padding-inline': '16px', 'font-size': '17px' }],
  ] as const)('touch %s', async (size, expected) => {
    render(<Input size={size} density="touch" aria-label="Name" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('textbox')))).toMatchObject({
      ...expected,
      'border-radius': '12px',
    });
  });
});

describe('SearchInput', () => {
  it('comfortable', async () => {
    render(<SearchInput />);
    const input = screen.getByRole('searchbox');
    const wrapper = wrapperOf(input);
    expect(await resolvedSizes(wrapper)).toMatchObject({
      height: '36px',
      'padding-inline': '12px',
      'border-radius': '10px',
    });
    expect(await resolvedSizes(input)).toMatchObject({ 'font-size': '13px' });

    const glyph = await resolvedSizes(wrapper.querySelector('span')!);
    expect(glyph).toMatchObject({ 'line-height': '1' });
    expect(glyph).not.toHaveProperty('font-size');
  });

  it('touch', async () => {
    render(<SearchInput density="touch" />);
    const input = screen.getByRole('searchbox');
    const wrapper = wrapperOf(input);
    expect(await resolvedSizes(wrapper)).toMatchObject({
      height: '44px',
      'padding-inline': '14px',
      'border-radius': '12px',
    });
    expect(await resolvedSizes(input)).toMatchObject({ 'font-size': '15px' });

    const glyph = await resolvedSizes(wrapper.querySelector('span')!);
    expect(glyph).toMatchObject({ 'font-size': '18px' });
    expect(glyph).not.toHaveProperty('line-height');
  });
});

describe('SelectTrigger', () => {
  it.each([
    ['sm', { height: '28px', 'padding-inline': '8px', 'font-size': '12px' }],
    ['md', { height: '34px', 'padding-inline': '10px', 'font-size': '13px' }],
    ['lg', { height: '40px', 'padding-inline': '12px', 'font-size': '14px' }],
  ] as const)('%s', async (size, expected) => {
    render(
      <SelectRoot>
        <SelectTrigger size={size} aria-label="Fruit">
          <SelectValue placeholder="Pick one" />
        </SelectTrigger>
      </SelectRoot>,
    );
    expect(await resolvedSizes(screen.getByRole('combobox'))).toMatchObject({
      ...expected,
      'border-radius': '8px',
    });
  });
});

describe('NumberInput', () => {
  it.each([
    ['sm', { height: '28px', 'font-size': '12px' }],
    ['md', { height: '34px', 'font-size': '13px' }],
    ['lg', { height: '40px', 'font-size': '14px' }],
  ] as const)('%s', async (size, expected) => {
    render(<NumberInput size={size} aria-label="Guests" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('spinbutton')))).toMatchObject({
      ...expected,
      'border-radius': '8px',
    });
  });
});
