import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import * as glyphs from '../src/glyphs';
import { iconData } from '../src/icon-data';
import { glyphManifest, logoManifest } from '../src/icon-manifest';
import * as logos from '../src/logos';
import { renderIconExports, renderIconModules, resolveIcon } from './build-icon-data';

const SRC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

describe('build-icon-data', () => {
  it('committed glyphs.ts, logos.ts and icon-data.ts are byte-identical to a fresh regenerate', async () => {
    // Regression for "edit the manifest, forget to run codegen, ship stale
    // icons" — CI now catches that drift before merge. We compare against the
    // Prettier-formatted output (same formatter that pre-commit hooks /
    // editor save runs against the committed files) so this test agrees with
    // what's actually on disk.
    const fresh = await renderIconModules();
    expect(Object.keys(fresh).sort()).toEqual(['glyphs.ts', 'icon-data.ts', 'logos.ts']);
    for (const [file, source] of Object.entries(fresh)) {
      expect(source, file).toBe(readFileSync(resolve(SRC_DIR, file), 'utf8'));
    }
    // Formatting the half-megabyte of icons takes 0.2 s on a developer's machine and 2.6 to 5.8 s
    // on a CI runner with every package's tests running at once, which is past the 5 s default.
  }, 30_000);

  it('iconData holds all 635 icons, each the same object as its export', () => {
    const exported = new Map<string, unknown>([
      ...Object.entries(glyphs),
      ...Object.entries(logos).map(([name, icon]) => [`logo:${name}`, icon] as const),
    ]);
    expect(Object.keys(iconData)).toHaveLength(635);
    expect(Object.keys(iconData)).toEqual([...exported.keys()].sort());
    for (const [key, icon] of Object.entries(iconData)) {
      expect(icon, key).toBe(exported.get(key));
    }
  });

  it('exports a reserved word through a local constant', () => {
    const icon = { body: '<path/>', viewBox: '0 0 24 24', width: 24, height: 24 };
    const source = renderIconExports({ package: icon, rocket: icon });
    expect(source).toContain('const packageGlyph: IconData = {');
    expect(source).toContain('export { packageGlyph as package };');
    expect(source).not.toContain('const package:');
    expect(source).toContain('export const rocket: IconData = {');
  });

  it.each(['arrow-up', '2fa', 'logo:github', ''])('refuses the name "%s"', (name) => {
    const icon = { body: '<path/>', viewBox: '0 0 24 24', width: 24, height: 24 };
    expect(() => renderIconExports({ [name]: icon })).toThrow(/not an identifier/);
  });

  it('every glyph manifest entry resolves to a non-empty SVG body', () => {
    for (const [name, ref] of Object.entries(glyphManifest)) {
      const data = resolveIcon(ref);
      expect(data.body, `${name} → ${ref[0]}:${ref[1]}`).toMatch(/<\w/);
      expect(data.viewBox).toMatch(/^\d+ \d+ \d+ \d+$/);
    }
  });

  it('every logo manifest entry resolves to a non-empty SVG body', () => {
    for (const [name, ref] of Object.entries(logoManifest)) {
      const data = resolveIcon(ref);
      expect(data.body, `${name} → ${ref[0]}:${ref[1]}`).toMatch(/<\w/);
      expect(data.viewBox).toMatch(/^\d+ \d+ \d+ \d+$/);
    }
  });
});
