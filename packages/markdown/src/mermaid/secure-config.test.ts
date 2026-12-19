// The tests that run against the installed Mermaid, not a mock. A Mermaid release that changes how
// its settings are listed fails here, before a diagram's text can change a setting the `secure`
// list no longer names; the clearing of the accessible title is checked against Mermaid's own
// store; and the check before drawing is held to the text Mermaid's own parser reads.
import mermaid from 'mermaid';
import { describe, expect, it } from 'vitest';

import { buildConfig, clearAccessibleText } from './config';
import { asksForImage, asMermaidReads } from './scan';
import { FALLBACK } from './tokens';

describe("Mermaid's own settings", () => {
  const defaults = mermaid.mermaidAPI.defaultConfig;

  it('are listed in its default settings', () => {
    expect(defaults).toBeTypeOf('object');
    const keys = Object.keys(defaults);
    expect(keys.length).toBeGreaterThan(20);
    expect(keys).toEqual(expect.arrayContaining(['securityLevel', 'themeCSS', 'sankey']));
  });

  it('are every one of them in the secure list', () => {
    const { secure } = buildConfig(
      { colors: FALLBACK, fontFamily: 'sans-serif' },
      'dagre',
      mermaid.mermaidAPI.defaultConfig,
    );
    const missing = Object.keys(defaults).filter((key) => !secure?.includes(key));
    expect(missing).toEqual([]);
  });
});

describe("Mermaid's accessible title and description", () => {
  const FLOWCHART = [
    'flowchart TD',
    '  accTitle: Release flow',
    '  accDescr: How a release moves',
    '  A-->B',
  ].join('\n');
  const C4 = 'C4Context\n  Person(a, "Alice")\n  System(b, "Sys")\n  Rel(a, b, "uses")';

  it('are cleared before a C4 diagram, which does not clear them itself', async () => {
    mermaid.initialize({ startOnLoad: false });
    await mermaid.mermaidAPI.getDiagramFromText(FLOWCHART);
    await clearAccessibleText(mermaid, C4);
    const { db } = await mermaid.mermaidAPI.getDiagramFromText(C4);
    expect(db.getAccTitle?.()).toBe('');
    expect(db.getAccDescription?.()).toBe('');
  });

  it("leave a C4 diagram's own description to it", async () => {
    mermaid.initialize({ startOnLoad: false });
    const own = `${C4}\n  accDescr: Who uses the system`;
    await mermaid.mermaidAPI.getDiagramFromText(FLOWCHART);
    await clearAccessibleText(mermaid, own);
    const { db } = await mermaid.mermaidAPI.getDiagramFromText(own);
    expect(db.getAccDescription?.()).toBe('Who uses the system');
  });
});

describe('The text Mermaid reads', () => {
  // `diagram.text` is the text Mermaid hands its parser. The check before drawing reads the same
  // text through `asMermaidReads`; if a Mermaid release rewrites the text in another way, these
  // fail and the check needs the new rewriting too.
  it.each([
    ['a directive inside a word', 'flowchart TD\n  A["a%%{init: {"theme": "dark"}}%%b"]'],
    ['the short form of a directive', 'flowchart TD\n  A["a%%{wrap}%%b"]'],
    ['two directives', 'flowchart TD\n  A["a%%{x}%%b%%{y: 1}%%c"]'],
    ['a directive left open after a one-word value', 'flowchart TD\n  A["a%%{init: b\nc"]'],
    ['an opening with no word after it, which is no directive', 'flowchart TD\n  A["a%%{ }%%b"]'],
    ['a carriage return', 'flowchart TD\r  A["a"]'],
  ])('is what asMermaidReads returns for %s', async (_name, text) => {
    mermaid.initialize({ startOnLoad: false });
    const diagram = await mermaid.mermaidAPI.getDiagramFromText(text);
    expect(asMermaidReads(text).trimEnd()).toBe(diagram.text.trimEnd());
  });

  it('holds a call name whole when a directive was written inside it', async () => {
    mermaid.initialize({ startOnLoad: false });
    const text =
      'stateDiagram-v2\n  [*] --> Still\n  classDef x fill:u%%{init: {}}%%rl(https://example.invalid/a.png)';
    const diagram = await mermaid.mermaidAPI.getDiagramFromText(text);
    expect(diagram.text).toContain('fill:url(https://example.invalid/a.png)');
    expect(asksForImage(text)).toBe(true);
  });
});

describe("A sequence diagram actor's properties", () => {
  const ICON = '{"icon": "//example.invalid/p.png"}';
  const START = 'sequenceDiagram\n  participant Alice';

  /** The properties Mermaid's own parser gives the actors of a sequence diagram. */
  async function actorProperties(text: string): Promise<unknown[]> {
    mermaid.initialize({ startOnLoad: false });
    const { db } = await mermaid.mermaidAPI.getDiagramFromText(text);
    const actors = (
      db as { getActors?: () => Map<string, { properties?: unknown }> }
    ).getActors?.();
    return [...(actors?.values() ?? [])].map((actor) => actor.properties);
  }

  // Every place Mermaid's parser takes the statement must be a place the check refuses it.
  it.each([
    ['on a line of its own', `${START}\n  properties Alice: ${ICON}`],
    ['in capitals', `${START}\n  PROPERTIES Alice: ${ICON}`],
    ['after a semicolon', `sequenceDiagram; participant Alice; properties Alice: ${ICON}`],
    ['on the first line', `sequenceDiagram properties Alice: ${ICON}`],
    [
      'after the end of a block',
      `${START}\n  loop Daily\n  Alice->>Alice: hi\n  end properties Alice: ${ICON}`,
    ],
    ['after a description block', `${START}\n  accDescr { Who talks } properties Alice: ${ICON}`],
    ['after a carriage return', `sequenceDiagram\rparticipant Alice\rproperties Alice: ${ICON}`],
    [
      'with its keyword split by a directive',
      `${START}\n  prop%%{init: {}}%%erties Alice: ${ICON}`,
    ],
    // `\\u0069` in this source is `i` in the text: JSON reads it as the letter `i`.
    [
      'with its icon key spelled with a JSON escape',
      `${START}\n  properties Alice: {"\\u0069con": "//example.invalid/p.png"}`,
    ],
  ])('are set by a statement %s, which the check refuses', async (_name, text) => {
    expect(await actorProperties(text)).toContainEqual({ icon: '//example.invalid/p.png' });
    expect(asksForImage(text)).toBe(true);
  });

  it('are not set by a message that starts with the word, which the check lets through', async () => {
    const text = `${START}\n  Alice->>Alice: details follow: soon`;
    expect(await actorProperties(text)).toEqual([{}]);
    expect(asksForImage(text)).toBe(false);
  });
});
