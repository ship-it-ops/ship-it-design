// The check before drawing. An image shape (`A@{ img: "https://…" }`) is the one request no
// Mermaid setting stops: the image is fetched while the diagram is drawn. So text that may ask for
// one is refused before Mermaid is even loaded, unless the diagram sets `allowImages`.
//
// Mermaid reads a shape-data block as YAML, so the key can be spelled without the letters `img:`
// in a row: with an escape (`"\x69mg":`) or an alias (`&k img` then `*k :`). The rules are broad on
// purpose. Some harmless diagrams are refused too: a label that says "img:", and a diagram with
// shape data whose text has a backslash or the word "img" anywhere. `allowImages` draws them.

/** The key itself: `img` with an optional quote, optional spaces, then a colon. */
const IMAGE_KEY = /img['"]?\s*:/i;
/** A shape-data block, as in `A@{ … }`. */
const SHAPE_DATA = /@\s*\{/;
/** In text with shape data: the word `img`, or any backslash. */
const SUSPECT = /\bimg\b|\\/i;

/** Whether a diagram's text may ask for an image in a shape. */
export function asksForImage(text: string): boolean {
  return IMAGE_KEY.test(text) || (SHAPE_DATA.test(text) && SUSPECT.test(text));
}
