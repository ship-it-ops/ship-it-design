// The second cleaning of the SVG Mermaid returns, before it is put in the page. It runs on a
// private DOMPurify instance, never on the shared default one: Mermaid adds hooks to that, and so
// may any other code in the app. The fragment it returns is the one put in the page, never turned
// back into markup and parsed again.
import DOMPurify, { type Config, type DOMPurify as Purifier } from 'dompurify';

const FRAGMENT = /^\s*#/;
const DATA_URL = /^\s*data:/i;
const WEB_ADDRESS = /^\s*https?:/i;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
/**
 * The attributes that hold one address and that Mermaid writes: each is kept only where
 * `keepsAddress` allows. Every other attribute that can make the browser load, submit or ping an
 * address is in `FORBID_ATTR`.
 */
const ADDRESS_ATTRIBUTES = new Set(['href', 'xlink:href', 'src']);
/**
 * The SVG elements that keep a `#` address: each names another element of the drawing by it, and
 * the browser requests nothing. On any other element, an `image` or an `img` above all, Chrome
 * resolves `#a` against the page's own address and requests the page. `use` is not here because
 * DOMPurify removes every `use` element.
 */
const REFERENCING_ELEMENTS = new Set([
  'textpath',
  'mpath',
  'feimage',
  'lineargradient',
  'radialgradient',
  'pattern',
  'filter',
]);
/**
 * The properties that keep a `url(#…)`: each takes a reference to an element of the drawing (a
 * paint server, a marker, a clip path, a mask or a filter), which the browser looks up and does not
 * request. In a property that takes an image instead (`background-image`, `content`, `cursor`,
 * `list-style`, `border-image`, `shape-outside` and others), Chrome resolves `url(#a)` against the
 * page's own address and requests the page; a custom property can be put in one by `var()`.
 */
const REFERENCE_PROPERTIES = new Set([
  'fill',
  'stroke',
  'marker',
  'marker-start',
  'marker-mid',
  'marker-end',
  'clip-path',
  'mask',
  'filter',
]);
/**
 * An attribute value that may hold CSS that loads something, and so goes through `cleanCss`: a
 * call to any function that loads from an address (`url(`, `src(`, `image(`, `image-set(`,
 * `-webkit-image-set(`, `cross-fade(`, `-moz-image-rect(`), spaced from its parenthesis or not, or
 * an escape.
 */
const CSS_SUSPECT = /(?:url|src|image|image-set|cross-fade|image-rect)\s*\(|\\/i;
/** Attributes no element inside a label keeps: either can make it a page-level name (`window.<id>`). */
const NAMING_ATTRIBUTES = new Set(['id', 'name']);
const CSS_ESCAPE = /\\(?:[0-9a-f]{1,6}\s?|[\s\S])/gi;
const IMPORT_RULE = /@import[^;]*;?/gi;
/** The start of every CSS function that can load from an address: `url(`, `src(`, `image(`, `image-set(`, `-webkit-image-set(`, `cross-fade(` and `-moz-image-rect(`. */
const LOADING_CALL = /(?:-moz-image-rect|-webkit-image-set|image-set|cross-fade|image|url|src)\(/gi;
/**
 * A whole `url(…)` call whose one argument is a `#` reference, quoted or not: the only call kept,
 * and only where `withReferencesOnly` allows.
 */
const FRAGMENT_URL = /^url\(\s*(['"]?)#[^\s'"()]*\1\s*\)$/i;
/** The start of a `url(` call, read where it stands. */
const URL_CALL = /url\(/iy;
/** The name of a declaration, read from where the declaration starts: the first thing in it. */
const DECLARATION_NAME = /[ \t\n\r\f]*([-a-z]+)[ \t\n\r\f]*:/iy;
/** The name of a selector that reaches out of a shadow root, read from where its colon ends. */
const SHADOW_NAME = /(?:host(?:-context)?|slotted|part)(?![-\w\u{80}-\u{10FFFF}])/iuy;
/**
 * The names of the at-rules kept, in any ASCII case: the two Mermaid 12.4.1 writes in a drawing's
 * CSS, `@keyframes` for its edge animations and `@media` for its rule for reduced motion.
 */
const KEPT_AT_RULE = /^(?:keyframes|media)$/i;
/** What the browser passes over before a rule: white space, comments, and `<!--` and `-->`. */
const BEFORE_RULE = /(?:\s|\/\*[\s\S]*?(?:\*\/|$)|<!--|-->)*/y;
/** An at-rule's name, read from just after its `@`. */
const AT_RULE_NAME = /[-\w\u{80}-\u{10FFFF}]*/uy;
/** An `@` and a name other than `keyframes` or `media`: an at-rule not kept, read as characters. */
const OTHER_AT_RULE = /@(?!(?:keyframes|media)(?![-\w\u{80}-\u{10FFFF}]))[-\w\u{80}-\u{10FFFF}]/iu;
/** The character that closes each kind of bracket. */
const CLOSER = new Map([
  ['(', ')'],
  ['[', ']'],
  ['{', '}'],
]);

/** Where the call whose arguments start at `start` ends: after its matching `)`, or at the end of the text. A parenthesis inside quotes does not count. */
function callEnd(css: string, start: number): number {
  let depth = 1;
  let quote = '';
  for (let i = start; i < css.length; i++) {
    const c = css.charAt(i);
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return i + 1;
  }
  return css.length;
}

/**
 * Whether CSS text names `:host`, `:host-context`, `::slotted` or `::part` anywhere, in any case,
 * with any comments between the colon and the name (the browser drops a comment there). It reads
 * the characters, not the rules, so it also finds one inside a string or a comment, where it would
 * do no harm: it cannot be misled by how the text is split into rules.
 */
function namesShadowSelector(css: string): boolean {
  if (!/host|slotted|part/i.test(css)) return false;
  // Where the run of comments starting at each position ends, or -1 when one is left open: worked
  // out once, from the end, so text full of open comments is not read again for every colon.
  const after = new Int32Array(css.length + 1);
  // The first `*/` at or after k + 1, and at or after k + 2: a comment's end is looked for from
  // two characters after its start, so `/*/` does not close itself.
  let close1 = -1;
  let close2 = -1;
  for (let k = css.length; k >= 0; k--) {
    after[k] = !css.startsWith('/*', k) ? k : close2 === -1 ? -1 : (after[close2 + 2] ?? -1);
    close2 = close1;
    if (css.startsWith('*/', k)) close1 = k;
  }
  for (let colon = css.indexOf(':'); colon !== -1; colon = css.indexOf(':', colon + 1)) {
    const name = after[colon + 1] ?? -1;
    if (name === -1) continue;
    SHADOW_NAME.lastIndex = name;
    if (SHADOW_NAME.test(css)) return true;
  }
  return false;
}

/**
 * Where a comment or a string that starts at `start` ends, as the browser reads it, or `start`
 * when none starts there. A comment left open runs to the end of the text; a string ends at its
 * quote, before a line break, or at the end. Escapes are already removed, so no quote is escaped.
 */
function skipCommentOrString(css: string, start: number): number {
  if (css.startsWith('/*', start)) {
    const end = css.indexOf('*/', start + 2);
    return end === -1 ? css.length : end + 2;
  }
  const quote = css.charAt(start);
  if (quote !== '"' && quote !== "'") return start;
  let i = start + 1;
  while (i < css.length && css.charAt(i) !== quote && !'\n\r\f'.includes(css.charAt(i))) i++;
  return css.charAt(i) === quote ? i + 1 : i;
}

/**
 * Where the bracket opened at `start` is closed: after its matching bracket, or at the end of the
 * text. Inside it, only that bracket closes it; other brackets open their own, and a stray closing
 * bracket of another kind is plain text, as the browser reads it.
 */
function blockEnd(css: string, start: number): number {
  const open = [CLOSER.get(css.charAt(start))];
  let i = start + 1;
  while (i < css.length && open.length > 0) {
    const skipped = skipCommentOrString(css, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const c = css.charAt(i);
    if (c === open[open.length - 1]) open.pop();
    else if (CLOSER.has(c)) open.push(CLOSER.get(c));
    i++;
  }
  return i;
}

/**
 * The name of the at-rule `prelude` starts, as written, or `null` when it starts none: what the
 * browser passes over before a rule is passed over first. Escapes are already removed, so none
 * spells a name.
 */
function atRuleName(prelude: string): string | null {
  BEFORE_RULE.lastIndex = 0;
  BEFORE_RULE.test(prelude);
  const at = BEFORE_RULE.lastIndex;
  if (prelude.charAt(at) !== '@') return null;
  AT_RULE_NAME.lastIndex = at + 1;
  return AT_RULE_NAME.exec(prelude)?.[0] ?? '';
}

/**
 * Removes every rule whose selector, or at-rule whose prelude (`@scope (:host)`), names a selector
 * that reaches out of the shadow root the drawing is written into: `:host` and `:host-context`
 * style the element the root is attached to, and through it the page around the drawing;
 * `::slotted` and `::part`, elements of other trees. Removes, too, every at-rule but `@media` and
 * `@keyframes`, the two Mermaid writes, with its block, or up to the `;` or `}` that ends it, or
 * the end of the text: some of the others, such as `@font-face` or `@property`, can apply beyond
 * the shadow root in some browsers, and the drawing needs none of them. A rule's prelude is the
 * text between the last `{`, `}` or `;` outside brackets, strings and comments, and its `{`; the
 * rules inside a kept `@media` are read as the others are. A removed rule, its block included,
 * leaves a space, so the text on either side cannot join. If the text still names such a selector
 * or at-rule after that, read as characters rather than rules (a bracket can be read differently
 * by the browser, such as in an unquoted `url(`), all of it is removed.
 */
function withoutRulesThatReachOut(css: string): string {
  let out = '';
  let from = 0;
  let prelude = 0;
  let i = 0;
  while (i < css.length) {
    const skipped = skipCommentOrString(css, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const c = css.charAt(i);
    if (c === '{') {
      const head = css.slice(prelude, i);
      const name = atRuleName(head);
      if (namesShadowSelector(head) || (name !== null && !KEPT_AT_RULE.test(name))) {
        out += `${css.slice(from, prelude)} `;
        from = prelude = i = blockEnd(css, i);
        continue;
      }
    } else if ((c === ';' || c === '}') && atRuleName(css.slice(prelude, i)) !== null) {
      // An at-rule with no block, such as `@layer a;`: neither kept one is written this way. The
      // `}` that ends the block around it stays.
      out += `${css.slice(from, prelude)} `;
      from = c === ';' ? i + 1 : i;
    }
    // A bracket in a selector or a value (`:is(…)`, `[title="…"]`): nothing inside it ends a rule.
    if (c === '(' || c === '[') {
      i = blockEnd(css, i);
      continue;
    }
    if (c === '{' || c === '}' || c === ';') prelude = i + 1;
    i++;
  }
  if (atRuleName(css.slice(prelude)) !== null) {
    out += `${css.slice(from, prelude)} `;
    from = css.length;
  }
  out += css.slice(from);
  return namesShadowSelector(out) || OTHER_AT_RULE.test(out) ? '' : out;
}

/**
 * Whether the character before `at` would make the `url` that starts there the end of a longer
 * token (`xurl(`, `-url(`, `#url(`, `@url(`, `1url(`): the browser then reads no `url()` call
 * there, and reads what follows by other rules.
 */
function joinsWithBefore(css: string, at: number): boolean {
  return at > 0 && (/[-\w@#]/.test(css.charAt(at - 1)) || css.charCodeAt(at - 1) >= 0x80);
}

/**
 * Keeps a `url(#…)` call only as the value of a property in `REFERENCE_PROPERTIES`, and replaces
 * every other `url(…)` call with `none`. With `property`, the text is that property's value, as a
 * presentation attribute's is (`marker-end="url(#a)"`). Without it, the text is a style sheet or a
 * style attribute, read declaration by declaration: a declaration starts after a `{`, `}` or `;`
 * outside brackets, strings and comments, and its name must be the first thing in it, so a comment
 * or anything else before the name keeps nothing. A call is read whole, as the browser reads an
 * unquoted `url(#…)` as one token whatever it holds; one whose `url` ends a longer token is not
 * kept. After a closing bracket that closes nothing, which browsers may not all read alike, no call
 * is kept.
 */
function withReferencesOnly(css: string, property?: string): string {
  let out = '';
  let from = 0;
  // The brackets open where the reading stands, as the characters that close them. Inside a `(` or
  // `[`, nothing ends a declaration.
  const open: string[] = [];
  let brackets = 0;
  let declaration = 0;
  // The name of the declaration that starts at `declaration`, read at its first call: `null` for
  // none, `undefined` until then.
  let name: string | null | undefined;
  let readable = true;
  let i = 0;
  while (i < css.length) {
    const skipped = skipCommentOrString(css, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    URL_CALL.lastIndex = i;
    if (URL_CALL.test(css)) {
      const end = callEnd(css, URL_CALL.lastIndex);
      let takes = property ?? null;
      if (property === undefined && readable) {
        if (name === undefined) {
          DECLARATION_NAME.lastIndex = declaration;
          name = DECLARATION_NAME.exec(css)?.[1]?.toLowerCase() ?? null;
        }
        takes = name;
      }
      const keep =
        takes !== null &&
        REFERENCE_PROPERTIES.has(takes) &&
        !joinsWithBefore(css, i) &&
        FRAGMENT_URL.test(css.slice(i, end));
      out += css.slice(from, i) + (keep ? css.slice(i, end) : 'none');
      from = i = end;
      continue;
    }
    const c = css.charAt(i);
    const closer = CLOSER.get(c);
    let ends = false;
    if (closer !== undefined) {
      ends = c === '{' && brackets === 0;
      if (c !== '{') brackets++;
      open.push(closer);
    } else if (c === ')' || c === ']' || c === '}') {
      if (open[open.length - 1] === c) {
        open.pop();
        if (c === '}') ends = brackets === 0;
        else brackets--;
      } else {
        readable = false;
      }
    } else if (c === ';') {
      ends = brackets === 0;
    }
    i++;
    if (ends) {
      declaration = i;
      name = undefined;
    }
  }
  return out + css.slice(from);
}

/**
 * Removes from CSS text everything that could load from an address: every `@import`, with a space
 * left in its place so the text on either side cannot join into another one
 * (`@imp@import x;ort "…"`); every `src()`, `image()`, `image-set()`, `-webkit-image-set()`,
 * `cross-fade()` and `-moz-image-rect()` call, whatever its arguments (`image-set()` takes a plain
 * string as an address, so its first argument proves nothing); and every `url()` call except one
 * whose one argument is a `#` reference (`url(#arrow)`). Each removed call, nested calls included,
 * becomes `none`; a call left open is removed to the end of the text. Escapes are removed, not
 * decoded, so they cannot spell a function name. Then it removes every rule whose selector names
 * `:host`, `:host-context`, `::slotted` or `::part`, and every at-rule but `@media` and
 * `@keyframes`: the drawing is written into a shadow root, and these can reach out of it (see
 * `withoutRulesThatReachOut`). Last, it keeps a `url(#…)` only as the value of `fill`, `stroke`,
 * `marker`, `marker-start`, `marker-mid`, `marker-end`, `clip-path`, `mask` or `filter`, which
 * take a reference to an element, and makes every other one `none` (see `withReferencesOnly`).
 * `property` names the property the text is the value of, for a presentation attribute; without
 * it, the text is a style sheet or a style attribute.
 */
export function cleanCss(text: string, property?: string): string {
  const css = text.replace(CSS_ESCAPE, '').replace(IMPORT_RULE, ' ');
  let out = '';
  let from = 0;
  for (const match of css.matchAll(LOADING_CALL)) {
    if (match.index < from) continue; // inside a call already removed
    const end = callEnd(css, match.index + match[0].length);
    const call = css.slice(match.index, end);
    out += css.slice(from, match.index) + (FRAGMENT_URL.test(call) ? call : 'none');
    from = end;
  }
  return withReferencesOnly(withoutRulesThatReachOut(out + css.slice(from)), property);
}

const CONFIG: Config = {
  USE_PROFILES: { html: true, svg: true, svgFilters: true },
  // As Mermaid's own final cleaning does: labels are HTML inside <foreignObject>.
  ADD_TAGS: ['foreignobject'],
  ADD_ATTR: ['dominant-baseline'],
  HTML_INTEGRATION_POINTS: { foreignobject: true },
  // A removed element keeps its content (DOMPurify's default), so a link becomes its text.
  // Form controls, media, image maps, dialogs and disclosures (`details`, `summary`): a label's
  // HTML could otherwise post a form to another host, load media, or put a focusable control
  // inside the aria-hidden host.
  FORBID_TAGS: [
    'a',
    'script',
    'iframe',
    'object',
    'embed',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'option',
    'datalist',
    'video',
    'audio',
    'source',
    'track',
    'picture',
    'map',
    'area',
    'dialog',
    'details',
    'summary',
  ],
  // Every attribute that can load, submit or ping an address, but the three Mermaid writes. A
  // `srcset`, `imagesrcset` or `ping` holds a list of addresses: a first one that points inside the
  // diagram says nothing about the next, which can name another host.
  FORBID_ATTR: [
    'tabindex',
    'popover',
    'popovertarget',
    'usemap',
    'srcset',
    'imagesrcset',
    'ping',
    'background',
    'poster',
    'action',
    'formaction',
    'data',
  ],
};

/** Whether the value of `href`, `xlink:href` or `src` may stay on `element`. */
function keepsAddress(element: Element, value: string, allowImages: boolean): boolean {
  const tag = element.nodeName.toLowerCase();
  if (FRAGMENT.test(value)) {
    return element.namespaceURI === SVG_NAMESPACE && REFERENCING_ELEMENTS.has(tag);
  }
  if (DATA_URL.test(value)) return tag === 'img' || tag === 'image';
  // `image` is the element Mermaid draws an image shape with.
  return allowImages && tag === 'image' && WEB_ADDRESS.test(value);
}

/** Whether `node` is inside a `foreignObject`, where Mermaid writes a label's HTML. */
function inLabel(node: Element): boolean {
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    if (parent.localName.toLowerCase() === 'foreignobject') return true;
  }
  return false;
}

/** One private instance per value of `allowImages`, made the first time it is needed. */
const instances = new Map<boolean, Purifier>();

function purifier(allowImages: boolean): Purifier {
  const existing = instances.get(allowImages);
  if (existing) return existing;
  // Never at module load: this entry is also evaluated on the server and by plain Node.
  if (typeof window === 'undefined') {
    throw new Error('sanitizeSvg needs a DOM: it cannot clean an SVG without one.');
  }
  const purify = DOMPurify(window);
  // DOMPurify returns its input unchanged when it cannot run; that must never reach the page.
  if (!purify.isSupported) {
    throw new Error('sanitizeSvg cannot run DOMPurify in this environment.');
  }
  purify.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName === 'style') node.textContent = cleanCss(node.textContent ?? '');
  });
  purify.addHook('uponSanitizeAttribute', (node, data) => {
    // The SVG's own elements keep their ids: markers and clip paths are referenced by `url(#…)`.
    if (NAMING_ATTRIBUTES.has(data.attrName) && inLabel(node)) {
      data.keepAttr = false;
      return;
    }
    if (ADDRESS_ATTRIBUTES.has(data.attrName)) {
      if (!keepsAddress(node, data.attrValue, allowImages)) {
        data.keepAttr = false;
        return;
      }
    }
    if (data.attrName === 'style') {
      data.attrValue = cleanCss(data.attrValue);
    } else if (CSS_SUSPECT.test(data.attrValue)) {
      // Read as the value of the property the attribute names, as a presentation attribute is.
      data.attrValue = cleanCss(data.attrValue, data.attrName);
    }
  });
  instances.set(allowImages, purify);
  return purify;
}

/**
 * Cleans the SVG Mermaid returned, again, and returns it as DOM nodes: links unwrapped; scripts,
 * frames, embedded objects, form controls, media, image maps, dialogs and disclosures removed,
 * with every `on…`, `tabindex`, `popover`, `popovertarget` and `usemap` attribute, every address
 * attribute Mermaid never writes (`srcset`, `imagesrcset`, `ping`, `background`, `poster`,
 * `action`, `formaction`, `data`), and every `id` and `name` inside a label (a `foreignObject`);
 * CSS stripped of every call that loads from an address but a `url(#…)` in `fill`, `stroke`,
 * `marker`, `marker-start`, `marker-mid`, `marker-end`, `clip-path`, `mask` or `filter`, of every
 * at-rule but `@media` and `@keyframes`, and of every rule that reaches out of the shadow root (see
 * `cleanCss`); and no `href`, `xlink:href` or `src` kept unless it is a `#` reference on an SVG
 * element that names another element by it (`textPath`, `mpath`, `feImage`, the gradients,
 * `pattern`, `filter`; no `use` element is kept at all), is a `data:` image, or, with `allowImages`, is an image shape's `http(s)`
 * address. It cleans only the copy put in the page: it cannot stop a request made while Mermaid
 * draws. Throws when it cannot run, rather than return its input.
 */
export function sanitizeSvg(svg: string, options?: { allowImages?: boolean }): DocumentFragment {
  const purify = purifier(options?.allowImages ?? false);
  const fragment = purify.sanitize(svg, { ...CONFIG, RETURN_DOM_FRAGMENT: true });
  if (!fragment) throw new Error('sanitizeSvg could not parse the SVG.');
  return fragment;
}
