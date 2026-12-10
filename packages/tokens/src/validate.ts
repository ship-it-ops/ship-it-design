const HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const FUNCTIONAL =
  /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix)\([^()]*(?:\([^()]*\)[^()]*)*\)$/;
const VAR = /^var\(--[A-Za-z0-9-]+\)$/;
const LENGTH = /^(?:\d+|\d*\.\d+)(?:px|rem|em|%)$/;
const CALC = /^calc\([^;{}]*\)$/;
const KEYWORDS = new Set([
  'transparent',
  'currentColor',
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  // Common named colors — not exhaustive, but covers the popular set so we
  // don't reject legitimate strings.
  'red',
  'green',
  'blue',
  'black',
  'white',
  'gray',
  'grey',
  'orange',
  'yellow',
  'purple',
  'pink',
  'brown',
  'cyan',
  'magenta',
]);

/**
 * Best-effort CSS color validator. Used by the build step to fail loudly on
 * obvious typos before writing invalid CSS to disk. Not a full parser —
 * exotic-but-valid values may slip through, and the browser is the final arbiter.
 */
export const isValidCssColor = (value: string): boolean => {
  const v = value.trim();
  if (!v) return false;
  if (HEX.test(v)) return true;
  if (FUNCTIONAL.test(v)) return true;
  if (KEYWORDS.has(v)) return true;
  // A role set to another role, e.g. `var(--color-accent-text)`. No fallback
  // argument: the referenced variable is expected to exist.
  if (VAR.test(v)) return true;
  return false;
};

/**
 * True when round and square brackets nest and close, quotes close, and the
 * value does not end with an escaping backslash. Brackets inside a quoted
 * string do not count, and, as in CSS, a backslash escapes the character after
 * it both inside and outside quotes, so `calc(\)` leaves the bracket open. An
 * unbalanced value can swallow the rest of the file, and a CSS optimiser then
 * silently drops every later declaration.
 */
const isBalanced = (value: string): boolean => {
  if (value.endsWith('\\')) return false;
  const open: string[] = [];
  let quote: string | undefined;
  for (let i = 0; i < value.length; i++) {
    const ch = value.charAt(i);
    if (ch === '\\') {
      i++;
    } else if (quote !== undefined) {
      if (ch === quote) quote = undefined;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(') {
      open.push(')');
    } else if (ch === '[') {
      open.push(']');
    } else if (ch === ')' || ch === ']') {
      if (open.pop() !== ch) return false;
    }
  }
  return quote === undefined && open.length === 0;
};

/**
 * True when a value cannot break out of its declaration: it holds no `;`,
 * `{`, `}`, comment opener or line break (a raw line feed, carriage return or
 * form feed ends a CSS string, putting the quotes out of step), its brackets
 * and quotes balance, and it does not end with a backslash. Every value the
 * override emitter writes must pass.
 */
export const isSafeCssValue = (value: string): boolean =>
  !/[;{}\n\r\f]|\/\*/.test(value) && isBalanced(value);

/**
 * Best-effort CSS length validator for radius overrides: `0`, a number with
 * `px`, `rem`, `em` or `%`, `calc(...)`, or `var(--name)`.
 */
export const isValidCssLength = (value: string): boolean => {
  const v = value.trim();
  if (v === '0') return true;
  return LENGTH.test(v) || CALC.test(v) || VAR.test(v);
};

/** Splits on commas that are not inside parentheses. */
const splitTopLevel = (value: string): string[] => {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(value.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(value.slice(start));
  return parts.map((p) => p.trim());
};

/**
 * Best-effort `box-shadow` validator: non-empty, and when it is a
 * comma-separated list, no entry is `none` (`none` is only valid on its own).
 */
export const isValidCssShadow = (value: string): boolean => {
  const v = value.trim();
  if (!v) return false;
  const entries = splitTopLevel(v);
  if (entries.some((e) => e === '')) return false;
  if (entries.length > 1 && entries.some((e) => e.toLowerCase() === 'none')) return false;
  return true;
};
