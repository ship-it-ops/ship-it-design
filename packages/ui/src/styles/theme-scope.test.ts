// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * `data-theme` on any element swaps the tokens for its subtree, but `color`
 * is inherited already resolved, so a scope must restate it. These tests
 * compile the real stylesheet and look for the scope rules.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));

/**
 * The body of the rule whose selector is exactly `selector` and that sets
 * `color-scheme`, or `''`. (The token file has a rule with the same selector
 * that holds only custom properties.)
 */
function ruleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[[\]']/g, '\\$&');
  const pattern = new RegExp(`(?:^|[\\s{}])${escaped}\\s*\\{([^}]*)\\}`, 'g');
  for (const match of css.matchAll(pattern)) {
    const body = match[1] ?? '';
    if (body.includes('color-scheme')) return body;
  }
  return '';
}

describe('theme scopes', () => {
  let css = '';

  beforeAll(async () => {
    const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
    const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
    css = compiler.build([]);
  });

  it("restates text colour and color-scheme on [data-theme='dark']", () => {
    const body = ruleBody(css, "[data-theme='dark']");
    expect(body).toContain('color: var(--color-text)');
    expect(body).toContain('color-scheme: dark');
  });

  it("restates text colour and color-scheme on [data-theme='light']", () => {
    const body = ruleBody(css, "[data-theme='light']");
    expect(body).toContain('color: var(--color-text)');
    expect(body).toContain('color-scheme: light');
  });
});
