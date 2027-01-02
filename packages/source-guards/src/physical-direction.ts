import { isCommentLine, type Sources } from './source-files';

/**
 * A component places things by the reading direction, so a right-to-left page
 * mirrors it: `ms-2`, `pe-4`, `start-0`, `border-s`, `rounded-e-md`,
 * `text-start`, `paddingInlineStart`. A class or an inline style key that
 * names left or right stays on that side in both directions. An `rtl:` or
 * `ltr:` variant does not put that right: Tailwind's selector for it also
 * matches inside a part of the page that reads the other way.
 */

export interface PhysicalDirectionAllowance {
  /** Each left or right token the file may hold, written as the scan reports it. */
  tokens: readonly string[];
  /** Why the thing they place is physical. */
  reason: string;
}

/** Files that may hold left or right tokens, keyed by path from the source folder. */
export type PhysicalDirectionAllowList = Readonly<Record<string, PhysicalDirectionAllowance>>;

/** A JSX comment that opens and closes on one line. */
const JSX_COMMENT = /\{\/\*.*?\*\/\}/g;

/**
 * `//` and what follows it, at the start of a line or after a space. The `//`
 * of an address follows a colon, so a class after one is still read.
 */
const LINE_COMMENT = /(^|\s)\/\/.*$/;

/**
 * The part of `line` that is code: nothing for a comment line, and otherwise
 * the line with each one-line JSX comment blanked and what follows `//` cut
 * off. Every character that is left keeps its column. A JSX comment that spans
 * lines is read as code.
 */
export function codeOfLine(line: string): string {
  if (isCommentLine(line)) return '';
  return line
    .replace(JSX_COMMENT, (comment) => ' '.repeat(comment.length))
    .replace(LINE_COMMENT, '$1');
}

/**
 * Where a class token sits in a string or a template: a run of characters
 * between spaces and quotes. The scan does not check that a run is inside a
 * string, so a word of JSX text that is shaped like one of these classes is
 * reported as well.
 */
const RUN = /[^\s'"`]+/g;

/** A margin, a padding, a scroll margin or padding, or an inset, on one side. */
const ONE_SIDE = /^(?:(?:scroll-)?[mp][lr]|left|right)-/;

/** A border or a corner radius on one side, alone or with a width, colour or size. */
const ONE_EDGE = /^(?:border-[lr]|rounded-(?:[lr]|[tb][lr]))(?!\w)/;

/** Text, a float or a clear that names its side. */
const TO_ONE_SIDE = /^(?:text|float|clear)-(?:left|right)(?![\w-])/;

/** A transform origin that names a side. */
const ORIGIN = /^origin-.*(?:left|right)/;

/**
 * Never a finding: `left-1/2` centres, with `-translate-x-1/2`, and the
 * middle is the same in both directions; `left-to-right` and `right-to-left`
 * are words.
 */
const NOT_A_SIDE = /^(?:left-1\/2$|left-to-right|right-to-left)/;

/**
 * An inline style key for the padding or the margin of one side: before its
 * colon, or in shorthand, where a `,` or a `}` follows it (`{ paddingLeft }`).
 * The same name after a dot is a style that is read, not a key.
 */
const STYLE_KEY = /(?<![\w$.])(?:padding|margin)(?:Left|Right)(?=['"]?:|\s*[,}])/g;

/** `run` cut at each `:` outside brackets: its variants, then the class. */
function variantsAndClass(run: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < run.length; index += 1) {
    const char = run[index];
    if (char === '[' || char === '(') depth += 1;
    else if (char === ']' || char === ')') depth = Math.max(0, depth - 1);
    else if (char === ':' && depth === 0) {
      parts.push(run.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(run.slice(start));
  return parts;
}

/** Whether `run` is a class that places something by left or right. */
function placesBySide(run: string): boolean {
  const parts = variantsAndClass(run);
  const className = parts.pop() ?? '';
  // An object key (`ltr:`, `left:`) ends in a colon and has no class after it.
  if (className === '') return false;
  if (parts.includes('rtl') || parts.includes('ltr')) return true;
  // Tailwind writes the important mark first or last, and a minus first.
  const signed = className.replace(/^!/, '').replace(/!$/, '');
  if (NOT_A_SIDE.test(signed)) return false;
  const name = signed.replace(/^-/, '');
  return ONE_SIDE.test(name) || ONE_EDGE.test(name) || TO_ONE_SIDE.test(name) || ORIGIN.test(name);
}

interface Use {
  /** 1-based line number. */
  line: number;
  /** The class as written, with its variants, or the style key. */
  token: string;
}

/** Each left or right class and inline style key in `source`, in line order. */
function usesIn(source: string): Use[] {
  return source.split('\n').flatMap((text, index) => {
    const code = codeOfLine(text);
    const classes = (code.match(RUN) ?? []).filter(placesBySide);
    const styleKeys = code.match(STYLE_KEY) ?? [];
    return [...classes, ...styleKeys].map((token) => ({ line: index + 1, token }));
  });
}

/**
 * One `file:line token` entry for every class or inline style key in `sources`
 * that places something by left or right, in file-name order:
 *
 * - a class for one side: `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-` and the
 *   `scroll-` margins and paddings; `border-l`, `border-r` and the `rounded-`
 *   corners of one side; `text-`, `float-` and `clear-` with `left` or `right`;
 *   an `origin-` that names a side. Variants, a minus and an important mark
 *   are looked through;
 * - any class behind an `rtl:` or `ltr:` variant;
 * - `paddingLeft`, `paddingRight`, `marginLeft` or `marginRight` as a key,
 *   with its value (`paddingLeft: 4`) or in shorthand (`{ paddingLeft }`).
 *
 * Comment lines, one-line JSX comments and what follows `//` are not read.
 * `left-1/2` is never reported, nor are the prop values `left`, `right`,
 * `ltr` and `rtl`, nor the words `left-to-right` and `right-to-left`.
 *
 * In a file named in `allowed`, the tokens listed for it are not reported and
 * every other one still is. A listed token the file no longer holds is
 * reported too, so an allowance cannot outlive its reason.
 */
export function physicalDirectionUses(
  sources: Sources,
  allowed: PhysicalDirectionAllowList = {},
): string[] {
  const files = new Set([...Object.keys(sources), ...Object.keys(allowed)]);
  return [...files].sort().flatMap((file) => {
    const permitted = allowed[file]?.tokens ?? [];
    const found = usesIn(sources[file] ?? '');
    const held = new Set(found.map((use) => use.token));
    return [
      ...found
        .filter((use) => !permitted.includes(use.token))
        .map((use) => `${file}:${use.line} ${use.token}`),
      ...permitted
        .filter((token) => !held.has(token))
        .map((token) => `${file}: allowed token ${token} is no longer in the file`),
    ];
  });
}
