import { isCommentLine, type Sources } from './source-files';

/**
 * Font sizes come from the type scale (`text-caption`, `text-body-sm`, …) or,
 * for a control, from a density variable (`text-[length:var(--control-text-md)]`),
 * so a consumer that overrides `typography.fontSize` reaches every component.
 * A literal bypasses the scale: a bracket length (`text-[12px]`,
 * `text-[length:12px]`), a CSS function (`text-[clamp(1rem,2vw,2rem)]`) or one
 * of Tailwind's named sizes (`text-sm`, `text-lg`). One stays only for an icon
 * or for a size the scale does not have, and a package lists each with its
 * reason. A variable read without `length:` (`text-[var(--x)]`, `text-(--x)`)
 * compiles to a colour, not a size, so it is never allowed.
 */

/**
 * Why a literal may stay. An `icon glyph` is a fixed symbol (a caret, `×`, a
 * quotation mark); an `icon slot` sizes an icon or glyph the caller passes in
 * or the component looks up; `off the scale` is text at a size the type scale
 * does not have.
 */
export type FontSizeReason = 'icon glyph' | 'icon slot' | 'off the scale';

/**
 * Each font-size literal a source file may hold, keyed by its path from the
 * source folder. A literal the file holds twice is listed twice.
 */
export type FontSizeAllowList = Readonly<
  Record<string, readonly { literal: string; reason: FontSizeReason }[]>
>;

/** A bracket font size, unless it reads a variable as a length. */
const BRACKET = /(?<![\w-])text-\[(?!length:var\()[^\]]*\]/g;
/**
 * A bracket holding a length (it starts with a digit or a dot), a `length:`
 * hint on a literal, or a CSS function: a bare `var(`, `calc(`, `clamp(`, ….
 * A colour function (`rgb(`, `oklch(`, `color-mix(`, …) sets a colour, not a
 * size, so it is not reported.
 */
const SIZE_OR_VARIABLE =
  /^text-\[(?:[\d.]|length:|(?!(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\()[a-z-]+\()/;
/** The parenthesis shorthand, a colour unless it says `length:`. */
const SHORTHAND = /(?<![\w-])text-\((?!length:)[^)]*\)/g;
/** One of Tailwind's named sizes, `text-xs` to `text-9xl`. */
const NAMED_SIZE = /(?<![\w-])text-(?:xs|sm|base|lg|[2-9]?xl)(?![\w-])/g;

/** Each font-size literal in `source`, and each variable read as a colour, skipping comment lines. */
export function fontSizeLiterals(source: string): string[] {
  return source.split('\n').flatMap((line) => {
    if (isCommentLine(line)) return [];
    const brackets = [...line.matchAll(BRACKET)]
      .map((match) => match[0])
      .filter((literal) => SIZE_OR_VARIABLE.test(literal));
    const shorthands = [...line.matchAll(SHORTHAND)].map((match) => match[0]);
    const named = [...line.matchAll(NAMED_SIZE)].map((match) => match[0]);
    return [...brackets, ...shorthands, ...named];
  });
}

/**
 * The font-size literals of every file in `sources` that holds one, sorted. A
 * guard compares this with `allowedFontSizeLiterals` of its allow-list: the two
 * are equal only when every literal found is allowed and every allowed one is
 * still there.
 */
export function fontSizeLiteralsByFile(sources: Sources): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  for (const [file, source] of Object.entries(sources)) {
    const literals = fontSizeLiterals(source);
    if (literals.length > 0) found[file] = literals.sort();
  }
  return found;
}

/** The literals an allow-list permits in each file, sorted as `fontSizeLiteralsByFile` sorts them. */
export function allowedFontSizeLiterals(allowed: FontSizeAllowList): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(allowed).map(([file, entries]) => [
      file,
      entries.map((entry) => entry.literal).sort(),
    ]),
  );
}
