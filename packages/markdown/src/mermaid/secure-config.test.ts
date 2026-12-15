// The tests that run against the installed Mermaid, not a mock. A Mermaid release that changes how
// its settings are listed fails here, before a diagram's text can change a setting the `secure`
// list no longer names; and the clearing of the accessible title is checked against Mermaid's own
// store.
import mermaid from 'mermaid';
import { describe, expect, it } from 'vitest';

import { buildConfig, clearAccessibleText } from './render';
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
