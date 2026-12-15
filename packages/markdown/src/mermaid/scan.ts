// The check before drawing. Some requests are made while Mermaid draws, before the second cleaning
// (`sanitizeSvg`) sees the SVG, and no Mermaid setting stops them:
// - an image shape (`A@{ img: "https://…" }`): the image is fetched while the diagram is drawn;
// - a style the text defines (`classDef`, applied with `class` or `:::`, and `style`, `linkStyle`
//   or `cssClass`): Mermaid puts it into the page as live CSS in its temporary element while it
//   draws, so a `url()`, `image-set()` or other loading function in it is fetched at once.
// So text that may make such a request is refused before Mermaid is even loaded, unless the
// diagram sets `allowImages`.
//
// The rules read the whole text and are broad on purpose; some harmless diagrams are refused too.
// Mermaid reads a shape-data block as YAML, so the image key can be spelled without the letters
// `img:` in a row: with an escape (`"\x69mg":`) or an alias (`&k img` then `*k :`). A CSS escape
// can spell a function name (`\75rl(` is `url(`), so a backslash on a line that defines a style
// is refused. And a loading function is refused wherever it is written: a label that merely says
// "url(" or "@import", one that says "img:", and a diagram with shape data whose text has a
// backslash or the word "img" anywhere are all refused. `allowImages` draws them.

/** The key itself: `img` with an optional quote, optional spaces, then a colon. */
const IMAGE_KEY = /img['"]?\s*:/i;
/** A shape-data block, as in `A@{ … }`. */
const SHAPE_DATA = /@\s*\{/;
/** In text with shape data: the word `img`, or any backslash. */
const SUSPECT = /\bimg\b|\\/i;
/** A CSS function that loads from an address (`-webkit-image-set(` too), spaced from its parenthesis or not. */
const LOADING_CALL = /\b(?:url|src|image|image-set|cross-fade)\s*\(/i;
/** A CSS rule that loads another stylesheet. */
const IMPORT_RULE = /@import/i;
/** A backslash on a line that defines a style: a CSS escape there can spell a function name. */
const ESCAPED_STYLE = /\b(?:classDef|style|linkStyle|cssClass)\b[^\n]*\\/i;

/**
 * Whether a diagram's text may make a request while Mermaid draws it: an image in a shape, or CSS
 * that loads from an address (a `url()`, `src()`, `image()`, `image-set()` or `cross-fade()` call,
 * an `@import`, or a backslash on a line that defines a style). Text that merely mentions one, in
 * a label, is refused too. The diagram is then not drawn unless it sets `allowImages`.
 */
export function asksForImage(text: string): boolean {
  return (
    IMAGE_KEY.test(text) ||
    (SHAPE_DATA.test(text) && SUSPECT.test(text)) ||
    LOADING_CALL.test(text) ||
    IMPORT_RULE.test(text) ||
    ESCAPED_STYLE.test(text)
  );
}
