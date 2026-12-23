import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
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
    expect(glyph).toMatchObject({ 'font-size': '1em', 'line-height': '1' });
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
    expect(glyph).toMatchObject({ 'font-size': '18px', 'line-height': '1' });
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

/* ───── Inside a density scope ───── */

/** Renders `ui` inside an element that sets touch density. */
function renderInTouchScope(ui: ReactElement) {
  return render(<div data-density="touch">{ui}</div>);
}

describe('Input in a touch scope', () => {
  it.each([
    ['sm', { height: '44px', 'padding-inline': '12px', 'font-size': '15px' }],
    ['md', { height: '52px', 'padding-inline': '14px', 'font-size': '15px' }],
    ['lg', { height: '56px', 'padding-inline': '16px', 'font-size': '17px' }],
  ] as const)('with no density renders touch %s', async (size, expected) => {
    renderInTouchScope(<Input size={size} aria-label="Name" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('textbox')))).toMatchObject({
      ...expected,
      'border-radius': '12px',
    });
  });

  it.each([
    ['sm', { height: '28px', 'padding-inline': '8px', 'font-size': '12px' }],
    ['md', { height: '34px', 'padding-inline': '10px', 'font-size': '13px' }],
    ['lg', { height: '40px', 'padding-inline': '12px', 'font-size': '14px' }],
  ] as const)('with density="comfortable" renders comfortable %s', async (size, expected) => {
    renderInTouchScope(<Input size={size} density="comfortable" aria-label="Name" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('textbox')))).toMatchObject({
      ...expected,
      'border-radius': '8px',
      gap: '6px',
    });
  });
});

describe('Input density attribute', () => {
  it('density="touch" sets data-density="touch" on the wrapper', () => {
    render(<Input density="touch" aria-label="Name" />);
    expect(wrapperOf(screen.getByRole('textbox'))).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<Input aria-label="Name" />);
    expect(wrapperOf(screen.getByRole('textbox'))).not.toHaveAttribute('data-density');
  });
});

describe('SearchInput in a touch scope', () => {
  it('with no density renders its touch sizes', async () => {
    renderInTouchScope(<SearchInput />);
    const input = screen.getByRole('searchbox');
    const wrapper = wrapperOf(input);
    expect(await resolvedSizes(wrapper)).toMatchObject({
      height: '44px',
      'padding-inline': '14px',
      'border-radius': '12px',
    });
    expect(await resolvedSizes(input)).toMatchObject({ 'font-size': '15px' });
    expect(await resolvedSizes(wrapper.querySelector('span')!)).toMatchObject({
      'font-size': '18px',
      'line-height': '1',
    });
  });

  it('with no density keeps its 360px width and its ⌘K hint, hidden for a coarse pointer', () => {
    renderInTouchScope(<SearchInput />);
    const wrapper = wrapperOf(screen.getByRole('searchbox'));
    expect(wrapper.style.width).toBe('360px');
    expect(screen.getByText('⌘K')).toHaveClass('pointer-coarse:hidden');
  });

  it('with density="comfortable" renders its comfortable sizes', async () => {
    renderInTouchScope(<SearchInput density="comfortable" />);
    const input = screen.getByRole('searchbox');
    const wrapper = wrapperOf(input);
    expect(await resolvedSizes(wrapper)).toMatchObject({
      height: '36px',
      'padding-inline': '12px',
      'border-radius': '10px',
    });
    expect(await resolvedSizes(input)).toMatchObject({ 'font-size': '13px' });
    expect(await resolvedSizes(wrapper.querySelector('span')!)).toMatchObject({
      'font-size': '1em',
      'line-height': '1',
    });
  });
});

describe('SearchInput density attribute', () => {
  it('density="touch" sets data-density="touch" on the wrapper', () => {
    render(<SearchInput density="touch" />);
    expect(wrapperOf(screen.getByRole('searchbox'))).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<SearchInput />);
    expect(wrapperOf(screen.getByRole('searchbox'))).not.toHaveAttribute('data-density');
  });
});

describe('SelectTrigger in a touch scope', () => {
  it.each([
    ['sm', { height: '44px', 'padding-inline': '12px', 'font-size': '15px' }],
    ['md', { height: '52px', 'padding-inline': '14px', 'font-size': '15px' }],
    ['lg', { height: '56px', 'padding-inline': '16px', 'font-size': '17px' }],
  ] as const)('%s', async (size, expected) => {
    renderInTouchScope(
      <SelectRoot>
        <SelectTrigger size={size} aria-label="Fruit">
          <SelectValue placeholder="Pick one" />
        </SelectTrigger>
      </SelectRoot>,
    );
    expect(await resolvedSizes(screen.getByRole('combobox'))).toMatchObject({
      ...expected,
      'border-radius': '12px',
    });
  });
});

describe('NumberInput in a touch scope', () => {
  it.each([
    ['sm', { height: '44px', 'font-size': '15px' }],
    ['md', { height: '52px', 'font-size': '15px' }],
    ['lg', { height: '56px', 'font-size': '17px' }],
  ] as const)('%s', async (size, expected) => {
    renderInTouchScope(<NumberInput size={size} aria-label="Guests" />);
    expect(await resolvedSizes(wrapperOf(screen.getByRole('spinbutton')))).toMatchObject({
      ...expected,
      'border-radius': '12px',
    });
  });
});
