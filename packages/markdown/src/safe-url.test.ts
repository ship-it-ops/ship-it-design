import { describe, expect, it } from 'vitest';

import { isExternalUrl, safeUrl } from './safe-url';
import { fastestCpuMs } from './test/cpu-time';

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

  it('keeps the spaces and control characters inside a kept address', () => {
    expect(safeUrl(' /a b\u0001c ')).toBe('/a b\u0001c');
  });

  it('returns an empty string for an address of only spaces and control characters', () => {
    expect(safeUrl(' \u0000\u001f ')).toBe('');
  });

  it('reads an address with 50,000 spaces inside it in under 200 ms', () => {
    // Markdown text is often written by someone else, and an address in it can be any length.
    // Trimming with a pattern that ends in `+$` tries the trailing run again from every space
    // inside the address, which took seconds for this one.
    const url = `/a${' '.repeat(50_000)}b`;
    // Processor time, the fastest of three runs: a slow trim uses it on every run, while a busy
    // machine only makes the work wait. The limit stays where it is; do not raise it.
    let kept = '';
    const ms = fastestCpuMs(() => {
      kept = safeUrl(url);
    });
    expect(kept).toBe(url);
    expect(ms).toBeLessThan(200);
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
