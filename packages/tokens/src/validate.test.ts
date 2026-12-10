import { describe, expect, it } from 'vitest';

import { isSafeCssValue, isValidCssColor, isValidCssLength, isValidCssShadow } from './validate';

describe('isValidCssColor', () => {
  it.each([
    '#fff',
    '#ffffff',
    '#ffffffff',
    'rgb(0, 0, 0)',
    'rgba(0,0,0,0.5)',
    'hsl(200, 50%, 50%)',
    'oklch(0.5 0.1 200)',
    'oklab(0.5 0.1 -0.1)',
    'lab(50 20 -30)',
    'lch(50 30 200)',
    'color(display-p3 1 0 0)',
    'color-mix(in oklab, oklch(0.7 0.1 200), #fff 20%)',
    'transparent',
    'currentColor',
    'red',
    'var(--color-accent-text)',
    'var(--brand-500)',
  ])('accepts %s', (value) => {
    expect(isValidCssColor(value)).toBe(true);
  });

  it.each([
    '',
    '   ',
    'not-a-color',
    '#ggg',
    '#1234567',
    'rgb(',
    'oklch(0.5',
    'var(--color-accent, red)',
    'var(--)',
    'var(color-accent)',
  ])('rejects %s', (value) => {
    expect(isValidCssColor(value)).toBe(false);
  });
});

describe('isSafeCssValue', () => {
  it.each([
    '#fff',
    '"Söhne", system-ui, sans-serif',
    '0 1px 2px rgba(0,0,0,0.3)',
    'calc(1px + 2px)',
    'calc(1px + min(2px, 1rem))',
    '"Space Grotesk Variable", system-ui, sans-serif',
    '0 2px 8px rgba(27, 21, 48, 0.1)',
    'var(--color-accent-text)',
    '"a (b", serif',
    // An escaped quote inside a string does not close it.
    '"a \\" b", serif',
    "'a \\' b', serif",
  ])('accepts %s', (value) => {
    expect(isSafeCssValue(value)).toBe(true);
  });

  it.each([
    'red; background: url(x)',
    'Inter }',
    '{',
    'calc(1px);}',
    '4px /* note */',
    'calc(min(1px)',
    'min(1px))',
    ')(',
    '"Unclosed, serif',
    "'Unclosed, serif",
    'a[b',
    'a]b[',
    '4px\\',
    // Outside quotes a backslash escapes the next character, so the bracket
    // after it does not close the function.
    'calc(\\)',
    'rgb(\\)',
    '0 1px 2px rgb(\\)',
    // A raw line break ends a CSS string, putting the quotes out of step.
    '"Inter\n(", serif',
    'a\rb',
    'a\fb',
  ])('rejects %j', (value) => {
    expect(isSafeCssValue(value)).toBe(false);
  });
});

describe('isValidCssLength', () => {
  it.each([
    '0',
    '6px',
    '0.5rem',
    '.25em',
    '50%',
    '9999px',
    'calc(1px + 0.5rem)',
    'var(--radius-md)',
  ])('accepts %s', (value) => {
    expect(isValidCssLength(value)).toBe(true);
  });

  it.each(['', '12', '6 px', '6pt', 'calc(1px);}', 'var(--radius-md, 4px)', 'large', '-'])(
    'rejects %s',
    (value) => {
      expect(isValidCssLength(value)).toBe(false);
    },
  );
});

describe('isValidCssShadow', () => {
  it.each([
    'none',
    'NONE',
    '0 1px 2px rgba(0,0,0,0.3)',
    '0 4px 24px rgba(0,0,0,0.4), 0 1px 2px rgba(0,0,0,0.3)',
    'inset 0 0 0 1px var(--color-border)',
  ])('accepts %s', (value) => {
    expect(isValidCssShadow(value)).toBe(true);
  });

  it.each(['', '   ', 'none, 0 1px 2px #000', '0 1px 2px #000, None', '0 1px 2px #000,'])(
    'rejects %s',
    (value) => {
      expect(isValidCssShadow(value)).toBe(false);
    },
  );
});
