import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('joins conditional classes and lets a later utility win', () => {
    const hidden = false;
    expect(cn('px-2 py-1', hidden && 'hidden', 'px-4')).toBe('py-1 px-4');
  });

  it('keeps a text colour beside a token-named font size', () => {
    expect(cn('text-on-accent', 'text-m-body')).toBe('text-on-accent text-m-body');
    expect(cn('bg-accent text-on-accent h-touch text-m-body rounded-base')).toBe(
      'bg-accent text-on-accent h-touch text-m-body rounded-base',
    );
    expect(cn('text-text', 'text-body-lg')).toBe('text-text text-body-lg');
  });

  it('treats token-named radii as radii', () => {
    expect(cn('rounded-md', 'rounded-base')).toBe('rounded-base');
    expect(cn('rounded-full', 'rounded-m-card')).toBe('rounded-m-card');
  });

  it('treats token-named spacing as spacing', () => {
    expect(cn('h-[32px]', 'h-touch')).toBe('h-touch');
  });

  it('lets a later arbitrary font size replace a named one', () => {
    expect(cn('text-h1', 'text-[20px]')).toBe('text-[20px]');
  });

  it('keeps outline-hidden beside an outline colour under the same variant', () => {
    expect(cn('focus-visible:outline-hidden', 'focus-visible:outline-focus-ring')).toBe(
      'focus-visible:outline-hidden focus-visible:outline-focus-ring',
    );
  });

  it('lets a later outline-hidden replace outline-none', () => {
    expect(cn('outline-none', 'outline-hidden')).toBe('outline-hidden');
  });

  it('lets a later outline-none replace outline-hidden', () => {
    expect(cn('outline-hidden', 'outline-none')).toBe('outline-none');
  });

  it('lets a later z-index replace a named layer, and a named layer an earlier z-index', () => {
    // Without this a consumer's `className="z-[2000]"` on an overlay is kept beside `z-modal`,
    // and the named layer, which comes later in the stylesheet, wins.
    expect(cn('z-modal fixed', 'z-[2000]')).toBe('fixed z-[2000]');
    expect(cn('z-modal', 'z-50')).toBe('z-50');
    expect(cn('z-10', 'z-toast')).toBe('z-toast');
    expect(cn('z-modal', 'z-toast')).toBe('z-toast');
  });

  it('keeps outline-hidden under a variant beside a plain outline-none', () => {
    expect(cn('focus-visible:outline-hidden', 'outline-none')).toBe(
      'focus-visible:outline-hidden outline-none',
    );
  });
});

describe('cn knows every token key in globals.core.css', () => {
  const css = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../styles/globals.core.css'),
    'utf8',
  );

  // `--text-body--line-height` style modifiers are not utilities of their own.
  function keys(namespace: string): string[] {
    const found = new Set<string>();
    for (const match of css.matchAll(new RegExp(`--${namespace}-([a-z0-9-]+)\\s*:`, 'g'))) {
      if (!match[1]!.includes('--')) found.add(match[1]!);
    }
    return [...found];
  }

  const textKeys = keys('text');
  const radiusKeys = keys('radius').filter(
    (key) => !['xs', 'sm', 'md', 'lg', 'xl', 'full'].includes(key),
  );
  const spacingKeys = keys('spacing').filter((key) => key !== 'px' && !/^\d/.test(key));

  /** The named z-index layers: `globals.core.css` writes each as an `@utility z-<name>` rule. */
  const layerKeys = [...css.matchAll(/@utility z-([a-z0-9-]+)\s*\{/g)].map((match) => match[1]!);

  it('finds the token keys it checks', () => {
    expect(textKeys).toContain('m-body');
    expect(radiusKeys).toContain('base');
    expect(spacingKeys).toContain('touch');
    expect(layerKeys).toContain('modal');
  });

  it.each(layerKeys)('z-%s is a z-index: a later one replaces it, and it an earlier one', (key) => {
    expect(cn(`z-${key}`, 'z-[2000]')).toBe('z-[2000]');
    expect(cn('z-10', `z-${key}`)).toBe(`z-${key}`);
  });

  it.each(textKeys)('text-%s is a font size, not a colour', (key) => {
    expect(cn('text-text', `text-${key}`)).toBe(`text-text text-${key}`);
  });

  it.each(radiusKeys)('rounded-%s replaces an earlier radius', (key) => {
    expect(cn('rounded-md', `rounded-${key}`)).toBe(`rounded-${key}`);
  });

  it.each(spacingKeys)('h-%s replaces an earlier height', (key) => {
    expect(cn('h-1', `h-${key}`)).toBe(`h-${key}`);
  });
});

describe('physical and logical classes', () => {
  // Tailwind writes the rule for both sides (`mx-2`) first, then the logical side (`ms-4`), then
  // the physical side (`ml-4`). Two of them kept side by side are decided by that order, not by
  // which came later in `cn()`, so each must remove the ones it overrides.

  // A component's `ml-4` gives way to a caller's `mx-2` today. Its `ms-4` must too.
  it.each([
    ['ms-4', 'mx-2', 'mx-2'],
    ['ps-3', 'px-0', 'px-0'],
    ['pe-3', 'px-0', 'px-0'],
    ['start-2', 'inset-x-0', 'inset-x-0'],
    ['border-s', 'border-x-0', 'border-x-0'],
    ['border-s-accent', 'border-x-transparent', 'border-x-transparent'],
    ['scroll-ms-2', 'scroll-mx-0', 'scroll-mx-0'],
  ])(
    '%s then %s gives %s: a class for both sides replaces a logical side',
    (base, over, merged) => {
      expect(cn(base, over)).toBe(merged);
    },
  );

  it.each([
    ['ms-auto', 'ml-0', 'ml-0'],
    ['ml-0', 'ms-auto', 'ms-auto'],
    ['ps-2', 'pl-4', 'pl-4'],
    ['start-2', 'left-0', 'left-0'],
    ['end-5', 'right-0', 'right-0'],
    ['border-s', 'border-l-0', 'border-l-0'],
    ['border-s-accent', 'border-l-err', 'border-l-err'],
    ['rounded-s-md', 'rounded-l-none', 'rounded-l-none'],
    ['after:left-1/2', 'after:start-auto', 'after:start-auto'],
  ])('%s then %s gives %s: the later of two twins replaces the earlier', (base, over, merged) => {
    expect(cn(base, over)).toBe(merged);
  });

  it.each([
    // One side after the class for both sides narrows it, as `mx-2 ml-4` does.
    ['mx-2', 'ms-4', 'mx-2 ms-4'],
    ['px-3', 'pe-1', 'px-3 pe-1'],
    ['inset-x-0', 'start-2', 'inset-x-0 start-2'],
    // Opposite sides.
    ['ms-2', 'mr-4', 'ms-2 mr-4'],
    ['ps-2', 'pr-4', 'ps-2 pr-4'],
    ['left-0', 'right-0', 'left-0 right-0'],
    ['start-0', 'right-0', 'start-0 right-0'],
    // A width beside a colour.
    ['border-s', 'border-l-err', 'border-s border-l-err'],
    // Different variants.
    ['ms-2', 'md:ml-4', 'ms-2 md:ml-4'],
  ])('%s then %s gives %s: both stay', (base, over, merged) => {
    expect(cn(base, over)).toBe(merged);
  });
});
