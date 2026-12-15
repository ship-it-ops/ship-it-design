// The one test that runs against the installed Mermaid, not a mock: a Mermaid release that
// changes how its settings are listed fails here, before a diagram's text can change a setting
// the `secure` list no longer names.
import mermaid from 'mermaid';
import { describe, expect, it } from 'vitest';

import { buildConfig } from './render';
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
