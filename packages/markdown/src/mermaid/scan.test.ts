import { describe, expect, it } from 'vitest';

import { asksForImage } from './scan';

describe('asksForImage', () => {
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

describe('asksForImage, for CSS that loads from an address', () => {
  const STATE = 'stateDiagram-v2\n  [*] --> Still';
  const ADDRESS = 'https://example.invalid/a.png';

  it.each([
    [
      'a state classDef with url(), applied with class',
      `${STATE}\n  classDef evil background-image:url(${ADDRESS})\n  class Still evil`,
    ],
    [
      'a state classDef with url(), applied with :::',
      `stateDiagram-v2\n  [*] --> Still:::evil\n  classDef evil background-image:url(${ADDRESS})`,
    ],
    // `\\75rl(` in this source is `\75rl(` in the text: CSS reads the escape as the letter `u`.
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
    ['a style line with an escape', 'flowchart TD\n  A\n  style A fill:\\75rl(x)'],
    ['a linkStyle line with an escape', 'flowchart TD\n  A-->B\n  linkStyle 0 stroke:\\75rl(x)'],
    ['a cssClass line with an escape', 'classDiagram\n  class A\n  cssClass "A" a\\62 c'],
    [
      'URL ( in capitals, spaced from its parenthesis',
      `flowchart TD\n  A\n  style A fill:URL (${ADDRESS})`,
    ],
    ['@IMPORT in capitals', 'flowchart TD\n  A\n  classDef evil @IMPORT "x"'],
    ['src()', 'flowchart TD\n  A\n  classDef evil fill:src("x")'],
    ['cross-fade()', 'flowchart TD\n  A\n  classDef evil background:cross-fade(url(a), url(b))'],
    ['image()', 'flowchart TD\n  A\n  classDef evil background:image("x")'],
    ['a label that merely holds url( (accepted false positive)', 'flowchart TD\n  A["url(x)"]'],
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
  ])('lets through %s', (_name, text) => {
    expect(asksForImage(text)).toBe(false);
  });
});
