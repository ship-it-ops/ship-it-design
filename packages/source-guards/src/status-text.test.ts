import { describe, expect, it } from 'vitest';

import { baseStatusTextUses, statusTextMismatches } from './status-text';

describe('status-coloured text', () => {
  it('matches a base status role, with a variant prefix or an opacity suffix', () => {
    const sample = [
      '<span className="text-ok" />',
      '<span className="hover:text-err" />',
      "warn: 'text-warn/80',",
      "info: 'text-info',",
    ].join('\n');
    expect(baseStatusTextUses(sample)).toHaveLength(4);
  });

  it('counts two uses on one line as two', () => {
    const line = '<span className={failed ? "text-err" : "hover:text-ok/80"} />';
    expect(baseStatusTextUses(line)).toEqual(['text-err', 'text-ok']);
    const allowed = { 'Listed.tsx': { count: 1, reason: 'an icon' } };
    expect(statusTextMismatches({ 'Listed.tsx': line }, allowed)).toEqual([
      'Listed.tsx: 2 base status text use(s), allow-list says 1',
    ]);
  });

  it.each([
    ['a bracket class', '<span className="text-[var(--color-ok)]" />'],
    [
      'a bracket class with a variant prefix',
      '<span className="hover:text-[var(--color-warn)]" />',
    ],
    ['the parenthesis shorthand', '<span className="text-(--color-err)" />'],
    ['an inline style in single quotes', "<span style={{ color: 'var(--color-info)' }} />"],
    ['an inline style in double quotes', '<span style={{ color: "var(--color-ok)" }} />'],
    ['a bracket class with a colour hint', '<span className="text-[color:var(--color-ok)]" />'],
    [
      'the parenthesis shorthand with a colour hint',
      '<span className="text-(color:--color-warn)" />',
    ],
    ['an inline style in backticks', '<span style={{ color: `var(--color-err)` }} />'],
    ['a bracket class with a fallback', '<span className="text-[var(--color-ok,red)]" />'],
    [
      'a bracket class with a colour hint and a fallback',
      '<span className="text-[color:var(--color-info,_rgb(0_0_0))]" />',
    ],
    ['the parenthesis shorthand with a fallback', '<span className="text-(--color-err,red)" />'],
    [
      'the parenthesis shorthand with a colour hint and a fallback',
      '<span className="text-(color:--color-ok,red)" />',
    ],
    [
      'an inline style in single quotes with a fallback',
      "<span style={{ color: 'var(--color-ok, red)' }} />",
    ],
    [
      'an inline style in double quotes with a fallback',
      '<span style={{ color: "var(--color-info, red)" }} />',
    ],
    [
      'an inline style in backticks with a fallback',
      '<span style={{ color: `var(--color-warn, rgb(0 0 0))` }} />',
    ],
  ])('matches a base status colour read through %s', (_form, line) => {
    expect(baseStatusTextUses(line)).toHaveLength(1);
  });

  it('does not match a text role, an on-fill role or a non-text status class', () => {
    const sample = [
      '<span className="text-ok-text" />',
      '<span className="text-err-fg" />',
      '<span className="hover:text-warn-text text-info-text" />',
      '<span className="bg-ok border-l-err" />',
    ].join('\n');
    expect(baseStatusTextUses(sample)).toEqual([]);
  });

  it('does not match a text role or a status fill read through a variable', () => {
    const sample = [
      '<span className="text-[var(--color-ok-text)]" />',
      '<span className="text-(--color-warn-text)" />',
      "<span style={{ color: 'var(--color-ok-text)' }} />",
      '<span style={{ color: "var(--color-err-text)" }} />',
      '<span className="text-[color:var(--color-ok-text)]" />',
      '<span className="text-(color:--color-warn-text)" />',
      '<span style={{ color: `var(--color-err-text)` }} />',
      '<span className="text-[var(--color-info-text,red)] text-(--color-ok-text,red)" />',
      "<span style={{ color: 'var(--color-ok-text, red)' }} />",
      '<span className="bg-[var(--color-ok)] border-(--color-err)" />',
      "<span style={{ backgroundColor: 'var(--color-info)' }} />",
      "<span style={{ borderColor: 'var(--color-warn)' }} />",
    ].join('\n');
    expect(baseStatusTextUses(sample)).toEqual([]);
  });

  it('reports `text-ok` in a file that is not on the allow-list', () => {
    expect(
      statusTextMismatches({ 'Unlisted.tsx': '<span className="text-ok">Saved</span>' }, {}),
    ).toEqual(['Unlisted.tsx: 1 base status text use(s), allow-list says 0']);
  });

  it('reports a listed file with more or fewer uses than its entry', () => {
    const allowed = { 'Listed.tsx': { count: 1, reason: 'an icon' } };
    const extra = '<span className="text-ok" />\n<span className="text-err">Failed</span>';
    expect(statusTextMismatches({ 'Listed.tsx': extra }, allowed)).toEqual([
      'Listed.tsx: 2 base status text use(s), allow-list says 1',
    ]);
    expect(
      statusTextMismatches({ 'Listed.tsx': '<span className="text-ok-text" />' }, allowed),
    ).toEqual(['Listed.tsx: 0 base status text use(s), allow-list says 1']);
    expect(statusTextMismatches({}, allowed)).toEqual([
      'Listed.tsx: 0 base status text use(s), allow-list says 1',
    ]);
  });

  it('reports nothing when every file matches its entry, and lists problems by file name', () => {
    const allowed = { 'icons/Dot.tsx': { count: 2, reason: 'a dot' } };
    const sources = {
      'icons/Dot.tsx': '<i className="text-ok" />\n<i className="text-err" />',
      'Label.tsx': '<span className="text-ok-text">Saved</span>',
    };
    expect(statusTextMismatches(sources, allowed)).toEqual([]);
    expect(
      statusTextMismatches(
        { 'b.tsx': '<i className="text-warn" />', 'a.tsx': '<i className="text-info" />' },
        {},
      ),
    ).toEqual([
      'a.tsx: 1 base status text use(s), allow-list says 0',
      'b.tsx: 1 base status text use(s), allow-list says 0',
    ]);
  });
});
