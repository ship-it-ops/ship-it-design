import { describe, expect, it } from 'vitest';

import { isExternalUrl, safeUrl } from './safe-url';

describe('safeUrl', () => {
  it.each([
    'https://a.example',
    'HTTP://A.EXAMPLE',
    '//a.example/x',
    '/a:b',
    './a',
    'a/b:c',
    '?q=a:b',
    '#frag',
    'mailto:a@b.example',
    'tel:+15550100',
  ])('keeps `%s`', (url) => {
    expect(safeUrl(url)).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'java\nscript:alert(1)',
    ' \tjavascript:alert(1)',
    'java\tscript:alert(1)',
    '\u0000javascript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    'file:///etc/passwd',
    'irc://x',
  ])('drops %j', (url) => {
    expect(safeUrl(url)).toBe('');
  });

  it('trims leading and trailing spaces and control characters from a kept address', () => {
    expect(safeUrl('  /docs\u0001 ')).toBe('/docs');
  });
});

describe('isExternalUrl', () => {
  it.each([
    'https://a',
    '//a',
    'http:a.example',
    'HTTPS:/a.example',
    '\\\\a.example',
    ' https://a',
  ])('`%s` is external', (url) => {
    expect(isExternalUrl(url)).toBe(true);
  });

  it.each(['/a', '#a', 'mailto:a@b.example', 'tel:+15550100', './a', 'a/b:c', ''])(
    '`%s` is not external',
    (url) => {
      expect(isExternalUrl(url)).toBe(false);
    },
  );
});
