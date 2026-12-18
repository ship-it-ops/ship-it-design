import type { Sources } from './source-files';

/**
 * Each status colour has two roles. The base role (`text-ok`, `text-warn`,
 * `text-err`, `text-info`) is for icons, glyphs and dots, held to 3:1 against
 * surfaces. The text role (`text-ok-text`, ...) is for words, held to 4.5:1. A
 * brand's success colour can be fine as a fill and too faint for words, so
 * words never read the base role.
 */

/**
 * A base status role used as a text colour: a class token with any variant
 * prefix or opacity suffix (`hover:text-err`, `text-warn/80`); the same colour
 * read through a variable, `text-[var(--color-ok)]` or `text-(--color-ok)`,
 * with or without a `color:` hint (`text-[color:var(--color-ok)]`,
 * `text-(color:--color-ok)`); or an inline style in any quotes,
 * `color: 'var(--color-ok)'`. Each variable form also matches with a fallback,
 * `var(--color-ok, red)`.
 */
const BASE_STATUS_TEXT_FORMS: readonly RegExp[] = [
  /(?<![a-z-])text-(?:ok|warn|err|info)(?![-a-z])/g,
  /(?<![a-z-])text-\[(?:color:)?var\(--color-(?:ok|warn|err|info)(?:,[^\]]*)?\)\]/g,
  /(?<![a-z-])text-\((?:color:)?--color-(?:ok|warn|err|info)(?:,[^)]*)?\)/g,
  /(?<![\w-])color:\s*(['"`])var\(--color-(?:ok|warn|err|info)(?:\s*,[^'"`]*)?\)\1/g,
];

export interface StatusTextAllowance {
  /** How many times the file uses a base status role as a text colour. */
  count: number;
  /** What icon, glyph or dot each use colours. */
  reason: string;
}

/** Files that may use the base status roles, keyed by path from the source folder. */
export type StatusTextAllowList = Readonly<Record<string, StatusTextAllowance>>;

/**
 * Every use of a base status role as a text colour in `source`, two on one
 * line counted as two. Comments are read too: a class named in one is counted.
 */
export function baseStatusTextUses(source: string): string[] {
  return BASE_STATUS_TEXT_FORMS.flatMap((form) =>
    [...source.matchAll(form)].map((match) => match[0]),
  );
}

/**
 * One problem for every file whose number of base-role uses differs from its
 * allow-list entry, in file-name order. A file the allow-list does not name may
 * have none; a listed file that is missing from `sources` counts as having none.
 */
export function statusTextMismatches(sources: Sources, allowed: StatusTextAllowList): string[] {
  const files = new Set([...Object.keys(sources), ...Object.keys(allowed)]);
  const problems: string[] = [];
  for (const file of [...files].sort()) {
    const source = sources[file];
    const found = source === undefined ? 0 : baseStatusTextUses(source).length;
    const expected = allowed[file]?.count ?? 0;
    if (found !== expected) {
      problems.push(`${file}: ${found} base status text use(s), allow-list says ${expected}`);
    }
  }
  return problems;
}
