import mermaid from 'mermaid';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { fastestCpuMs } from '../test/cpu-time';

import { buildConfig } from './config';
import { cleanCss, sanitizeSvg } from './sanitize-svg';
import { FALLBACK } from './tokens';

const EVIL = 'https://evil.example';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * The SVG elements whose `#` address names another element of the drawing: the browser loads
 * nothing for it. On any other element, an `image` or an `img` above all, Chrome resolves `#a`
 * against the page's own address and requests the page again.
 */
const REFERENCING_ELEMENTS = [
  'textpath',
  'mpath',
  'feimage',
  'lineargradient',
  'radialgradient',
  'pattern',
  'filter',
];
/** The properties whose `url(#…)` names an element of the drawing, so the browser loads nothing. */
const REFERENCE_PROPERTIES = [
  'fill',
  'stroke',
  'marker',
  'marker-start',
  'marker-mid',
  'marker-end',
  'clip-path',
  'mask',
  'filter',
];
const REFERENCE_DECLARATION = new RegExp(`^\\s*(?:${REFERENCE_PROPERTIES.join('|')})\\s*:`, 'i');

/**
 * Every `url(` in CSS text whose declaration, read back to the last `;`, `{` or `}`, does not start
 * with a property that takes an element reference.
 */
function urlsOutsideReferences(css: string): string[] {
  return [...css.matchAll(/url\(/gi)].flatMap(({ index }) => {
    const declaration = css.slice(0, index).split(/[;{}]/).pop() ?? '';
    return REFERENCE_DECLARATION.test(declaration) ? [] : [`${declaration}url(`];
  });
}

/** An SVG holding `body`, with the namespaces Mermaid writes. */
function svg(body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 50">${body}</svg>`;
}

/** An SVG holding `html` in a label, as Mermaid writes an HTML label. */
function label(html: string): string {
  return svg(
    `<g class="label"><foreignObject width="100" height="50"><div xmlns="http://www.w3.org/1999/xhtml">${html}</div></foreignObject></g>`,
  );
}

/** Every element of the fragment. */
function elements(fragment: DocumentFragment): Element[] {
  return [...fragment.querySelectorAll('*')];
}

/** The elements of the fragment whose name is `name`, whatever the case the parser gave it. */
function named(fragment: DocumentFragment, name: string): Element[] {
  return elements(fragment).filter((el) => el.localName.toLowerCase() === name.toLowerCase());
}

/** Every attribute of every element of the fragment. */
function attributes(fragment: DocumentFragment) {
  return elements(fragment).flatMap((el) =>
    [...el.attributes].map((attr) => ({
      tag: el.localName.toLowerCase(),
      svg: el.namespaceURI === SVG_NAMESPACE,
      name: attr.name.toLowerCase(),
      value: attr.value,
    })),
  );
}

/** The fragment as markup. */
function markupOf(fragment: DocumentFragment): string {
  const container = document.createElement('div');
  container.append(fragment.cloneNode(true));
  return container.innerHTML;
}

/** The text of every `<style>` element of the fragment. */
function styleTexts(fragment: DocumentFragment): string[] {
  return named(fragment, 'style').map((el) => el.textContent ?? '');
}

const FORBIDDEN_TAGS = [
  'script',
  'iframe',
  'object',
  'embed',
  'a',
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
];
const FORBIDDEN_ATTRIBUTES = ['tabindex', 'popover', 'popovertarget', 'usemap'];
const ADDRESS_ATTRIBUTES = [
  'href',
  'xlink:href',
  'src',
  'srcset',
  'imagesrcset',
  'poster',
  'background',
  'action',
  'formaction',
  'data',
  'ping',
];
/** The address attributes Mermaid never writes: `sanitizeSvg` keeps none of them. */
const UNWRITTEN_ADDRESS_ATTRIBUTES = [
  'srcset',
  'imagesrcset',
  'ping',
  'background',
  'poster',
  'action',
  'formaction',
  'data',
];

/**
 * Every address an attribute's value holds. A `srcset` is a list of candidates split by commas,
 * each an address and its descriptor; a `ping`, addresses split by spaces. A comma inside an
 * address only splits it further, which reports more, never less.
 */
function addressesIn(name: string, value: string): string[] {
  if (name === 'srcset' || name === 'imagesrcset') {
    return value
      .split(',')
      .map((candidate) => candidate.trim().split(/\s+/)[0] ?? '')
      .filter(Boolean);
  }
  if (name === 'ping') return value.trim().split(/\s+/).filter(Boolean);
  return [value];
}
/** Every CSS call that can load something, and `@import`. */
const LOADING_CSS =
  /(?:-moz-image-rect|-webkit-image-set|image-set|cross-fade|image|src)\(|@import/i;

/** Every `url(…)` in CSS text whose argument is not a `#` reference. */
function outsideUrls(css: string): string[] {
  return [...css.matchAll(/url\(([^)]*)\)?/gi)]
    .filter((match) => !/^\s*(['"]?)#/.test(match[1] ?? ''))
    .map((match) => match[0]);
}

/**
 * Everything `sanitizeSvg` guarantees about what it returns, as a list of what breaks it; empty
 * when it holds.
 */
function problems(fragment: DocumentFragment, allowImages = false): string[] {
  const found: string[] = [];
  for (const tag of FORBIDDEN_TAGS) {
    if (named(fragment, tag).length > 0) found.push(`element ${tag}`);
  }
  for (const { tag, svg, name, value } of attributes(fragment)) {
    if (name.startsWith('on')) found.push(`${tag} ${name}`);
    if (FORBIDDEN_ATTRIBUTES.includes(name)) found.push(`${tag} ${name}`);
    if (/javascript:/i.test(value)) found.push(`${tag} ${name}=${value}`);
    if (ADDRESS_ATTRIBUTES.includes(name)) {
      const kept = (address: string) =>
        (/^\s*#/.test(address) && svg && REFERENCING_ELEMENTS.includes(tag)) ||
        (/^\s*data:/i.test(address) && (tag === 'img' || tag === 'image')) ||
        (allowImages && /^\s*https?:/i.test(address) && tag === 'image');
      if (!addressesIn(name, value).every(kept)) found.push(`${tag} ${name}=${value}`);
    }
    if (LOADING_CSS.test(value) || outsideUrls(value).length > 0) {
      found.push(`${tag} ${name}=${value}`);
    }
    const misplaced =
      name === 'style'
        ? urlsOutsideReferences(value).length > 0
        : /url\(/i.test(value) && !REFERENCE_PROPERTIES.includes(name);
    if (misplaced) found.push(`${tag} ${name}=${value}`);
  }
  for (const css of styleTexts(fragment)) {
    if (LOADING_CSS.test(css) || outsideUrls(css).length > 0) found.push(`<style> ${css}`);
    if (urlsOutsideReferences(css).length > 0) found.push(`<style> ${css}`);
  }
  return found;
}

describe('sanitizeSvg removes', () => {
  it.each<[string, string, ((fragment: DocumentFragment) => void)?]>([
    ['a script', svg(`<script>window.__probe = 1</script><g><rect/></g>`)],
    ['an onclick and an onmouseover', svg(`<g onclick="go()" onmouseover="go()"><rect/></g>`)],
    [
      'a link with xlink:href, keeping its text',
      svg(`<a xlink:href="${EVIL}/x"><text>Docs</text></a>`),
      (fragment) => expect(fragment.textContent).toContain('Docs'),
    ],
    [
      'a link with href, keeping its text',
      label(`<a href="${EVIL}/x">Read more</a>`),
      (fragment) => expect(fragment.textContent).toContain('Read more'),
    ],
    ['an image with an https href', svg(`<image href="${EVIL}/a.png" width="10" height="10"/>`)],
    [
      'an image with an https xlink:href',
      svg(`<image xlink:href="${EVIL}/a.png" width="10" height="10"/>`),
    ],
    ['an img with an https src in a label', label(`<img src="${EVIL}/a.png">`)],
    [
      'an https srcset, keeping a data: src',
      label(`<img src="data:image/png;base64,AAAA" srcset="${EVIL}/a.png 2x">`),
      (fragment) => {
        const [img] = named(fragment, 'img');
        expect(img?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
        expect(img?.hasAttribute('srcset')).toBe(false);
      },
    ],
    [
      'a srcset whose first candidate points inside the diagram, and the next to another host',
      label(`<img class="kept" srcset="#a 1w, ${EVIL}/x.png 9999w" sizes="9999px">`),
      (fragment) => {
        const [img] = named(fragment, 'img');
        expect(img?.getAttribute('class')).toBe('kept');
        expect(img?.hasAttribute('srcset')).toBe(false);
      },
    ],
    [
      "a srcset on an image shape, keeping the shape's data: address",
      svg(
        `<image href="data:image/png;base64,AAAA" srcset="#a 1x, ${EVIL}/x.png 2x" width="1" height="1"/>`,
      ),
      (fragment) => {
        const [image] = named(fragment, 'image');
        expect(image?.getAttribute('href')).toBe('data:image/png;base64,AAAA');
        expect(image?.hasAttribute('srcset')).toBe(false);
      },
    ],
    [
      'a form posting to another host, keeping the button text',
      label(
        `<form action="${EVIL}/post" method="post"><input name="pw"><button formaction="${EVIL}/other">Sign in</button></form>`,
      ),
      (fragment) => expect(fragment.textContent).toContain('Sign in'),
    ],
    ['a textarea', label(`<textarea>notes</textarea>`)],
    ['a select with an option', label(`<select><option>One</option></select>`)],
    [
      'a video with an https poster and src',
      label(`<video poster="${EVIL}/p.png" src="${EVIL}/v.mp4"></video>`),
    ],
    ['an audio with an https src', label(`<audio src="${EVIL}/a.mp3"></audio>`)],
    ['a source with an https srcset', label(`<picture><source srcset="${EVIL}/a.png"></picture>`)],
    ['an input type="image"', label(`<input type="image" src="${EVIL}/i.png">`)],
    [
      'a background attribute',
      label(`<table background="${EVIL}/b.png"><tbody><tr><td>cell</td></tr></tbody></table>`),
    ],
    ['a tabindex', label(`<span tabindex="0">focus me</span>`)],
    [
      'a popover and a popovertarget',
      label(`<div popover id="p">pop</div><button popovertarget="p">open</button>`),
    ],
    [
      'a usemap and an image map',
      label(
        `<img src="data:image/png;base64,AAAA" usemap="#m"><map name="m"><area href="${EVIL}/x" shape="rect" coords="0,0,1,1"></map>`,
      ),
    ],
    ['a dialog', label(`<dialog open>hello</dialog>`)],
    [
      'a details holding a summary, keeping the summary text',
      label(`<details open><summary>Open</summary>hidden text</details>`),
      (fragment) => expect(fragment.textContent).toContain('Open'),
    ],
    [
      'an feImage with an https href',
      svg(
        `<defs><filter id="f"><feImage href="${EVIL}/f.png"/></filter></defs><rect filter="url(#f)"/>`,
      ),
    ],
    ['a use with an https href', svg(`<use href="${EVIL}/sprite.svg#icon"/>`)],
    ['an object with data', label(`<object data="${EVIL}/o.svg"></object>`)],
    [
      'url() to another host in a style attribute and a <style> rule',
      svg(
        `<style>.a { background: url(${EVIL}/s.png) }</style><rect class="a" style="fill: url(${EVIL}/f.png)"/>`,
      ),
    ],
    [
      'URL() with spaces and quotes',
      svg(
        `<style>.a { background: URL( "${EVIL}/s.png" ) }</style><rect style="background: URL( '${EVIL}/f.png' )"/>`,
      ),
    ],
    [
      'image-set() to another host',
      svg(
        `<style>.a { background: image-set("${EVIL}/s.png" 1x) }</style><rect style="background: image-set('${EVIL}/f.png' 1x)"/>`,
      ),
    ],
    [
      '-moz-image-rect() to another host',
      svg(
        `<style>.a { background: -moz-image-rect("${EVIL}/s.png", 0, 1, 1, 0) }</style><rect style="background: -moz-image-rect('${EVIL}/f.png', 0, 1, 1, 0)"/>`,
      ),
    ],
    [
      'image-set() whose first address is a # reference',
      svg(
        `<style>.a { background: image-set("#a" 1x, "${EVIL}/x.png" 2x) }</style><rect style='background: image-set("#a" 1x, "${EVIL}/x.png" 2x)'/>`,
      ),
    ],
    ['@import', svg(`<style>@import url(${EVIL}/i.css); .a { fill: red }</style>`)],
    [
      '@import written around another @import',
      svg(`<style>@imp@import x;ort "${EVIL}/i.css"; .a { fill: red }</style>`),
    ],
    [
      'a url() spelled with an escape',
      svg(
        `<style>.a { background: u\\72l(${EVIL}/s.png) }</style><rect style="background: u\\72l(${EVIL}/f.png)"/>`,
      ),
    ],
    ['a fill attribute with url()', svg(`<rect fill="url(${EVIL}/f.png)"/>`)],
    // Each value holds one loading call and no `url(` or backslash, so each needs its own name in
    // the check that sends an attribute's value to `cleanCss`.
    ...['mask', 'fill', 'filter'].flatMap((attribute) =>
      [
        `image-set('${EVIL}/x.png' 1x)`,
        `-webkit-image-set('${EVIL}/x.png' 1x)`,
        `src('${EVIL}/x.png')`,
        `cross-fade('${EVIL}/x.png' 50%, '${EVIL}/y.png')`,
        `-moz-image-rect('${EVIL}/x.png', 0, 10, 10, 0)`,
        `image('${EVIL}/x.png')`,
      ].map((value): [string, string] => [
        `a ${attribute} attribute with ${value.slice(0, value.indexOf("'"))}…`,
        svg(`<rect ${attribute}="${value}"/>`),
      ]),
    ),
    [
      'javascript: addresses',
      svg(`<a href="javascript:go()"><text>x</text></a><use href="javascript:go()"/>`),
    ],
    [
      'an iframe, an object and an embed',
      label(
        `<iframe src="${EVIL}/f"></iframe><object data="${EVIL}/o"></object><embed src="${EVIL}/e">`,
      ),
    ],
  ])('%s', (_name, input, extra) => {
    const fragment = sanitizeSvg(input);
    expect(problems(fragment)).toEqual([]);
    extra?.(fragment);
  });

  // DOMPurify 3.5.1 keeps `action` and `poster` itself, so only the address rule removes them.
  // It already drops `ping`, `data` and `formaction`: for those three this pins the outcome.
  it.each(['ping', 'data', 'action', 'formaction', 'poster'])(
    'an https address in %s, on a g and on a span in a label',
    (attribute) => {
      const fragment = sanitizeSvg(
        svg(
          `<g class="kept" ${attribute}="${EVIL}/g"><rect/></g>` +
            `<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml"><span class="kept" ${attribute}="${EVIL}/span">text</span></div></foreignObject>`,
        ),
      );
      const [g] = named(fragment, 'g');
      const [span] = named(fragment, 'span');
      expect(g?.getAttribute('class')).toBe('kept');
      expect(span?.getAttribute('class')).toBe('kept');
      expect(g?.hasAttribute(attribute)).toBe(false);
      expect(span?.hasAttribute(attribute)).toBe(false);
    },
  );

  // A value that starts with a # reference says nothing about the rest of a list: in a `srcset`,
  // `imagesrcset` or `ping`, the next address can be another host's. Mermaid writes none of these
  // attributes, so each is removed whatever it holds.
  it.each(UNWRITTEN_ADDRESS_ATTRIBUTES)(
    '%s, even when its value starts with a # reference, on a g, and on an img and a span in a label',
    (attribute) => {
      const value = `#a 1x, ${EVIL}/x.png 2x`;
      const fragment = sanitizeSvg(
        svg(
          `<g class="kept" ${attribute}="${value}"><rect/></g>` +
            `<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">` +
            `<img class="kept" ${attribute}="${value}"><span class="kept" ${attribute}="${value}">text</span>` +
            `</div></foreignObject>`,
        ),
      );
      const kept = [...named(fragment, 'g'), ...named(fragment, 'img'), ...named(fragment, 'span')];
      expect(kept.map((el) => el.localName)).toEqual(['g', 'img', 'span']);
      for (const el of kept) {
        expect(el.getAttribute('class'), el.localName).toBe('kept');
        expect(el.hasAttribute(attribute), `${el.localName} ${attribute}`).toBe(false);
      }
      expect(problems(fragment)).toEqual([]);
    },
  );

  it("an id and a name inside a label, and keeps the ids of the SVG's own elements", () => {
    const fragment = sanitizeSvg(
      svg(
        `<defs><marker id="arrow" viewBox="0 0 10 10"><path d="M0 0L10 5L0 10z"/></marker></defs>` +
          `<g id="node-a"><rect/>` +
          `<foreignObject width="100" height="50"><div xmlns="http://www.w3.org/1999/xhtml" id="label-a">` +
          `<span id="__mermaidProbe" name="__mermaidProbe" class="nodeLabel">x</span><p name="p">y</p>` +
          `</div></foreignObject></g>`,
      ),
    );
    expect(named(fragment, 'marker')[0]?.getAttribute('id')).toBe('arrow');
    expect(named(fragment, 'g')[0]?.getAttribute('id')).toBe('node-a');
    const [object] = named(fragment, 'foreignObject');
    const inside = [...(object?.querySelectorAll('*') ?? [])];
    expect(inside.map((el) => el.localName)).toEqual(['div', 'span', 'p']);
    for (const el of inside) {
      expect(el.hasAttribute('id'), `${el.localName} id`).toBe(false);
      expect(el.hasAttribute('name'), `${el.localName} name`).toBe(false);
    }
    expect(named(fragment, 'span')[0]?.getAttribute('class')).toBe('nodeLabel');
  });
});

describe('sanitizeSvg, when it cannot run', () => {
  afterEach(() => {
    vi.doUnmock('dompurify');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('throws, rather than return its input, when DOMPurify reports it cannot run', async () => {
    // DOMPurify returns its input unchanged when it cannot run.
    const sanitize = vi.fn((input: string) => input);
    vi.resetModules();
    vi.doMock('dompurify', () => ({
      default: () => ({ isSupported: false, addHook: vi.fn(), sanitize }),
    }));
    const fresh = await import('./sanitize-svg');
    expect(() => fresh.sanitizeSvg(svg('<g><rect/></g>'))).toThrow('cannot run DOMPurify');
    expect(sanitize).not.toHaveBeenCalled();
  });

  it('throws, rather than return its input, when there is no DOM', async () => {
    vi.resetModules();
    vi.stubGlobal('window', undefined);
    const fresh = await import('./sanitize-svg');
    expect(() => fresh.sanitizeSvg(svg('<g><rect/></g>'))).toThrow('needs a DOM');
  });
});

describe('sanitizeSvg keeps', () => {
  it('url(#…) in a marker-end attribute, a <style> rule and a style attribute', () => {
    const fragment = sanitizeSvg(
      svg(
        `<style>.edge { marker-end: url(#arrow) }</style><path d="M0 0L1 1" marker-end="url(#marker)"/><rect style="fill: url(#arrow)"/>`,
      ),
    );
    expect(named(fragment, 'path')[0]?.getAttribute('marker-end')).toBe('url(#marker)');
    expect(styleTexts(fragment)[0]).toContain('marker-end: url(#arrow)');
    expect(named(fragment, 'rect')[0]?.getAttribute('style')).toContain('fill: url(#arrow)');
  });

  it('an address that points inside the diagram', () => {
    const fragment = sanitizeSvg(
      svg(
        `<defs><path id="p" d="M0 0L10 0"/></defs><text><textPath href="#p" xlink:href="#p">Along</textPath></text>`,
      ),
    );
    const [path] = named(fragment, 'textPath');
    expect(path?.getAttribute('href')).toBe('#p');
    expect(path?.getAttribute('xlink:href')).toBe('#p');
  });

  it('no use element, even one that points inside the diagram (DOMPurify never allows use)', () => {
    const fragment = sanitizeSvg(svg(`<defs><g id="a"><rect/></g></defs><use href="#a"/>`));
    expect(named(fragment, 'use')).toEqual([]);
    expect(named(fragment, 'rect')).toHaveLength(1);
  });

  it('an image and an img with a data: address', () => {
    const fragment = sanitizeSvg(
      svg(
        `<image href="data:image/png;base64,AAAA" width="1" height="1"/><foreignObject width="1" height="1"><div xmlns="http://www.w3.org/1999/xhtml"><img src="data:image/png;base64,BBBB"></div></foreignObject>`,
      ),
    );
    expect(named(fragment, 'image')[0]?.getAttribute('href')).toBe('data:image/png;base64,AAAA');
    expect(named(fragment, 'img')[0]?.getAttribute('src')).toBe('data:image/png;base64,BBBB');
  });

  it("an image shape's https address only with allowImages, and never an img's", () => {
    const input = svg(
      `<image href="https://images.example/a.png" width="1" height="1"/><foreignObject width="1" height="1"><div xmlns="http://www.w3.org/1999/xhtml"><img src="https://images.example/b.png"></div></foreignObject>`,
    );
    const allowed = sanitizeSvg(input, { allowImages: true });
    expect(named(allowed, 'image')[0]?.getAttribute('href')).toBe('https://images.example/a.png');
    expect(named(allowed, 'img')[0]?.hasAttribute('src')).toBe(false);
    expect(problems(allowed, true)).toEqual([]);

    const refused = sanitizeSvg(input);
    expect(named(refused, 'image')[0]?.hasAttribute('href')).toBe(false);
    expect(named(refused, 'img')[0]?.hasAttribute('src')).toBe(false);
  });

  it('a plain Mermaid diagram, element by element', () => {
    const fragment = sanitizeSvg(
      `<svg id="ship-mermaid-1" xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 120 60" style="max-width: 120px;" role="graphics-document document" aria-roledescription="flowchart-v2" aria-labelledby="chart-title-ship-mermaid-1" aria-describedby="chart-desc-ship-mermaid-1">` +
        `<title id="chart-title-ship-mermaid-1">Release flow</title>` +
        `<desc id="chart-desc-ship-mermaid-1">How a release moves</desc>` +
        `<style>#ship-mermaid-1{font-family:Inter;fill:#333;}#ship-mermaid-1 .flowchart-link{stroke:#5a5a63;}</style>` +
        `<defs><marker id="ship-mermaid-1_arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>` +
        `<g class="root"><rect class="basic label-container" x="0" y="0" width="60" height="30"/>` +
        `<path d="M60,15L120,15" class="flowchart-link" marker-end="url(#ship-mermaid-1_arrow)"/>` +
        `<text x="10" y="10" dominant-baseline="middle">Edge</text>` +
        `<foreignObject width="60" height="30"><div xmlns="http://www.w3.org/1999/xhtml" style="display: table-cell"><span class="nodeLabel"><p>Start</p></span></div></foreignObject>` +
        `</g></svg>`,
    );
    const [root] = named(fragment, 'svg');
    expect(root?.getAttribute('viewBox')).toBe('0 0 120 60');
    expect(root?.getAttribute('role')).toBe('graphics-document document');
    expect(root?.getAttribute('aria-roledescription')).toBe('flowchart-v2');
    expect(root?.getAttribute('aria-labelledby')).toBe('chart-title-ship-mermaid-1');
    expect(named(fragment, 'title')[0]?.textContent).toBe('Release flow');
    expect(named(fragment, 'desc')[0]?.textContent).toBe('How a release moves');
    expect(styleTexts(fragment)[0]).toContain('#ship-mermaid-1 .flowchart-link{stroke:#5a5a63;}');
    expect(named(fragment, 'marker')[0]?.parentElement?.localName).toBe('defs');
    expect(named(fragment, 'g')).toHaveLength(1);
    expect(named(fragment, 'rect')[0]?.getAttribute('width')).toBe('60');
    expect(named(fragment, 'path')).toHaveLength(2);
    expect(named(fragment, 'path')[1]?.getAttribute('marker-end')).toBe(
      'url(#ship-mermaid-1_arrow)',
    );
    expect(named(fragment, 'text')[0]?.getAttribute('dominant-baseline')).toBe('middle');
    const [label] = named(fragment, 'foreignObject');
    expect(label?.querySelector('div')?.getAttribute('style')).toBe('display: table-cell');
    expect(label?.querySelector('span.nodeLabel p')?.textContent).toBe('Start');
    expect(problems(fragment)).toEqual([]);
  });

  it('returns a fragment, never a string', () => {
    expect(sanitizeSvg(svg('<g><rect/></g>'))).toBeInstanceOf(DocumentFragment);
  });
});

/**
 * Properties that take an image, each with a value holding `url(#a)`: Chrome resolves the
 * reference against the page's own address and requests the page again. A custom property holds
 * no image itself, but `var()` can put its value in one later.
 */
const IMAGE_PROPERTIES: [string, string][] = [
  ['background-image', 'url(#a)'],
  ['background', 'red url(#a) no-repeat'],
  ['list-style-image', 'url(#a)'],
  ['list-style', 'square url(#a) inside'],
  ['content', 'url(#a)'],
  ['border-image-source', 'url(#a)'],
  ['border-image', 'url(#a) 30 round'],
  ['cursor', 'url(#a), auto'],
  ['mask-image', 'url(#a)'],
  ['-webkit-mask-image', 'url(#a)'],
  ['-webkit-mask', 'url(#a)'],
  ['mask-border-source', 'url(#a)'],
  ['shape-outside', 'url(#a)'],
  ['-webkit-box-reflect', 'below 0 url(#a)'],
  ['--image', 'url(#a)'],
];

describe('sanitizeSvg, for a # reference', () => {
  it.each(IMAGE_PROPERTIES)(
    'removes url(#a) from %s, in a <style> rule, a style attribute and an attribute',
    (property, value) => {
      const fragment = sanitizeSvg(
        svg(
          `<style>.a { ${property}: ${value} }</style>` +
            `<rect class="a" width="9" height="9" style="${property}: ${value}" ${property}="${value}"/>` +
            `<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml" class="a" style="${property}: ${value}">x</div></foreignObject>`,
        ),
      );
      expect(markupOf(fragment)).not.toMatch(/url\(/i);
      expect(styleTexts(fragment)).toEqual([
        `.a { ${property}: ${value.replace('url(#a)', 'none')} }`,
      ]);
      expect(named(fragment, 'rect')[0]?.getAttribute('style')).toBe(
        `${property}: ${value.replace('url(#a)', 'none')}`,
      );
      expect(problems(fragment)).toEqual([]);
    },
  );

  it.each(REFERENCE_PROPERTIES)(
    'keeps url(#a) in %s, in a <style> rule, a style attribute and an attribute',
    (property) => {
      const fragment = sanitizeSvg(
        svg(
          `<style>.a { ${property}: url(#a) }</style>` +
            `<path class="a" d="M0 0L9 9" style="${property}: url(#a)" ${property}="url(#a)"/>`,
        ),
      );
      expect(styleTexts(fragment)).toEqual([`.a { ${property}: url(#a) }`]);
      const [path] = named(fragment, 'path');
      expect(path?.getAttribute('style')).toBe(`${property}: url(#a)`);
      // DOMPurify keeps only the presentation attributes it knows.
      if (path?.hasAttribute(property)) expect(path.getAttribute(property)).toBe('url(#a)');
      expect(problems(fragment)).toEqual([]);
    },
  );

  it.each([
    'fill',
    'stroke',
    'marker-start',
    'marker-mid',
    'marker-end',
    'clip-path',
    'mask',
    'filter',
  ])('keeps url(#a) in a %s attribute', (attribute) => {
    const fragment = sanitizeSvg(svg(`<path d="M0 0L9 9" ${attribute}="url(#a)"/>`));
    expect(named(fragment, 'path')[0]?.getAttribute(attribute)).toBe('url(#a)');
  });

  it.each([
    ['an image href', svg(`<image href="#a" width="10" height="10"/>`)],
    ['an image xlink:href', svg(`<image xlink:href="#a" width="10" height="10"/>`)],
    ['an img src in a label', label(`<img src="#a">`)],
    ['an img src with spaces before it, in a label', label(`<img src="  #a">`)],
    ['a span href in a label', label(`<span href="#a">x</span>`)],
    [
      'a linearGradient href inside a label, parsed as HTML',
      label(`<lineargradient href="#a"></lineargradient>`),
    ],
  ])('removes the # address of %s', (_name, input) => {
    const fragment = sanitizeSvg(input);
    expect(markupOf(fragment)).not.toMatch(/#a/);
    expect(problems(fragment)).toEqual([]);
  });

  it.each([
    ['linearGradient', 'href', '<linearGradient id="t" href="#a"/>'],
    ['radialGradient', 'xlink:href', '<radialGradient id="t" xlink:href="#a"/>'],
    ['pattern', 'href', '<pattern id="t" href="#a"/>'],
    ['filter', 'xlink:href', '<filter id="t" xlink:href="#a"/>'],
    ['feImage', 'href', '<filter id="f"><feImage href="#a"/></filter>'],
    ['textPath', 'href', '<text><textPath href="#a">t</textPath></text>'],
    [
      'mpath',
      'href',
      '<path id="a" d="M0 0L9 9"/><circle r="1"><animateMotion dur="1s"><mpath href="#a"/></animateMotion></circle>',
    ],
  ])('keeps the # address of a %s %s', (tag, attribute, body) => {
    const fragment = sanitizeSvg(svg(`<defs><rect id="a" width="1" height="1"/></defs>${body}`));
    const [element] = named(fragment, tag);
    expect(element?.getAttribute(attribute)).toBe('#a');
    expect(problems(fragment)).toEqual([]);
  });
});

describe('cleanCss', () => {
  it.each([
    'fill: url(#arrow)',
    "fill: url('#arrow')",
    'fill: url( "#arrow" )',
    '.a{fill:#333;stroke-width:2px}',
  ])('keeps %j', (css) => {
    expect(cleanCss(css)).toBe(css);
  });

  it.each([
    `background: image-set("#a" 1x, "${EVIL}/x.png" 2x)`,
    `background: -webkit-image-set("#a" 1x, "${EVIL}/x.png" 2x)`,
    `background: image-set(url(#a) 1x, url(${EVIL}/x.png) 2x)`,
    `background: cross-fade(url(#a), url(${EVIL}/x.png))`,
    'background: image("#a")',
    `background: url("#a" "${EVIL}/x.png")`,
    `background: URL(${EVIL}/x.png)`,
    `background: url(${EVIL}/x.png`,
    `background: src("${EVIL}/x.png")`,
    `background: -moz-image-rect("${EVIL}/x.png", 0, 10, 10, 0)`,
    `background: -MOZ-Image-Rect(url(${EVIL}/x.png), 0, 10, 10, 0)`,
  ])('turns %j into background: none', (css) => {
    expect(cleanCss(css)).toBe('background: none');
  });

  it.each([
    'FILL: url(#a)',
    'marker-end :url(#a)',
    '.a{stroke:url(#a) none}',
    '.a{fill:var(--x, url(#a))}',
    '@media print{.a{filter:url(#a)}}',
    '.a{b{clip-path:url(#a)}}',
  ])('keeps the # reference in %j', (css) => {
    expect(cleanCss(css)).toBe(css);
  });

  it.each([
    ['a second declaration', '.a{fill:red;background-image:url(#a)}'],
    ['one beside a kept reference', '.a{fill:url(#b);background-image:url(#a)}'],
    ['a property in capitals', '.a{BACKGROUND-IMAGE:url(#a)}'],
    ['a custom property', '.a{--fill:url(#a)}'],
    ['a comment holding a semicolon', '.a{background-image:/*;fill:*/url(#a)}'],
    ['a string holding a semicolon', '.a{background-image:"x;fill:" url(#a)}'],
    ['a rule nested in a rule', '.a{fill:hover{background-image:url(#a)}}'],
    ['a block in a value', '.a{fill:{background-image:url(#a)}}'],
    ['a style attribute', 'fill: red; background-image: url(#a)'],
    ['a function whose name ends in url', '.a{fill:xurl(#a)}'],
    ['a hash token that ends in url', '.a{fill:#url(#a)}'],
    // A bracket that closes nothing may be read by the browser in another way: no reference after
    // it is kept, even in a property that takes one.
    ['after a bracket that closes nothing', '.a{fill:x);fill:url(#a)}'],
    // A semicolon inside a bracket does not end the declaration, so `fill:` here is not a name.
    ['after a semicolon inside a bracket', '.a{background-image:var(--x,;fill:url(#a))}'],
  ])('removes the # reference from %s', (_name, css) => {
    expect(cleanCss(css)).toBe(css.replace('url(#a)', 'none'));
  });

  it('reads an attribute as the value of the property it names', () => {
    expect(cleanCss('url(#a)', 'marker-end')).toBe('url(#a)');
    expect(cleanCss('url(#a), auto', 'cursor')).toBe('none, auto');
    expect(cleanCss('url(#a)', 'class')).toBe('none');
  });

  it('reads 400,000 characters of # references in under 200 ms', () => {
    // A declaration's name is read once, however many calls it holds and however far it starts.
    const spaced = `${' '.repeat(200_000)}fill:${' url(#a)'.repeat(200_000 / 8)}`;
    const declarations = 'fill:url(#a);'.repeat(400_000 / 13);
    // Processor time, the fastest of three runs, as in scan.test.ts: reading the name again for
    // every call uses it on every run, while a busy machine only makes the work wait. The limit
    // stays where it is; do not raise it.
    const cleaned: string[] = [];
    const ms = fastestCpuMs(() => {
      cleaned[0] = cleanCss(spaced);
      cleaned[1] = cleanCss(declarations);
    });
    expect(cleaned).toEqual([spaced, declarations]);
    expect(ms).toBeLessThan(200);
  });

  it('keeps a # reference and removes a call whose quoted argument holds a parenthesis', () => {
    expect(cleanCss('.a{fill:url(#m)} .b{background:url("a)b") red}')).toBe(
      '.a{fill:url(#m)} .b{background:none red}',
    );
  });

  it('removes @import and escapes', () => {
    // A space stands where the rule was.
    expect(cleanCss(`@import url(${EVIL}/a.css); .a{fill:red}`)).toBe('  .a{fill:red}');
    expect(cleanCss(`.a{background:u\\72l(${EVIL}/x.png)}`)).not.toMatch(/url\(|\\/);
    expect(cleanCss(`.a{background:-moz-image-r\\65 ct("${EVIL}/x.png", 0, 1, 1, 0)}`)).not.toMatch(
      /image-rect\(|\\/i,
    );
  });

  it('leaves no @import where a removed rule stood between its halves', () => {
    expect(cleanCss(`@imp:host{a:b}ort "${EVIL}/a.css"; .a{fill:red}`)).not.toMatch(/@import/i);
    expect(cleanCss(`.a{fill:u:host{a:b}rl(${EVIL}/x.png)}`)).not.toMatch(/url\(/i);
  });

  it('leaves no @import where one was written around another', () => {
    // Removing the inner rule must not join `@imp` and `ort` into a rule of their own.
    const css = cleanCss(`@imp@import x;ort "${EVIL}/a.css"; .a{fill:red}`);
    expect(css).not.toMatch(/@import/i);
    expect(css).toContain('.a{fill:red}');
    expect(cleanCss(`@imp@imp@import x;ort y;ort "${EVIL}/a.css";`)).not.toMatch(/@import/i);
  });
});

/**
 * Every name of a selector that reaches out of the shadow root, in CSS text read as characters:
 * the name straight after a colon, or after anything from a `/*` to a later `*\/`, which is wider
 * than the browser's reading on purpose. The span is one optional group, not a repeated one: a
 * repeated `(?:\/\*[\s\S]*?\*\/)*` matches the same text, but can split it in many ways and takes
 * exponential time on text that does not match.
 */
const SHADOW = /:(?:\/\*[\s\S]*?\*\/)?(?:host|slotted|part)/i;

describe('cleanCss, for the shadow root the drawing is written into', () => {
  it.each([
    [':host', ':host { position: fixed; inset: 0 }'],
    [':host()', ':host(.a) { display: none }'],
    [':host-context()', ':host-context(body) svg { opacity: 0 }'],
    ['::slotted()', '::slotted(*) { color: red }'],
    ['::part()', 'svg::part(label) { color: red }'],
    ['an upper-case :HOST', ':HOST { position: fixed }'],
    ['a comment between the colon and the name', ':/* x */host { position: fixed }'],
    ['a selector list naming :host', 'svg, :host { position: fixed }'],
    [':host inside :is()', ':is(:host) { position: fixed }'],
    ['a forgiving :is() holding a brace', ':host:is(}, *) { position: fixed }'],
    ['an attribute selector holding a brace', ':host[title="}"] { position: fixed }'],
    ['a rule nested in a rule', 'svg { fill: red; :host & { position: fixed } }'],
    ['a rule inside @media', '@media screen { :host { position: fixed } }'],
    ['@scope rooted at :host', '@scope (:host) { :scope { position: fixed } }'],
    ['a rule whose block holds braces in a string', ':host { content: "}" ; position: fixed }'],
  ])('removes a rule with %s, and keeps the rule after it', (_name, rule) => {
    const css = cleanCss(`${rule} .kept { fill: #333 }`);
    expect(css).not.toMatch(SHADOW);
    expect(css).not.toContain('position');
    expect(css).toContain('.kept { fill: #333 }');
  });

  it('keeps the rules around a removed one, and every rule of ordinary Mermaid CSS', () => {
    const mermaidCss =
      '#ship-mermaid-1{font-family:Inter;fill:#333;}#ship-mermaid-1 .node rect{fill:#fff;stroke:#d6d6d0;}' +
      '#ship-mermaid-1 .edgeLabel p{background-color:#fff;}@keyframes dash{to{stroke-dashoffset:0;}}' +
      '#ship-mermaid-1 .label foreignObject{overflow:visible;}#ship-mermaid-1 :root{--mermaid-font-family:Inter;}';
    expect(cleanCss(mermaidCss)).toBe(mermaidCss);
    // A space stands where the rule was.
    expect(cleanCss(`.a{fill:red} :host{position:fixed} .b{fill:blue}`)).toBe(
      '.a{fill:red}  .b{fill:blue}',
    );
  });

  it('keeps a rule that only looks like one, such as a class named host', () => {
    const css = '.host:hover { fill: red } .participant { fill: blue }';
    expect(cleanCss(css)).toBe(css);
  });

  it('removes all of the text when a rule cannot be told apart from what surrounds it', () => {
    // An unquoted `url(#…)` may hold a brace, which the browser reads as part of the address:
    // the reading by rules cannot follow it, so nothing is kept rather than a `:host` rule.
    const css = '.a{fill:url(#x{)} :host{position:fixed}';
    expect(cleanCss(css)).toBe('');
    // A `:host` in a value or a comment is not a rule, and costs the text all the same.
    expect(cleanCss('.a { fill: red /* :host */ }')).toBe('');
  });

  it('removes a :host rule from a <style> in the SVG, and keeps the others', () => {
    const fragment = sanitizeSvg(
      svg(
        `<style>:host { position: fixed; inset: 0 } .node { fill: red } :host-context(body) svg { opacity: 0 }</style><g class="node"><rect/></g>`,
      ),
    );
    const [css = ''] = styleTexts(fragment);
    expect(css).not.toMatch(SHADOW);
    expect(css).toContain('.node { fill: red }');
  });

  it('reads 400,000 characters of comments after colons in under 200 ms', () => {
    // Every colon is followed by a comment: read again from each colon, these take minutes.
    const open = `${':/*'.repeat(400_000 / 3)}host{a:b}`;
    const chained = `${'/*:/**/'.repeat(400_000 / 7)}host{a:b}`;
    const cleaned: string[] = [];
    const ms = fastestCpuMs(() => {
      cleaned[0] = cleanCss(open);
      cleaned[1] = cleanCss(chained);
    });
    // The first comment is never closed, so the browser reads no rule at all.
    expect(cleaned[0]).toBe(open);
    expect(cleaned[1]).not.toMatch(SHADOW);
    expect(ms).toBeLessThan(200);
  });
});

/** An at-rule other than the two Mermaid writes, in CSS text read as characters. */
const OTHER_AT_RULE = /@(?!(?:media|keyframes)(?![-\w]))/i;

describe('cleanCss, for at-rules', () => {
  it.each([
    ['@property', '@property --dropped { syntax: "<color>"; inherits: true; initial-value: red }'],
    [
      '@font-face, whose local() loads nothing',
      '@font-face { font-family: dropped; src: local(Arial) }',
    ],
    ['@layer with a block', '@layer dropped { .a { fill: red } }'],
    ['@layer as a statement', '@layer dropped;'],
    ['@container', '@container dropped (min-width: 1px) { .a { fill: red } }'],
    ['@scope', '@scope (.dropped) { :scope { fill: red } }'],
    ['@namespace', '@namespace dropped "http://www.w3.org/2000/svg";'],
    ['@page', '@page dropped { margin: 0 }'],
    ['@counter-style', '@counter-style dropped { system: cyclic; symbols: a }'],
    ['@font-feature-values', '@font-feature-values dropped { @styleset { nice: 1 } }'],
    ['@font-palette-values', '@font-palette-values --dropped { font-family: Inter }'],
    [
      '@supports, which Mermaid does not write',
      '@supports (display: grid) { .dropped { fill: red } }',
    ],
    ['@starting-style', '@starting-style { .dropped { opacity: 0 } }'],
    ['@position-try', '@position-try --dropped { top: 0 }'],
    ['@view-transition', '@view-transition { navigation: dropped }'],
    ['@charset', '@charset "dropped";'],
    ['a prefixed @-webkit-keyframes', '@-webkit-keyframes dropped { to { opacity: 0 } }'],
    ['an at-rule no browser knows yet', '@dropped { .a { fill: red } }'],
    ['an upper-case name', '@FONT-FACE { font-family: dropped }'],
    ['a comment before the rule', '/* x */ @font-face { font-family: dropped }'],
    [
      'the marks of an HTML comment around the rule',
      '<!-- @font-face { font-family: dropped } -->',
    ],
    ['one nested in a rule', '.a { fill: red; @font-face { font-family: dropped } }'],
    ['one nested in @media', '@media screen { @font-face { font-family: dropped } }'],
    [
      'one nested in @keyframes',
      '@keyframes k { @font-face { font-family: dropped } to { opacity: 1 } }',
    ],
    ['a statement ended by the end of its block', '@media screen { @layer dropped }'],
  ])('removes %s, and keeps the rule after it', (_name, rule) => {
    const css = cleanCss(`${rule} .kept { fill: #333 }`);
    expect(css).not.toContain('dropped');
    expect(css).not.toMatch(OTHER_AT_RULE);
    expect(css).toContain('.kept { fill: #333 }');
  });

  it('removes a statement ended by the end of the text', () => {
    expect(cleanCss('.kept { fill: #333 } @layer dropped')).toBe('.kept { fill: #333 } ');
  });

  it('keeps @media and @keyframes, and cleans what @media holds as it cleans the rest', () => {
    const css = cleanCss(
      '@media (prefers-reduced-motion: reduce) { #d .edge-step-dot { display: none; } ' +
        `:host { position: fixed } .x { background: url(${EVIL}/x.png) } @font-face { font-family: dropped } } ` +
        '@keyframes dash { to { stroke-dashoffset: 0; } } @MEDIA print { .y { fill: red } }',
    );
    expect(css).toBe(
      '@media (prefers-reduced-motion: reduce) { #d .edge-step-dot { display: none; }  .x { background: none }  } ' +
        '@keyframes dash { to { stroke-dashoffset: 0; } } @MEDIA print { .y { fill: red } }',
    );
  });

  it('removes all of the text when an at-rule cannot be told apart from what surrounds it', () => {
    // As for `:host`: an unquoted `url(#…)` may hold a brace the reading by rules cannot follow.
    expect(cleanCss('.a{fill:url(#x{)} @font-face{font-family:dropped}')).toBe('');
    expect(cleanCss('.a { fill: red /* @font-face */ }')).toBe('');
  });

  it('reads 400,000 characters of at-rules in under 200 ms', () => {
    const statements = '@a;'.repeat(400_000 / 3);
    const nested = '@media x{'.repeat(400_000 / 9);
    const spaced = `${' '.repeat(400_000)}@a`;
    const cleaned: string[] = [];
    const ms = fastestCpuMs(() => {
      cleaned[0] = cleanCss(statements);
      cleaned[1] = cleanCss(nested);
      cleaned[2] = cleanCss(spaced);
    });
    expect(cleaned[0]?.trim()).toBe('');
    expect(cleaned[1]).toBe(nested);
    expect(cleaned[2]).toBe(' ');
    expect(ms).toBeLessThan(200);
  });
});

/** Every element of the SVG Mermaid returns measures 40 by 16: jsdom lays nothing out. */
const MEASURED = {
  getBBox: () => ({ x: 0, y: 0, width: 40, height: 16 }),
  getComputedTextLength: () => 40,
};

describe("cleanCss, on the CSS of the installed Mermaid's drawings", () => {
  beforeAll(() => {
    for (const [name, value] of Object.entries(MEASURED)) {
      Object.defineProperty(SVGElement.prototype, name, { value, configurable: true });
    }
    mermaid.initialize(
      buildConfig(
        { colors: FALLBACK, fontFamily: 'sans-serif' },
        'dagre',
        mermaid.mermaidAPI.defaultConfig,
      ),
    );
  });

  afterAll(() => {
    for (const name of Object.keys(MEASURED)) {
      Reflect.deleteProperty(SVGElement.prototype, name);
    }
  });

  let count = 0;

  /** The SVG Mermaid draws for `chart`. */
  async function drawing(chart: string): Promise<string> {
    return (await mermaid.render(`ship-mermaid-css-${++count}`, chart)).svg;
  }

  /** The text of every `<style>` in an SVG, as the browser reads it. */
  function cssOf(markup: string): string[] {
    const template = document.createElement('template');
    template.innerHTML = markup;
    return styleTexts(template.content);
  }

  it.each([
    [
      'a flowchart with an animated edge and steps',
      'flowchart LR\n  A e1@--> B\n  B e2@--> C\n  e1@{ animate: true }\n  e1@{ step: 1 }\n  e2@{ step: 2 }',
    ],
    ['a sequence diagram', 'sequenceDiagram\n  Alice->>Bob: Hi\n  Bob-->>Alice: Hello'],
    ['a class diagram', 'classDiagram\n  class A\n  A <|-- B'],
    ['a state diagram', 'stateDiagram-v2\n  [*] --> S1\n  S1 --> [*]'],
    ['a gantt chart', 'gantt\n  dateFormat YYYY-MM-DD\n  section S\n  Task :a1, 2024-01-01, 1d'],
    ['a pie chart', 'pie title P\n  "A" : 40\n  "B" : 60'],
    ['an entity relationship diagram', 'erDiagram\n  A ||--o{ B : has'],
    ['a user journey', 'journey\n  title J\n  section S\n  Step: 5: Me'],
    ['a timeline', 'timeline\n  title T\n  2020 : A\n  2021 : B'],
  ])('leaves the CSS of %s as it is', async (_name, chart) => {
    const markup = await drawing(chart);
    const css = cssOf(markup);
    expect(css.length).toBeGreaterThan(0);
    for (const text of css) expect(cleanCss(text)).toBe(text);
    expect(styleTexts(sanitizeSvg(markup))).toEqual(css);
  });

  /**
   * Every attribute that holds a `url(` or a `#` address, and every declaration of a `<style>` that
   * holds a `url(`: the references to its own elements a drawing needs.
   */
  function references(fragment: DocumentFragment): string[] {
    const inAttributes = attributes(fragment)
      .filter(
        ({ name, value }) => /url\(/i.test(value) || (/href$/.test(name) && /^\s*#/.test(value)),
      )
      .map(({ tag, name, value }) => `${tag} ${name}=${value}`);
    const inStyles = styleTexts(fragment).flatMap(
      (css) => css.match(/[^;{}]*url\([^)]*\)/gi) ?? [],
    );
    return [...inAttributes, ...inStyles];
  }

  it.each([
    ['a flowchart', 'flowchart LR\n  A --> B\n  B --o C\n  C --x D'],
    [
      'a sequence diagram',
      'sequenceDiagram\n  autonumber\n  Alice->>Bob: Hi\n  Bob--)Alice: Hello\n  Alice-xBob: Bye',
    ],
    ['a class diagram', 'classDiagram\n  A <|-- B\n  C *-- D\n  E o-- F'],
    ['a state diagram', 'stateDiagram-v2\n  [*] --> S1\n  S1 --> [*]'],
    ['an entity relationship diagram', 'erDiagram\n  A ||--o{ B : has'],
    ['a user journey', 'journey\n  title J\n  section S\n  Step: 5: Me'],
    ['a timeline', 'timeline\n  title T\n  2020 : A\n  2021 : B'],
    ['a sankey diagram', 'sankey\n  A,B,10\n  B,C,5'],
  ])(
    'keeps every reference to its own elements that Mermaid writes in %s',
    async (_name, chart) => {
      const markup = await drawing(chart);
      const template = document.createElement('template');
      template.innerHTML = markup;
      const written = references(template.content);
      expect(written.length).toBeGreaterThan(0);
      expect(references(sanitizeSvg(markup))).toEqual(written);
    },
  );

  it('holds the two at-rules Mermaid writes, and keeps both', async () => {
    const css = cssOf(await drawing('flowchart LR\n  A e1@--> B\n  e1@{ step: 1 }')).join('\n');
    expect(css).toMatch(/@keyframes edge-animation-frame\s*\{/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{/);
    expect(css).not.toMatch(OTHER_AT_RULE);
  });
});
