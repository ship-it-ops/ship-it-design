// Which link and image addresses in Markdown text are kept, and which of them lead to another
// site. The text is often written by someone other than the application, so an address is read
// the way a browser's URL parser reads it, not the way it looks. That reading is `normaliseHref`
// from `@ship-it-ui/ui`, the one `isInternalHref` uses, so a fix to it reaches both.

import { normaliseHref } from '@ship-it-ui/ui';

/** The schemes an address may have and still be kept. */
const KEPT_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);

/** The schemes of an address on another site. */
const WEB_SCHEMES = new Set(['http', 'https']);

/** Leading and trailing control characters and spaces, which a browser's URL parser drops. */
// eslint-disable-next-line no-control-regex
const OUTER_CONTROLS = /^[\u0000- ]+|[\u0000- ]+$/g;

/**
 * The scheme of a normalised address, lower-cased: the part before the first `:`, when that
 * comes before any `/`, `?` or `#`. `undefined` when the address has none, so it is relative.
 */
function schemeOf(normalised: string): string | undefined {
  const colon = normalised.indexOf(':');
  if (colon === -1) return undefined;
  const pathStart = normalised.search(/[/?#]/);
  if (pathStart !== -1 && pathStart < colon) return undefined;
  return normalised.slice(0, colon).toLowerCase();
}

/**
 * The address if it is safe to put in a link or an image, or `''` if it is not.
 *
 * An address is kept when it is relative (it starts with `#`, `/`, `.` or `?`, or has no scheme)
 * or its scheme is `http`, `https`, `mailto` or `tel`; it is then returned with leading and
 * trailing control characters and spaces trimmed. Any other scheme (`javascript:`, `data:`,
 * `vbscript:`, `file:` …) is dropped, however it is cased or broken up by tabs and newlines.
 */
export function safeUrl(url: string): string {
  const normalised = normaliseHref(url);
  const scheme = /^[#/.?]/.test(normalised) ? undefined : schemeOf(normalised);
  if (scheme === undefined || KEPT_SCHEMES.has(scheme)) return url.replace(OUTER_CONTROLS, '');
  return '';
}

/**
 * Whether the address leads to another site: it is protocol-relative (`//host`, or `/\host`,
 * which a browser reads the same way), or its scheme is `http` or `https`. Decided by the
 * scheme, not by a `http://` prefix: a browser opens `http:host` and `http:/host` as
 * `http://host/`.
 */
export function isExternalUrl(url: string): boolean {
  const normalised = normaliseHref(url);
  if (normalised.startsWith('//')) return true;
  const scheme = schemeOf(normalised);
  return scheme !== undefined && WEB_SCHEMES.has(scheme);
}
