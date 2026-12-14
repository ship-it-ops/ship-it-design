// @vitest-environment node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';

import { SkipLink } from '../patterns/SkipLink';

/**
 * `SkipLink` is hidden until it has focus and then shows fixed at the top
 * start of the window. `sr-only focus:not-sr-only` would not do that here:
 * `focus:not-sr-only` sets `position: static` and `padding: 0` under `:focus`,
 * which outranks `fixed` and the padding, so the focused link would drop into
 * the page's flow. These tests compile the classes the link really renders
 * against the real stylesheet and read the rules.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));

/** The classes on the `<a>` that `SkipLink` renders with no props. */
function renderedClasses(): string[] {
  const markup = renderToStaticMarkup(createElement(SkipLink));
  const classAttribute = /\sclass="([^"]*)"/.exec(markup)?.[1] ?? '';
  return classAttribute.split(/\s+/).filter(Boolean);
}

async function compileClasses(classes: readonly string[]): Promise<string> {
  // A fresh compiler: one keeps the classes of its earlier builds.
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

/** A class name as it appears in a CSS selector. */
const selector = (className: string) => `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;

interface StyleRule {
  selector: string;
  declarations: string;
}

/**
 * Every style rule in `css`. A block nested in a style rule, such as
 * `@media (forced-colors: active)`, is read as a rule of that selector.
 */
function styleRules(css: string): StyleRule[] {
  const rules: StyleRule[] = [];
  const blocks: { prelude: string; declarations: string }[] = [];
  let text = '';
  for (const char of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (char === '{') {
      // What precedes the block's prelude belongs to the enclosing block
      // (declarations), or is a statement such as `@layer a, b;`.
      const cut = text.lastIndexOf(';') + 1;
      const parent = blocks.at(-1);
      if (parent) parent.declarations += text.slice(0, cut);
      blocks.push({ prelude: text.slice(cut).trim(), declarations: '' });
      text = '';
    } else if (char === '}') {
      const block = blocks.pop();
      if (block) {
        block.declarations += text;
        const owner = [block, ...blocks.slice().reverse()].find(
          (candidate) => !candidate.prelude.startsWith('@'),
        );
        if (owner && block.declarations.trim() !== '') {
          rules.push({ selector: owner.prelude, declarations: block.declarations.trim() });
        }
      }
      text = '';
    } else {
      text += char;
    }
  }
  return rules;
}

/** The property names a rule declares. */
const properties = (rule: StyleRule) =>
  rule.declarations
    .split(';')
    .map((declaration) => declaration.split(':')[0]?.trim() ?? '')
    .filter(Boolean);

describe('SkipLink styles', () => {
  let classes: string[] = [];
  let rules: StyleRule[] = [];

  beforeAll(async () => {
    classes = renderedClasses();
    rules = styleRules(await compileClasses(classes));
  });

  it('hides the link only while it does not have focus', () => {
    expect(classes).toContain('not-focus:sr-only');
    const hiding = rules.filter((rule) => rule.selector.includes(selector('not-focus:sr-only')));
    expect(hiding).not.toEqual([]);
    for (const rule of hiding) {
      expect(rule.selector).toContain(':not(:focus)');
      expect(rule.declarations).toContain('position: absolute');
    }
  });

  it.each(['fixed', 'start-3', 'top-3', 'z-tooltip'])(
    'applies `%s` whether or not the link has focus',
    (className) => {
      expect(classes).toContain(className);
      const matching = rules.filter((rule) => rule.selector.includes(selector(className)));
      expect(matching).not.toEqual([]);
      for (const rule of matching) {
        expect(rule.selector).not.toContain(':focus');
      }
    },
  );

  it('sets no position or padding under focus', () => {
    const underFocus = rules.filter((rule) =>
      rule.selector.replaceAll(':not(:focus)', '').includes(':focus'),
    );
    // The focus ring rules are here, so the check below reads real rules.
    expect(underFocus).not.toEqual([]);
    for (const rule of underFocus) {
      const declared = properties(rule);
      expect(declared, rule.selector).not.toContain('position');
      expect(
        declared.filter((property) => property.startsWith('padding')),
        rule.selector,
      ).toEqual([]);
    }
  });
});
