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
