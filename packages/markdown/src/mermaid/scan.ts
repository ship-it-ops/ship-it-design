// The check before drawing. Some requests are made while Mermaid draws, before the second cleaning
// (`sanitizeSvg`) sees the SVG, and no Mermaid setting stops them:
// - an image shape (`A@{ img: "https://…" }`): the image is fetched while the diagram is drawn;
// - a style the text gives an element: Mermaid puts it into the page as live CSS, a `<style>` rule
//   or a `style` attribute in its temporary element, while it draws, so a `url()`, `image-set()` or
//   other loading call in it is fetched at once. Many statements do this: `classDef` (applied with
//   `class` or `:::`), `style`, `linkStyle`, `cssClass`, C4's `UpdateElementStyle` and
//   `UpdateRelStyle`, gantt's `todayMarker`, a sequence diagram's `rect`, and maybe others.
// So text that may make such a request is refused before Mermaid is even loaded, unless the
// diagram sets `allowImages`, which turns this whole check off.
//
// Two reviews each found a route the check before them missed: first a style definition, then a
// style statement whose name the check did not know (C4's, which reached another host through a
// CSS escape). So the rules below are tied to no statement's name: they read the whole text, as it
// is written and with every CSS escape decoded, and refuse it when either matches.
//
// What each rule stops, and what it lets through on purpose:
// - Escapes. CSS reads `\75rl(`, `u\72l(` and `\u\r\l(` as `url(`, so the text is also read with
//   its escapes decoded as CSS decodes them. A rule that matches either reading refuses the text.
// - A loading call: `url`, `src`, `image`, `image-set`, `-webkit-image-set` or `cross-fade`, then
//   optional whitespace and `(`. It is refused when what follows its parenthesis, to the end of
//   that line, could name another host: it holds `//` (a host, with or without a scheme), a `:` (a
//   scheme, `https:` or `data:`) or a backslash (a URL parser reads `\` as `/`, so `/\host` is
//   `//host`). It is refused too when the line ends before the call does, or when the parenthesis
//   that seems to close it is inside quotes or a comment: a C4 style value may run over several
//   lines, so the address may sit on the next one. It lets through a call that is closed on its
//   line with none of these after it: a relative address reaches only the page's own host, which
//   is not what this check is for, and ordinary text looks like such a call: a node `url(Home)`, a
//   method `+url(String) String`, a label "Paste the url (full)", a path `/img/src(1)`.
// - An import rule: `@import` is refused unless a space and a word other than `url` follow it, as
//   in a label that says "Uses @import in the build". So `@import "…"`, `@import url(…)`, an
//   `@import` followed by a comment and one at the end of its line are all refused.
// - An image shape. Mermaid reads a shape-data block as YAML, so the image key can be spelled
//   without the letters `img:` in a row: with an escape (`"\x69mg":`) or an alias (`&k img` then
//   `*k :`). So the key is refused wherever it is written, even in a label that merely says
//   "img:", and so is a diagram with shape data whose text has a backslash or the word "img"
//   anywhere.
//
// Text over 50,000 characters, Mermaid's own limit, is refused before any of this is read, with or
// without `allowImages`: Mermaid itself would not draw it, and every rule here takes time that grows
// with the text's length.
//
// A list of known routes cannot prove there are no others. For text written by others, a
// Content-Security-Policy is needed as well.

/** Mermaid's own limit on a diagram's text. Longer text is never drawn. */
export const MAX_TEXT_SIZE = 50_000;

/** Whether the text is longer than Mermaid draws. Checked before anything else reads it. */
export function isTooLong(text: string): boolean {
  return text.length > MAX_TEXT_SIZE;
}

/** The key itself: `img` with an optional quote, optional spaces, then a colon. */
const IMAGE_KEY = /img['"]?\s*:/i;
/** A shape-data block, as in `A@{ … }`. */
const SHAPE_DATA = /@\s*\{/;
/** In text with shape data: the word `img`, or any backslash. */
const SUSPECT = /\bimg\b|\\/i;
/**
 * A CSS escape: a backslash and one to six hex digits, with one optional whitespace after them, or
 * a backslash and any other character.
 */
const CSS_ESCAPE = /\\(?:([0-9a-f]{1,6})(?:\r\n|[ \t\n\r\f])?|([\s\S]))/gi;
/**
 * A CSS call that can load from an address (`-webkit-image-set(` and `-webkit-cross-fade(` too),
 * spaced from its parenthesis or not.
 */
const LOADING_CALL = /\b(?:url|src|image|image-set|cross-fade)\s*\(/gi;
/** `@import`, unless a space and a word other than `url` follow it. */
const IMPORT_RULE = /@import(?![ \t]+(?!url)[a-z0-9])/i;

/**
 * The text with every CSS escape decoded as CSS decodes it: `\75` and `\000075 ` are `u`, `\u` is
 * `u`, `\\` is `\`. The null character, a surrogate or a code point past the last is U+FFFD.
 */
export function decodeCssEscapes(text: string): string {
  return text.replace(CSS_ESCAPE, (_escape, hex: string | undefined, other: string | undefined) => {
    if (hex === undefined) return other ?? '';
    const code = parseInt(hex, 16);
    const valid = code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff);
    return valid ? String.fromCodePoint(code) : '�';
  });
}

/**
 * Whether one line's loading calls could load from another host. `calls` are the positions of the
 * calls' opening parentheses on the line, in order; `end` is where the line ends. Reads the line
 * once, however many calls it holds.
 */
function lineLoadsFromAnotherHost(text: string, calls: number[], end: number): boolean {
  const from = calls[0] ?? end;
  // What follows the first call's parenthesis holds what follows every later one.
  const rest = text.slice(from + 1, end);
  if (rest.includes('//') || rest.includes(':') || rest.includes('\\')) return true;
  // Each call must close on its line, with no quote or comment between its parentheses: a
  // parenthesis there may not close it.
  const isCall = new Set(calls);
  const open: number[] = [];
  let lastQuote = -1;
  for (let i = from; i < end; i++) {
    const c = text.charAt(i);
    if (c === '(') open.push(i);
    else if (c === ')') {
      const start = open.pop();
      if (start !== undefined && isCall.has(start) && lastQuote > start) return true;
    } else if (c === '"' || c === "'" || (c === '/' && text.charAt(i + 1) === '*')) lastQuote = i;
  }
  return open.some((start) => isCall.has(start));
}

/** Whether a loading call in the text could load from another host. */
function callLoadsFromAnotherHost(text: string): boolean {
  const opens: number[] = [];
  for (const match of text.matchAll(LOADING_CALL)) {
    opens.push(match.index + match[0].length - 1);
  }
  let i = 0;
  while (i < opens.length) {
    const first = opens[i] ?? 0;
    const newline = text.indexOf('\n', first);
    const end = newline === -1 ? text.length : newline;
    let j = i;
    while (j < opens.length && (opens[j] ?? end) < end) j++;
    if (lineLoadsFromAnotherHost(text, opens.slice(i, j), end)) return true;
    i = j;
  }
  return false;
}

/**
 * Whether a diagram's text may make a request while Mermaid draws it: an image in a shape, a CSS
 * loading call that could reach another host, or an import rule, in the text as written or with
 * its CSS escapes decoded. The diagram is then not drawn unless it sets `allowImages`. Takes time
 * that grows in step with the text's length.
 */
export function asksForImage(text: string): boolean {
  if (IMAGE_KEY.test(text) || (SHAPE_DATA.test(text) && SUSPECT.test(text))) return true;
  return [text, decodeCssEscapes(text)].some(
    (reading) => IMPORT_RULE.test(reading) || callLoadsFromAnotherHost(reading),
  );
}
