import { describe, expect, it } from 'vitest';

import { ACCENT_FOCUS_BORDER_RULE, ACCENT_TEXT_RULES, accentOffenders, accentUses } from './accent';

const ALL_RULES = [...ACCENT_TEXT_RULES, ACCENT_FOCUS_BORDER_RULE];

/** The 1-based lines of `source` that set text colour from the accent. */
const textLines = (source: string) => accentUses(source, ACCENT_TEXT_RULES).map((use) => use.line);

/** The 1-based lines of `source` that turn a border accent on focus or when open. */
const focusBorderLines = (source: string) =>
  accentUses(source, [ACCENT_FOCUS_BORDER_RULE]).map((use) => use.line);

describe('accent-coloured text', () => {
  it('reports a `text-accent` token with a variant prefix and opacity suffix', () => {
    const sample = [
      '<a className="underline">',
      '  <span className="hover:text-accent/80" />',
    ].join('\n');
    expect(textLines(sample)).toEqual([2]);
  });

  it('does not report `text-accent-text` or non-text accent classes', () => {
    const sample =
      'className="text-accent-text hover:text-accent-text/80 bg-accent border-accent ring-accent-dim"';
    expect(textLines(sample)).toEqual([]);
  });

  it('reports the accent read through a bracket class or an inline style', () => {
    const sample = [
      '<span className="text-[var(--color-accent)]" />',
      '<span className="hover:text-[var(--color-accent)]" />',
      "<span style={{ color: 'var(--color-accent)' }} />",
      '<span style={{ color: "var(--color-accent)" }} />',
    ].join('\n');
    expect(textLines(sample)).toEqual([1, 2, 3, 4]);
  });

  it('does not report the accent-text colour or an accent fill read through a variable', () => {
    const sample = [
      '<span className="text-[var(--color-accent-text)]" />',
      "<span style={{ color: 'var(--color-accent-text)' }} />",
      "<span style={{ backgroundColor: 'var(--color-accent)' }} />",
      "<span style={{ borderColor: 'var(--color-accent)' }} />",
      "<path style={{ stroke: 'var(--color-accent)' }} />",
    ].join('\n');
    expect(textLines(sample)).toEqual([]);
  });

  it('does not report an accent focus border when only the text rules are asked for', () => {
    expect(textLines(`'focus-within:border-accent focus-within:ring-accent-dim'`)).toEqual([]);
  });
});

describe('accent usage', () => {
  it('reports accent-coloured text and an accent focus border', () => {
    const sample = [
      `<span className="text-accent font-mono">1.</span>`,
      `'focus-within:border-accent focus-within:ring-accent-dim'`,
      `<span className="text-accent-text bg-accent border-accent">ok</span>`,
    ].join('\n');
    expect(accentOffenders({ 'sample.tsx': sample }, ALL_RULES)).toEqual([
      'sample.tsx:1: text-accent',
      'sample.tsx:2: accent focus border',
    ]);
  });

  it('reports the accent read as text colour through a bracket class or an inline style', () => {
    const sample = [
      `<span className="hover:text-[var(--color-accent)]">1.</span>`,
      `<span style={{ color: 'var(--color-accent)' }}>1.</span>`,
      `<span style={{ color: "var(--color-accent)" }}>1.</span>`,
      `<span className="text-[var(--color-accent-text)]">ok</span>`,
      `<span style={{ color: 'var(--color-accent-text)' }}>ok</span>`,
      `<path style={{ stroke: 'var(--color-accent)', fill: "var(--color-accent)" }} />`,
    ].join('\n');
    expect(accentOffenders({ 'sample.tsx': sample }, ALL_RULES)).toEqual([
      'sample.tsx:1: text-[var(--color-accent)]',
      'sample.tsx:2: accent inline text colour',
      'sample.tsx:3: accent inline text colour',
    ]);
  });

  it('reports an accent border on a group or peer focus and when open', () => {
    const sample = [
      `'group-focus-within:border-accent'`,
      `'peer-focus:border-accent'`,
      `'data-[state=open]:border-accent'`,
      `'group-focus-within:border-focus-ring hover:border-accent'`,
      `'peer-focus:border-accent-dim'`,
    ].join('\n');
    expect(accentOffenders({ 'sample.tsx': sample }, ALL_RULES)).toEqual([
      'sample.tsx:1: accent focus border',
      'sample.tsx:2: accent focus border',
      'sample.tsx:3: accent focus border',
    ]);
  });

  it('reports files in name order and does not scan a file on the allow-list', () => {
    const sources = {
      'StatusDot.tsx': '<span className="text-accent" />',
      'b/Label.tsx': '<span className="text-accent">New</span>',
      'a/Field.tsx': `'focus:border-accent'`,
    };
    const allowed = { 'StatusDot.tsx': 'an empty dot that only supplies `currentColor`' };
    expect(accentOffenders(sources, ALL_RULES, allowed)).toEqual([
      'a/Field.tsx:1: accent focus border',
      'b/Label.tsx:1: text-accent',
    ]);
  });
});

describe('accent focus border', () => {
  it('the accent focus-border scan reports each form it forbids', () => {
    const seeded = [
      "'border-border focus:border-accent focus:ring-accent-dim',",
      "'focus-visible:border-accent focus-visible:ring-[3px]',",
      "'focus-within:border-accent',",
      "'data-[state=open]:border-accent',",
      "'focus-within:border-focus-ring hover:border-accent',",
      "'focus:border-accent-dim',",
    ].join('\n');
    expect(focusBorderLines(seeded)).toEqual([1, 2, 3, 4]);
  });

  it('the accent focus-border scan reports a group or peer focus state', () => {
    const seeded = [
      "'group-focus-within:border-accent',",
      "'peer-focus:border-accent',",
      "'group-focus-within:border-focus-ring hover:border-accent',",
      "'peer-focus:border-accent-dim',",
    ].join('\n');
    expect(focusBorderLines(seeded)).toEqual([1, 2]);
  });

  it('reports an accent focus border with an opacity suffix, and one at the end of the text', () => {
    expect(focusBorderLines(`'focus:border-accent/60'\nfocus:border-accent`)).toEqual([1, 2]);
  });
});
