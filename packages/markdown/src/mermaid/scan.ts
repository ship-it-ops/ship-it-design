// The check before drawing. Some requests are made while Mermaid draws, before the second cleaning
// (`sanitizeSvg`) sees the SVG, and no Mermaid setting stops them:
// - an image shape (`A@{ img: "https://…" }`): the image is fetched while the diagram is drawn;
// - a style the text gives an element: Mermaid puts it into the page as live CSS, a `<style>` rule
//   or a `style` attribute in its temporary element, while it draws, so a `url()`, `image-set()` or
//   other loading call in it is fetched at once. Many statements do this: `classDef` (applied with
//   `class` or `:::`), `style`, `linkStyle`, `cssClass`, C4's `UpdateElementStyle` and
//   `UpdateRelStyle`, gantt's `todayMarker`, a sequence diagram's `rect`, and maybe others.
// - a sequence diagram's actor icon (`properties Alice: {"icon": "https://…"}`): the icon is an
//   image too, fetched while the diagram is drawn.
// So text that may make such a request is refused before Mermaid is even loaded, unless the
// diagram sets `allowImages`, which turns this whole check off.
//
// Three reviews each found a route the check before them missed: first a style definition; then a
// style statement whose name the check did not know (C4's, which reached another host through a
// CSS escape); then the actor icon, and a directive written inside a word. So the style rules
// below are tied to no statement's name: they read the whole text and refuse it when any reading
// of it matches.
//
// What each rule stops, and what it lets through on purpose:
// - Directives. Mermaid deletes every directive (`%%{init: …}%%`, `%%{wrap}%%`) before it reads
//   the text, so `u%%{wrap}%%rl(` is `url(` by the time it draws. The text is therefore read twice,
//   as it is written and as Mermaid reads it (`asMermaidReads`), and every rule below is applied
//   to both.
// - Escapes. CSS reads `\75rl(`, `u\72l(` and `\u\r\l(` as `url(`, so the text is also read with
//   its escapes decoded as CSS decodes them. A rule that matches either reading refuses the text.
// - A loading call: `url`, `src`, `image`, `image-set` or `cross-fade` where a word starts (so
//   `-webkit-image-set` and `-webkit-cross-fade` too), in any case, then optional whitespace and
//   `(`. It is refused when anything from its parenthesis to the end of that line holds `//` (a
//   host, with or without a scheme), a `:` (a scheme, `https:` or `data:`) or a backslash (a URL
//   parser reads `\` as `/`, so `/\host` is `//host`). It is refused too when it is still open at
//   the end of its line, and when a quote or a `/*` comment stands between its parentheses, even
//   around a relative address: a C4 style value may run over several lines, so the parenthesis
//   that seems to close the call may be inside a string or a comment, and the address on the next
//   line. It lets through a call that closes on its line with no quote or comment inside it and
//   none of `//`, `:` or `\` after its parenthesis on that line. Such a call holds at most a
//   relative address, which this check does not try to stop: while Mermaid draws, the browser
//   requests it from the page's own host (or from the page's `<base>` address, if it sets one),
//   with the reader's cookies, and an address there that redirects elsewhere can pass the request
//   on. A Content-Security-Policy's `img-src` still limits where such a redirect may go. And
//   ordinary text looks like such a call: a node `url(Home)`, a method `+url(String) String`, a
//   label "Paste the url (full)", a path `/img/src(1)`. Some harmless text is refused all the
//   same: a method with typed parameters, `+url(base: string): string`, or a gantt task
//   `Optimise image(s) :a1, …`, whose colon comes after the call.
// - An import rule: `@import` is refused unless a space and a word other than `url` follow it, as
//   in a label that says "Uses @import in the build". So `@import "…"`, `@import url(…)`, an
//   `@import` followed by a comment and one at the end of its line are all refused.
// - An image shape. Mermaid reads a shape-data block as YAML, so the image key can be spelled
//   without the letters `img:` in a row: with an escape (`"\x69mg":`) or an alias (`&k img` then
//   `*k :`). So the key is refused wherever it is written, even in a label that merely says
//   "img:", and so is a diagram with shape data whose text has a backslash or the word "img"
//   anywhere.
// - An actor's icon. A sequence diagram's `properties` statement gives an actor an icon, and its
//   `details` statement reads the same properties from an element of the page. The icon key can be
//   spelled without the letters `icon` in a row (JSON reads `\u0069con` as `icon`, and Mermaid
//   decodes an entity before it reads the JSON), so both statements are refused whole, whatever
//   they set. A statement is found the way Mermaid's lexer finds its keyword: the word, in any
//   case, then spaces or tabs and the first character of an actor's name, where a statement can
//   start, with a colon later in that statement. Text that only mentions the words is let through:
//   a message "Load properties from disk: done", a class member `+details: string`. Some harmless
//   text is refused all the same: a line of another kind of diagram that starts with one of the
//   two words and holds a colon, such as a gantt task `Details design :a1, …`.
//
// Text over 50,000 characters is refused before any of this is read, with or without
// `allowImages`, because every rule here takes time that grows with the text's length. That is the
// length of the whole text. It is the same number as Mermaid's default `maxTextSize`, but Mermaid
// measures the text after removing its front matter, directives and comment lines, so a diagram
// with many comments can be refused here that Mermaid itself would draw.
//
// What neither reading sees: text that Mermaid itself decodes after this check, such as its entity
// codes (`#40;`) or an escape its parser collapses. No route through that is known in Mermaid
// 12.4.1, but a list of known routes cannot prove there are no others. For text written by others,
// a Content-Security-Policy is needed as well.

/**
 * The most characters a diagram's whole text may hold, the same number as Mermaid's default
 * `maxTextSize`. Longer text is never drawn.
 */
export const MAX_TEXT_SIZE = 50_000;

/** Whether the whole text is longer than `MAX_TEXT_SIZE`. Checked before anything else reads it. */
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
 * A directive, `%%{init: …}%%` or `%%{wrap}%%`, closed or left open to the end of the text. This
 * is Mermaid's own pattern (`directiveRegex` in 12.4.1) without its capture groups, so that what
 * is removed here is what Mermaid removes.
 */
const DIRECTIVE = /%{2}{\s*(?:\w+\s*:|\w+)\s*(?:\w+|(?:(?!}%{2}).|\r?\n)*)?\s*(?:}%{2})?/gi;
/**
 * The keyword of a sequence diagram statement that sets an actor's properties, as Mermaid's lexer
 * finds it: the word, in any case, then spaces or tabs and a character an actor's name may start
 * with.
 */
const ACTOR_DATA = /(?:properties|details)(?=[ \t]+[^/\\+()<>:\n,;\s-])/gi;
/** A keyword after which a statement may start on the same line, at the end of the text before it. */
const STATEMENT_OPENER = /(?:^|\W)(?:end|sequenceDiagram)$/i;
/** White space other than a line break. */
const INLINE_SPACE = /[^\S\n\r]/;

/**
 * The text as Mermaid reads it: Mermaid rewrites every line ending as a line feed and then deletes
 * every directive, joining what stood on either side, before it reads a statement. Front matter
 * and comment lines, which Mermaid also drops, join nothing and are kept.
 */
export function asMermaidReads(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(DIRECTIVE, '');
}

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
 * Whether a statement can start at `at`: at the start of the text, after a line break, a `;` or a
 * `}` (the end of an `accDescr { … }` block), or after `end` or `sequenceDiagram`, with any white
 * space between.
 */
function startsStatement(text: string, at: number): boolean {
  let start = at;
  while (start > 0 && INLINE_SPACE.test(text.charAt(start - 1))) start--;
  if (start === 0 || '\n\r;}'.includes(text.charAt(start - 1))) return true;
  // 16 characters hold the longer keyword and the character before it.
  return STATEMENT_OPENER.test(text.slice(Math.max(0, start - 16), start));
}

/**
 * Whether the text holds a sequence diagram statement that sets an actor's properties: its keyword
 * where a statement can start, and a colon before that statement ends. Reads the text once,
 * however many times the keyword is written.
 */
function setsActorData(text: string): boolean {
  // The first `:`, `;` or line break at or after the last keyword looked at.
  let stop = -1;
  for (const match of text.matchAll(ACTOR_DATA)) {
    const from = match.index + match[0].length;
    if (stop < from) {
      stop = from;
      while (stop < text.length && !':;\n\r'.includes(text.charAt(stop))) stop++;
    }
    if (text.charAt(stop) === ':' && startsStatement(text, match.index)) return true;
  }
  return false;
}

/**
 * Whether a diagram's text may make a request while Mermaid draws it: an image in a shape, an
 * actor's icon, a CSS loading call that could reach another host, or an import rule. The text is
 * read as it is written and as Mermaid reads it, and for CSS each of those also with its escapes
 * decoded. The diagram is then not drawn unless it sets `allowImages`. Takes time that grows in
 * step with the text's length.
 */
export function asksForImage(text: string): boolean {
  const read = asMermaidReads(text);
  const readings = read === text ? [text] : [text, read];
  return readings.some(
    (reading) =>
      IMAGE_KEY.test(reading) ||
      (SHAPE_DATA.test(reading) && SUSPECT.test(reading)) ||
      setsActorData(reading) ||
      [reading, decodeCssEscapes(reading)].some(
        (css) => IMPORT_RULE.test(css) || callLoadsFromAnotherHost(css),
      ),
  );
}
