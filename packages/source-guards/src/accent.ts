import type { AllowedFiles, Sources } from './source-files';

/**
 * The accent is for marks. A brand's accent is often too light to read as
 * text, so text set in the accent colour uses `text-accent-text`, one step
 * stronger. Fills, borders, rings and strokes (`bg-accent`, `border-accent`,
 * ...) are not text and stay on the accent, except a text field's focus
 * border: that is its focus indicator, so it follows `focus-ring`, which a
 * brand overrides when its accent is too light to be one.
 */

export interface AccentRule {
  /** What a report calls a line the pattern matches. */
  name: string;
  /** Tested against one line at a time. */
  pattern: RegExp;
}

/**
 * Accent-coloured text: a `text-accent` class token, with any variant prefix
 * or opacity suffix; the same colour read through a bracket class,
 * `text-[var(--color-accent)]`; or an inline style, `color: 'var(--color-accent)'`.
 */
export const ACCENT_TEXT_RULES: readonly AccentRule[] = [
  { name: 'text-accent', pattern: /(^|[^a-z-])text-accent(?=[^-a-z]|$)/ },
  { name: 'text-[var(--color-accent)]', pattern: /(^|[^a-z-])text-\[var\(--color-accent\)\]/ },
  {
    name: 'accent inline text colour',
    pattern: /(^|[^\w-])color:\s*(['"])var\(--color-accent\)\2/,
  },
];

/**
 * A border that turns `accent` on focus or when open. Also a `group-` or
 * `peer-` focus state, which ends in the same variant. `border-accent-dim` is
 * a different token, so a hyphen or a lower-case letter after the name does
 * not count.
 */
export const ACCENT_FOCUS_BORDER_RULE: AccentRule = {
  name: 'accent focus border',
  pattern: /(focus-within|focus|focus-visible|data-\[state=open\]):border-accent(?=[^-a-z]|$)/,
};

export interface AccentUse {
  /** 1-based line number. */
  line: number;
  /** The name of the rule the line breaks. */
  rule: string;
}

/**
 * Each line of `source` that breaks one of `rules`, once for each rule it
 * breaks. Comments are read too: a class named in one is reported.
 */
export function accentUses(source: string, rules: readonly AccentRule[]): AccentUse[] {
  return source
    .split('\n')
    .flatMap((line, index) =>
      rules
        .filter((rule) => rule.pattern.test(line))
        .map((rule) => ({ line: index + 1, rule: rule.name })),
    );
}

/**
 * One `file:line: rule` entry for every line in `sources` that breaks one of
 * `rules`, in file-name order. A file named in `allowed` is not scanned.
 */
export function accentOffenders(
  sources: Sources,
  rules: readonly AccentRule[],
  allowed: AllowedFiles = {},
): string[] {
  return Object.keys(sources)
    .filter((file) => !(file in allowed))
    .sort()
    .flatMap((file) =>
      accentUses(sources[file] ?? '', rules).map((use) => `${file}:${use.line}: ${use.rule}`),
    );
}
