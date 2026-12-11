import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';

/**
 * Resolves the sizes an element's Tailwind classes give it, in pixels.
 *
 * jsdom does not compute Tailwind's CSS, so this compiles the real stylesheet
 * (`styles/globals.base.css`, as `styles/globals.test.ts` does) for the
 * element's classes and resolves the declarations itself:
 *
 * - Variables come from the rules whose selector is exactly `:root` or `:host`
 *   (outside `@media` and `@supports`). When the element's nearest
 *   `[data-density]` ancestor (or itself) is `touch`, the rules whose selector is
 *   exactly `[data-density='touch']` or `:root[data-density='touch']` (outside
 *   `@media`) are laid over them.
 * - Declarations come from the rules whose selector is exactly one of the
 *   element's classes, escaped as Tailwind escapes it, outside `@media` and
 *   `@supports`. A variant class (`hover:…`) has no such rule.
 * - `var()` is replaced until none is left; `rem` is read at 16px.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */

const stylesDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'styles');

/** The properties `resolvedSizes` reports. */
const SIZE_PROPERTIES = [
  'height',
  'width',
  'min-height',
  'min-width',
  'padding',
  'padding-inline',
  'padding-block',
  'padding-left',
  'padding-right',
  'gap',
  'font-size',
  'line-height',
  'border-radius',
  'border-width',
] as const;

const ROOT_SELECTORS = new Set([':root', ':host']);
const TOUCH_SELECTORS = new Set(["[data-density='touch']", ":root[data-density='touch']"]);

interface Rule {
  /** Each selector of the list, trimmed, with double quotes turned into single quotes. */
  selectors: string[];
  declarations: Array<[property: string, value: string]>;
  inMedia: boolean;
  inSupports: boolean;
}

type Compiler = Awaited<ReturnType<typeof compile>>;

/** One compiler per distinct `extraCss`, keyed by it (`''` when none). */
const compilers = new Map<string, Promise<Compiler>>();
/** The rules of the last stylesheet each compiler built. */
const parsed = new WeakMap<Compiler, { css: string; rules: Rule[] }>();

function compilerFor(extraCss: string): Promise<Compiler> {
  let compiler = compilers.get(extraCss);
  if (!compiler) {
    const base = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
    const entry = extraCss ? `${base}\n${extraCss}` : base;
    compiler = compile(entry, { base: stylesDir, onDependency: () => {} });
    compilers.set(extraCss, compiler);
  }
  return compiler;
}

async function rulesFor(element: Element, extraCss = ''): Promise<Rule[]> {
  const compiler = await compilerFor(extraCss);
  const css = compiler.build(classesOf(element));
  const cached = parsed.get(compiler);
  if (cached?.css === css) return cached.rules;
  const rules = parseCss(css);
  parsed.set(compiler, { css, rules });
  return rules;
}

function classesOf(element: Element): string[] {
  return Array.from(element.classList);
}

/** A class name as it appears in a CSS selector. */
function classSelector(className: string): string {
  return `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;
}

/* ───── Parsing ───── */

/** `css` without its comments, leaving strings alone. */
function stripComments(css: string): string {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const char = css.charAt(i);
    if (char === '/' && css.charAt(i + 1) === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 2;
    } else if (char === '"' || char === "'") {
      const end = endOfString(css, i);
      out += css.slice(i, end);
      i = end;
    } else if (char === '\\') {
      out += css.slice(i, i + 2);
      i += 2;
    } else {
      out += char;
      i += 1;
    }
  }
  return out;
}

/** The index just past the string that opens at `start`. */
function endOfString(text: string, start: number): number {
  const quote = text.charAt(start);
  let i = start + 1;
  while (i < text.length && text.charAt(i) !== quote) i += text.charAt(i) === '\\' ? 2 : 1;
  return Math.min(i + 1, text.length);
}

/**
 * The index of the first of `stops` in `text` from `start` that sits outside
 * strings, escapes and brackets, or `text.length` when there is none.
 */
function indexOfTopLevel(text: string, start: number, stops: string): number {
  let depth = 0;
  let i = start;
  while (i < text.length) {
    const char = text.charAt(i);
    if (char === '\\') {
      i += 2;
      continue;
    }
    if (char === '"' || char === "'") {
      i = endOfString(text, i);
      continue;
    }
    if (depth === 0 && stops.includes(char)) return i;
    if (char === '(' || char === '[') depth += 1;
    else if ((char === ')' || char === ']') && depth > 0) depth -= 1;
    i += 1;
  }
  return text.length;
}

function splitSelectors(prelude: string): string[] {
  const selectors: string[] = [];
  let start = 0;
  while (start <= prelude.length) {
    const comma = indexOfTopLevel(prelude, start, ',');
    const selector = prelude.slice(start, comma).trim().replace(/"/g, "'");
    if (selector) selectors.push(selector);
    start = comma + 1;
  }
  return selectors;
}

/** Every style rule of `css`, in source order, descending into at-rules. */
function parseCss(css: string): Rule[] {
  const text = stripComments(css);
  const rules: Rule[] = [];
  let i = 0;

  /** Reads a block's contents up to its closing brace; returns its declarations. */
  function parseBody(inMedia: boolean, inSupports: boolean): Rule['declarations'] {
    const declarations: Rule['declarations'] = [];
    while (i < text.length) {
      while (i < text.length && /\s/.test(text.charAt(i))) i += 1;
      if (i >= text.length) break;
      if (text.charAt(i) === '}') {
        i += 1;
        break;
      }
      const end = indexOfTopLevel(text, i, '{;}');
      const prelude = text.slice(i, end).trim();
      i = end;
      if (text.charAt(i) === '{') {
        i += 1;
        if (prelude.startsWith('@')) {
          const name = /^@([\w-]+)/.exec(prelude)?.[1];
          parseBody(inMedia || name === 'media', inSupports || name === 'supports');
        } else {
          // Pushed before its body is read, so a nested rule follows its parent.
          const rule: Rule = {
            selectors: splitSelectors(prelude),
            declarations: [],
            inMedia,
            inSupports,
          };
          rules.push(rule);
          rule.declarations = parseBody(inMedia, inSupports);
        }
        continue;
      }
      if (text.charAt(i) === ';') i += 1;
      const colon = prelude.indexOf(':');
      if (!prelude.startsWith('@') && colon > 0) {
        declarations.push([prelude.slice(0, colon).trim(), prelude.slice(colon + 1).trim()]);
      }
    }
    return declarations;
  }

  while (i < text.length) parseBody(false, false);
  return rules;
}

/* ───── Variables ───── */

function customProperties(rules: Rule[], into: Map<string, string>): Map<string, string> {
  for (const rule of rules) {
    for (const [property, value] of rule.declarations) {
      if (property.startsWith('--')) into.set(property, value);
    }
  }
  return into;
}

function variablesFor(element: Element, rules: Rule[]): Map<string, string> {
  const variables = customProperties(
    rules.filter(
      (rule) =>
        !rule.inMedia && !rule.inSupports && rule.selectors.some((s) => ROOT_SELECTORS.has(s)),
    ),
    new Map(),
  );
  if (element.closest('[data-density]')?.getAttribute('data-density') === 'touch') {
    customProperties(
      rules.filter((rule) => !rule.inMedia && rule.selectors.some((s) => TOUCH_SELECTORS.has(s))),
      variables,
    );
  }
  return variables;
}

/* ───── Values ───── */

/** `<n>rem` as pixels at 16px per rem. */
function px(rem: number): string {
  return `${Number((rem * 16).toFixed(4))}px`;
}

/**
 * `value` with every `var()` replaced (by the variable's value, or its fallback
 * when the variable is not set), then `calc(<n>rem * <m>)` and `rem` in pixels.
 */
function resolveValue(value: string, variables: Map<string, string>): string {
  let out = value.replace(/\s*!important$/, '');
  for (let passes = 0; out.includes('var('); passes += 1) {
    if (passes > 100) throw new Error(`resolve-styles: \`${value}\` never stops expanding.`);
    const start = out.indexOf('var(');
    const close = indexOfTopLevel(out, start + 4, ')');
    const args = out.slice(start + 4, close);
    const comma = indexOfTopLevel(args, 0, ',');
    const name = args.slice(0, comma).trim();
    const fallback = comma < args.length ? args.slice(comma + 1).trim() : undefined;
    const replacement = variables.get(name) ?? fallback;
    if (replacement === undefined) {
      throw new Error(
        `resolve-styles: \`${name}\` is not set and has no fallback in \`${value}\`.`,
      );
    }
    out = `${out.slice(0, start)}${replacement}${out.slice(close + 1)}`;
  }
  return out
    .replace(/calc\(\s*(-?[\d.]+)rem\s*\*\s*(-?[\d.]+)\s*\)/g, (_, n: string, m: string) =>
      px(Number(n) * Number(m)),
    )
    .replace(/(?<![\w.-])(-?\d*\.?\d+)rem\b/g, (_, n: string) => px(Number(n)));
}

/* ───── Public ───── */

/**
 * The sizes `element`'s classes give it, in pixels: height, width, min sizes,
 * padding, gap, font size, line height, border radius and border width. A
 * property the classes do not set is absent. `extraCss` is appended to the
 * stylesheet before it is compiled.
 */
export async function resolvedSizes(
  element: Element,
  extraCss?: string,
): Promise<Record<string, string>> {
  const rules = await rulesFor(element, extraCss);
  const variables = variablesFor(element, rules);
  const selectors = new Set(classesOf(element).map(classSelector));
  const declared = new Map<string, string>();
  for (const rule of rules) {
    if (rule.inMedia || rule.inSupports) continue;
    if (!rule.selectors.some((s) => selectors.has(s))) continue;
    for (const [property, value] of rule.declarations) declared.set(property, value);
  }
  const sizes: Record<string, string> = {};
  for (const property of SIZE_PROPERTIES) {
    const value = declared.get(property);
    if (value !== undefined) sizes[property] = resolveValue(value, variables);
  }
  return sizes;
}

/**
 * The value `property` takes under the element's class that starts with
 * `classPrefix` (for example `data-[state=checked]:translate-x-`), resolved as
 * `resolvedSizes` resolves its values; `undefined` when the element has no such
 * class or its rule does not set `property`.
 */
export async function resolvedVariant(
  element: Element,
  classPrefix: string,
  property: string,
  extraCss?: string,
): Promise<string | undefined> {
  const className = classesOf(element).find((c) => c.startsWith(classPrefix));
  if (className === undefined) return undefined;
  const rules = await rulesFor(element, extraCss);
  const escaped = classSelector(className);
  // The class must end where the escaped name does: `.a` does not start `.a-b`.
  const startsWithClass = (selector: string) =>
    selector.startsWith(escaped) && !/[\w\\-]/.test(selector.charAt(escaped.length));
  let value: string | undefined;
  for (const rule of rules) {
    if (!rule.selectors.some(startsWithClass)) continue;
    for (const [declared, declaredValue] of rule.declarations) {
      if (declared === property) value = declaredValue;
    }
  }
  return value === undefined ? undefined : resolveValue(value, variablesFor(element, rules));
}
