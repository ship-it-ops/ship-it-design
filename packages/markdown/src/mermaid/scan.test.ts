import { describe, expect, it } from 'vitest';

import { asksForImage, decodeCssEscapes, isTooLong, MAX_TEXT_SIZE } from './scan';

describe('asksForImage, for an image shape', () => {
  it.each([
    ['the key', 'flowchart TD\n  A@{ img: "https://x" }'],
    ['the key in capitals, spaced from its colon', 'flowchart TD\n  A@{ IMG : "x" }'],
    ['the key in single quotes', `flowchart TD\n  A@{ 'img': "x" }`],
    ['the key in double quotes', 'flowchart TD\n  A@{ "img":"x" }'],
    // `\\x69` in this source is `\x69` in the text: YAML reads it as the letter `i`.
    ['the key spelled with an escape', 'flowchart TD\n  A@{ "\\x69mg": "https://x" }'],
    ['the key spelled with an alias', 'flowchart TD\n  A@{ a: &k img, *k : "https://x" }'],
    ['a label that says "img:" (accepted false positive)', 'flowchart TD\n  A["see img: here"]'],
    [
      'shape data whose label holds the word img',
      'flowchart TD\n  A@{ shape: rect, label: "img folder" }',
    ],
  ])('refuses %s', (_name, text) => {
    expect(asksForImage(text)).toBe(true);
  });

  it.each([
    ['a plain flowchart', 'flowchart TD; A-->B'],
    ['a label that says image', 'flowchart TD\n  A["image"]'],
    ['a label with a word that starts with img', 'flowchart TD\n  A["an imgur link"]'],
    ['shape data without the word img', 'flowchart TD\n  A@{ shape: rect, label: "Start" }'],
    [
      'a sequence diagram with a backslash and no shape data',
      'sequenceDiagram\n  Alice->>Bob: copy C:\\temp\\notes.txt',
    ],
  ])('lets through %s', (_name, text) => {
    expect(asksForImage(text)).toBe(false);
  });
});

describe('asksForImage, for CSS that could load from another host', () => {
  const STATE = 'stateDiagram-v2\n  [*] --> Still';
  const ADDRESS = 'https://example.invalid/a.png';
  const C4 = 'C4Context\n  Person(a, "Alice")\n  System(b, "Sys")\n  Rel(a, b, "uses")';

  // In these sources `\\` is one backslash in the text: `\\75rl(` is `\75rl(`, which CSS reads as
  // `url(`.
  it.each([
    // Already refused by the earlier check.
    [
      'a state classDef with url(), applied with class',
      `${STATE}\n  classDef evil background-image:url(${ADDRESS})\n  class Still evil`,
    ],
    [
      'a state classDef with url(), applied with :::',
      `stateDiagram-v2\n  [*] --> Still:::evil\n  classDef evil background-image:url(${ADDRESS})`,
    ],
    [
      'a classDef whose url is spelled with an escape',
      `${STATE}\n  classDef evil background-image:\\75rl(${ADDRESS})\n  class Still evil`,
    ],
    [
      'a classDef with image-set()',
      `${STATE}\n  classDef evil background-image:image-set("${ADDRESS}" 1x)\n  class Still evil`,
    ],
    [
      'a classDef with -webkit-image-set()',
      `${STATE}\n  classDef evil background-image:-webkit-image-set("${ADDRESS}" 1x)\n  class Still evil`,
    ],
    [
      'a classDef with fill:url()',
      `${STATE}\n  classDef evil fill:url(${ADDRESS})\n  class Still evil`,
    ],
    [
      'a classDef with mask-image:url()',
      `${STATE}\n  classDef evil mask-image:url(${ADDRESS})\n  class Still evil`,
    ],
    [
      'a block diagram classDef with url()',
      `block-beta\n  columns 1\n  A\n  classDef evil background-image:url(${ADDRESS})\n  class A evil`,
    ],
    [
      'CLASSDEF in capitals, with an escape',
      `${STATE}\n  CLASSDEF evil background-image:\\75rl(${ADDRESS})`,
    ],
    [
      'URL ( in capitals, spaced from its parenthesis',
      `flowchart TD\n  A\n  style A fill:URL (${ADDRESS})`,
    ],
    ['@IMPORT in capitals', 'flowchart TD\n  A\n  classDef evil @IMPORT "x"'],
    ['src() with a quoted argument', 'flowchart TD\n  A\n  classDef evil fill:src("x")'],
    ['image() with a quoted argument', 'flowchart TD\n  A\n  classDef evil background:image("x")'],
    // The earlier check refused these with a relative address (see "draws" below); here the
    // address names another host.
    [
      'a style line with an escaped url to another host',
      'flowchart TD\n  A\n  style A fill:\\75rl(//example.invalid/x)',
    ],
    [
      'a linkStyle line with an escaped url to another host',
      'flowchart TD\n  A-->B\n  linkStyle 0 stroke:\\75rl(//example.invalid/x)',
    ],
    [
      'cross-fade() with an address on another host',
      'flowchart TD\n  A\n  classDef evil background:cross-fade(url(a), url(//example.invalid/b))',
    ],
    // The routes the second review found: style statements the earlier check did not know.
    [
      'a C4 UpdateElementStyle whose $bgColor is an escaped url',
      `${C4}\n  UpdateElementStyle(a, $bgColor="\\75rl(//example.invalid/c-bg.svg#a)")`,
    ],
    [
      'a C4 UpdateRelStyle whose $lineColor is an escaped url',
      `${C4}\n  UpdateRelStyle(a, b, $lineColor="\\75rl(//example.invalid/c-line.svg#a)")`,
    ],
    [
      'a gantt todayMarker with an escaped url',
      'gantt\n  dateFormat YYYY-MM-DD\n  todayMarker stroke:\\75rl(https://example.invalid/today.svg#a)\n  section Build\n  Design :a1, 2026-01-01, 3d',
    ],
    [
      'a sequence rect with an escaped url',
      'sequenceDiagram\n  rect \\75rl(https://example.invalid/rect.svg#a)\n    Alice->>Bob: Hi\n  end',
    ],
    // Edge cases.
    ['url() with a host and no scheme', 'flowchart TD\n  A\n  style A fill:url(//host/x)'],
    ['url() with a scheme', 'flowchart TD\n  A\n  style A fill:url(https://host/x)'],
    [
      'image-set() with a quoted address',
      'flowchart TD\n  A\n  style A fill:image-set("https://host/x" 1x)',
    ],
    ['url() with a backslash for a slash', 'flowchart TD\n  A\n  style A fill:url(/\\host/x)'],
    [
      'the call split from its address by spaces and tabs',
      'flowchart TD\n  A\n  style A fill:url( \t  \t//host/x)',
    ],
    ['an address in capitals', 'flowchart TD\n  A\n  style A fill:URL(HTTPS://HOST/X)'],
    ['a quoted address after spaces', 'flowchart TD\n  A\n  style A fill:url(  "//host/x")'],
    ['a data: address', 'flowchart TD\n  A\n  style A fill:url(data:image/png;base64,AAAA)'],
    ['u\\72l(', 'flowchart TD\n  A\n  style A fill:u\\72l(//host/x)'],
    ['\\75\\72\\6c(', 'flowchart TD\n  A\n  style A fill:\\75\\72\\6c(//host/x)'],
    ['\\u\\r\\l(', 'flowchart TD\n  A\n  style A fill:\\u\\r\\l(//host/x)'],
    ['an escape that ends with a space', 'flowchart TD\n  A\n  style A fill:\\75 rl(//host/x)'],
    ['an @import with a quote', 'flowchart TD\n  A\n  classDef evil @import "//host/x.css"'],
    ['an @import with url()', 'flowchart TD\n  A\n  classDef evil @import url(//host/x.css)'],
    ['an @import with a relative url()', 'flowchart TD\n  A\n  classDef evil @import url(x.css)'],
    ['an @import with a comment', 'flowchart TD\n  A\n  classDef evil @import/**/"x.css"'],
    ['an @import that ends its line', 'flowchart TD\n  A\n  classDef evil @import\n"x.css"'],
    ['an escaped @import', 'flowchart TD\n  A\n  classDef evil @\\69mport "x.css"'],
    // A C4 style value may run over several lines, so a call can be left open at the end of
    // its line with its address on the next.
    [
      'a call left open at the end of its line',
      `${C4}\n  UpdateElementStyle(a, $bgColor="url(\n//example.invalid/open.svg#a)")`,
    ],
    [
      'a call closed on its line only by a parenthesis inside quotes',
      `${C4}\n  UpdateElementStyle(a, $bgColor="red; cursor:image-set(')' 1x,\n'//example.invalid/q.png' 2x)")`,
    ],
    [
      'a call closed on its line only by a parenthesis inside a comment',
      `${C4}\n  UpdateElementStyle(a, $bgColor="red; cursor:image-set(/* ) */\n'//example.invalid/c.png' 1x)")`,
    ],
  ])('refuses %s', (_name, text) => {
    expect(asksForImage(text)).toBe(true);
  });

  it.each([
    [
      'a flowchart with a plain classDef',
      'flowchart TD\n  A\n  classDef ok fill:#f00,stroke:#333\n  class A ok',
    ],
    [
      'a state diagram with a plain classDef',
      `${STATE}\n  classDef ok fill:#eee\n  class Still ok`,
    ],
    ['a sequence diagram', 'sequenceDiagram\n  Alice->>Bob: Hello\n  Bob-->>Alice: Hi'],
    ['a label that says "see the image below"', 'flowchart TD\n  A["see the image below"]'],
    [
      'a gantt chart',
      'gantt\n  title A plan\n  dateFormat YYYY-MM-DD\n  section Build\n  Design :a1, 2026-01-01, 3d\n  Ship :after a1, 2d',
    ],
    // Ordinary diagrams the earlier check refused.
    ['nodes named image and url', 'flowchart TD\n  image(Logo) --> url(Home)'],
    ['nodes named src and dst', 'flowchart TD\n  src(Source) --> dst(Dest)'],
    [
      'class methods named url and src',
      'classDiagram\n  class Link {\n    +url(String) String\n    +src() String\n  }',
    ],
    ['a label that says "url (full)"', 'flowchart TD\n  A["Paste the url (full)"]'],
    ['a message with src(1) in a path', 'sequenceDiagram\n  Alice->>Bob: GET /img/src(1)'],
    ['a label that mentions @import', 'flowchart TD\n  A["Uses @import in the build"]'],
    // The earlier check refused these too. Nothing in them can name another host: a relative
    // address is requested from the page's own host (or its `<base>` address), which this check
    // does not try to stop.
    ['a label that holds url(x)', 'flowchart TD\n  A["url(x)"]'],
    ['a style line with an escaped, relative url', 'flowchart TD\n  A\n  style A fill:\\75rl(x)'],
    [
      'a linkStyle line with an escaped, relative url',
      'flowchart TD\n  A-->B\n  linkStyle 0 stroke:\\75rl(x)',
    ],
    ['a cssClass line with an escape', 'classDiagram\n  class A\n  cssClass "A" a\\62 c'],
    [
      'cross-fade() of two relative addresses',
      'flowchart TD\n  A\n  classDef evil background:cross-fade(url(a), url(b))',
    ],
  ])('draws %s', (_name, text) => {
    expect(asksForImage(text)).toBe(false);
  });

  // Harmless text the rules refuse all the same: the docs list these, and tell the reader to
  // reword the text or pass `allowImages` for text they wrote themselves.
  it.each([
    [
      'a gantt task with image( before its colon',
      'gantt\n  dateFormat YYYY-MM-DD\n  section Build\n  Optimise image(s) :a1, 2026-01-01, 3d',
    ],
    [
      'a journey task with image ( before its colon',
      'journey\n  title Upload\n  section Pick\n    Choose image (PNG): 3: User',
    ],
    [
      'a method with typed parameters',
      'classDiagram\n  class Link {\n    +url(base: string): string\n  }',
    ],
    ['an edge label with a colon after image (', 'flowchart TD\n  A -->|image (PNG): resized| B'],
    ['a label that quotes an import rule', `flowchart TD\n  A["Avoid @import 'theme.css'"]`],
    ['a label with a word that starts with @import', 'flowchart TD\n  A["Mark it @important"]'],
    ['an apostrophe between the parentheses', `flowchart TD\n  A["image (Bob's)"]`],
  ])('refuses %s (accepted false positive)', (_name, text) => {
    expect(asksForImage(text)).toBe(true);
  });
});

describe('decodeCssEscapes', () => {
  it.each([
    ['a hex escape', '\\75rl(', 'url('],
    ['a hex escape that ends with a space', '\\75 rl(', 'url('],
    ['a hex escape that ends with a tab', '\\75\trl(', 'url('],
    ['a hex escape that ends with CR LF', '\\75\r\nrl(', 'url('],
    ['a six-digit hex escape', '\\000075rl(', 'url('],
    ['hex escapes one after another', '\\75\\72\\6c(', 'url('],
    ['escapes of letters that are not hex', '\\u\\r\\l(', 'url('],
    ['an escaped backslash', 'a\\\\b', 'a\\b'],
    ['the null character', '\\0', '\uFFFD'],
    ['a surrogate', '\\d800', '\uFFFD'],
    ['a code point past the last', '\\110000', '\uFFFD'],
    ['text without escapes', 'flowchart TD; A-->B', 'flowchart TD; A-->B'],
  ])('decodes %s', (_name, text, decoded) => {
    expect(decodeCssEscapes(text)).toBe(decoded);
  });
});

describe('isTooLong', () => {
  it('is 50,000 characters of the whole text, the same number as Mermaid’s default maxTextSize', () => {
    expect(MAX_TEXT_SIZE).toBe(50_000);
    expect(isTooLong('a'.repeat(50_000))).toBe(false);
    expect(isTooLong('a'.repeat(50_001))).toBe(true);
  });
});

describe('asksForImage, on long hostile text', () => {
  const SIZE = 400_000;
  /** `unit` repeated to exactly SIZE characters. */
  const fill = (unit: string) => unit.repeat(Math.ceil(SIZE / unit.length)).slice(0, SIZE);
  /** `head`, then `unit` repeated to exactly SIZE characters. */
  const after = (head: string, unit: string) => head + fill(unit).slice(head.length);

  it.each([
    ['the earlier style-and-backslash pattern', fill('style ')],
    ['the image key: img and a long run of spaces', after('img', ' ')],
    ['shape data: @ and a long run of spaces', after('@', ' ')],
    ['shape data, then words that are almost img', after('@{', 'im ')],
    ['a call name and a long run of spaces', after('url', ' ')],
    ['call names with no parenthesis', fill('url ')],
    ['calls left open', fill('url(')],
    ['closed calls', fill('url(a)')],
    ['nested calls', 'url('.repeat(SIZE / 8) + ')'.repeat(SIZE / 2)],
    ['calls with quotes', fill('url("a")')],
    ['an import rule and a long run of spaces', after('@import', ' ')],
    ['an import rule as a word, over and over', fill('@import in ')],
    ['unclosed comments after import rules', fill('@import/*')],
    ['backslashes', fill('\\')],
    ['hex escapes', fill('\\75')],
    ['escaped call names', fill('\\75rl(a)')],
  ])('answers for %s in under 200 ms', (_name, text) => {
    expect(text.length).toBeGreaterThanOrEqual(SIZE);
    // The fastest of three runs: a pattern that backtracks is slow on every run (the one this
    // guards against took 8.8 seconds), while a busy machine, such as every package's tests
    // running at once, slows only some. The limit stays where it is; do not raise it.
    const times = [0, 1, 2].map(() => {
      const start = performance.now();
      asksForImage(text);
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(200);
  });
});
