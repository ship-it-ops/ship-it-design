import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';

/**
 * Compiles the real stylesheet (`styles/globals.base.css`) with Tailwind, for
 * the tests that read its output. A class Tailwind does not recognise fails
 * silently: it generates no CSS and nothing throws, and jsdom cannot see that;
 * only the compiled output can.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */

const stylesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'styles');

export type StyleCompiler = Awaited<ReturnType<typeof compile>>;

/** A new compiler for the stylesheet, with `extraCss` appended to it when given. */
export function styleCompiler(extraCss = ''): Promise<StyleCompiler> {
  const base = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const entry = extraCss ? `${base}\n${extraCss}` : base;
  return compile(entry, { base: stylesDir, onDependency: () => {} });
}

/**
 * The CSS the stylesheet generates for `classes`. Every call compiles afresh:
 * a compiler keeps the classes of its earlier builds, so a shared one would
 * let one test's classes into the next test's output.
 */
export async function compileClasses(classes: readonly string[]): Promise<string> {
  const compiler = await styleCompiler();
  return compiler.build([...classes]);
}
