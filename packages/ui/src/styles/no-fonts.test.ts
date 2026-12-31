// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * `globals.no-fonts.css` is `globals.css` on `globals.core.css` in place of
 * `globals.base.css`, so an app that loads its own fonts must lose the
 * `@font-face` rules by that and nothing else.
 *
 * Both files import the generated `@ship-it-ui/tokens/styles/tokens.css`, so the
 * tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));

const CLASSES = ['bg-primary', 'font-mono', 'font-display-serif', 'z-modal', 'tabs-vertical:flex'];

/** A `@font-face` rule with the line break after it. */
const FONT_FACE = /@font-face\s*\{[^}]*\}\s*/g;

async function compiled(file: string): Promise<string> {
  const entry = readFileSync(join(stylesDir, file), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...CLASSES]);
}

describe('globals.core.css', () => {
  let withFonts = '';
  let withoutFonts = '';

  beforeAll(async () => {
    withFonts = await compiled('globals.base.css');
    withoutFonts = await compiled('globals.core.css');
  });

  it('has none of the 20 font faces of globals.base.css', () => {
    expect(withFonts.match(FONT_FACE)).toHaveLength(20);
    expect(withoutFonts).not.toContain('@font-face');
  });

  it('is otherwise the same CSS', () => {
    expect(withoutFonts).toContain('.bg-primary');
    expect(withFonts.replace(FONT_FACE, '')).toBe(withoutFonts);
  });
});
