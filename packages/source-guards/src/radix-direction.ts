import { codeOfLine } from './physical-direction';
import type { Sources } from './source-files';

/**
 * Some Radix primitives read the reading direction: it decides which arrow
 * key moves on, which side a submenu opens on, which end of a slider is its
 * least. Each takes it from the `dir` on its root, and without one asks the
 * context of `@radix-ui/react-direction`. More than one copy of that package
 * can be installed, and a provider from one copy does not reach a primitive
 * that reads another, so a root is never left to the context: every root of
 * such a package is given `dir`. And every Radix package a source file imports
 * is listed as reading a direction or not, so a new primitive makes someone
 * decide which.
 */

/** An import or a re-export from the package of a Radix primitive, whatever its form. */
const RADIX_IMPORT = /\b(?:from|import)\s*\(?\s*(['"])@radix-ui\/(react-[a-z0-9-]+)(?:\/[^'"]*)?\1/;

/**
 * The import the scan can follow to a root: `import * as Name from '@radix-ui/react-…'`,
 * on one line. `import type * as Name` is one too: it carries no root, only types.
 */
const NAMESPACE_IMPORT =
  /\bimport\s+(?:type\s+)?\*\s+as\s+([A-Za-z_$][\w$]*)\s+from\s+(['"])@radix-ui\/(react-[a-z0-9-]+)\2/;

/**
 * The name a Radix package exports for its root beside `Root`, so that
 * `Name.Root` and `Name.Tabs` are one component: the package's own name in
 * Pascal case, `Tabs` for `react-tabs` and `RadioGroup` for
 * `react-radio-group`. A package that names its root otherwise is followed by
 * `Root` alone, so look at the exports in its `dist/index.mjs` when one is
 * added to `reads`.
 */
function otherRootName(packageName: string): string {
  return packageName
    .replace(/^react-/, '')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

/** A namespace a file imports from a direction-reading package. */
interface Reader {
  /** The name the file gives the namespace. */
  namespace: string;
  /** The package, without its scope: `react-tabs`. */
  packageName: string;
}

/**
 * Every mention of a root in a line of code: `Name.Root`, or `Name` with the
 * other name of its own package's root, for each of `readers`.
 */
function rootMentions(readers: readonly Reader[]): RegExp {
  const anyRoot = readers
    .map(({ namespace, packageName }) => {
      const name = namespace.replaceAll('$', '\\$');
      return `${name}\\.(?:Root|${otherRootName(packageName)})`;
    })
    .join('|');
  return new RegExp(`(?<![\\w$.])(?:${anyRoot})(?![\\w$.])`, 'g');
}

/** The index after the quote that closes the JSX attribute string opened at `open`. */
function afterAttributeString(source: string, open: number): number {
  const close = source.indexOf(source.charAt(open), open + 1);
  return close === -1 ? source.length : close + 1;
}

/** The index after the quote that closes the string opened at `open`, or of the end of its line. */
function afterString(source: string, open: number): number {
  const quote = source.charAt(open);
  let index = open + 1;
  while (index < source.length && source.charAt(index) !== '\n') {
    if (source.charAt(index) === '\\') index += 2;
    else if (source.charAt(index) === quote) return index + 1;
    else index += 1;
  }
  return index;
}

/** The index after the backtick that closes the template opened at `open`. */
function afterTemplate(source: string, open: number): number {
  let index = open + 1;
  while (index < source.length) {
    if (source.charAt(index) === '\\') index += 2;
    else if (source.charAt(index) === '`') return index + 1;
    else if (source.startsWith('${', index)) index = afterBraces(source, index + 1);
    else index += 1;
  }
  return index;
}

/** The index after the comment that opens at `index`, or `index` when none does. */
function afterComment(source: string, index: number): number {
  if (source.startsWith('//', index)) {
    const end = source.indexOf('\n', index);
    return end === -1 ? source.length : end;
  }
  if (source.startsWith('/*', index)) {
    const end = source.indexOf('*/', index + 2);
    return end === -1 ? source.length : end + 2;
  }
  return index;
}

/** The index after the `}` that closes the `{` at `open`. */
function afterBraces(source: string, open: number): number {
  let index = open + 1;
  while (index < source.length) {
    const char = source.charAt(index);
    if (char === '}') return index + 1;
    if (char === '{') index = afterBraces(source, index);
    else if (char === '"' || char === "'") index = afterString(source, index);
    else if (char === '`') index = afterTemplate(source, index);
    else index = Math.max(afterComment(source, index), index + 1);
  }
  return index;
}

/**
 * Whether the JSX opening tag whose attributes start at `from` holds a `dir`
 * attribute. The tag ends at the first `>` of its own: one inside an attribute
 * string, a pair of braces or a comment does not close it, so a class such as
 * `[&>input]:hidden` and the `=>` of a handler are passed over.
 */
function tagHoldsDir(source: string, from: number): boolean {
  // The tag's own text: the attribute names, with every value and comment left out.
  let names = '';
  let index = from;
  while (index < source.length && source.charAt(index) !== '>') {
    const char = source.charAt(index);
    const pastComment = afterComment(source, index);
    if (char === '"' || char === "'") index = afterAttributeString(source, index);
    else if (char === '{') index = afterBraces(source, index);
    else if (pastComment > index) index = pastComment;
    else {
      names += char;
      index += 1;
    }
  }
  return /(?:^|\s)dir=/.test(names);
}

interface Gap {
  /** 1-based line number. */
  line: number;
  /** What is missing there. */
  what: string;
}

/** The gaps in one file, in line order. */
function gapsIn(source: string, reads: ReadonlySet<string>, ignores: ReadonlySet<string>): Gap[] {
  const texts = source.split('\n');
  const lines = texts.map(codeOfLine);
  const gaps: Gap[] = [];
  /** The namespaces of the direction-reading packages this file imports. */
  const readers: Reader[] = [];

  lines.forEach((code, index) => {
    const imported = RADIX_IMPORT.exec(code)?.[2];
    if (imported === undefined) return;
    if (!reads.has(imported)) {
      if (!ignores.has(imported)) {
        gaps.push({ line: index + 1, what: `@radix-ui/${imported} is in neither list` });
      }
      return;
    }
    const namespace = NAMESPACE_IMPORT.exec(code)?.[1];
    if (namespace !== undefined) {
      readers.push({ namespace, packageName: imported });
    } else {
      // A root imported by name, or exported again, reaches the page unseen.
      gaps.push({
        line: index + 1,
        what: `@radix-ui/${imported} is not imported as a namespace, so its root cannot be followed`,
      });
    }
  });
  if (readers.length === 0) return gaps;

  const mentions = rootMentions(readers);
  let lineStart = 0;
  lines.forEach((code, index) => {
    for (const mention of code.matchAll(mentions)) {
      const root = mention[0];
      const before = code.slice(0, mention.index);
      // A closing tag and a type are not a root that is rendered.
      if (before.endsWith('</') || /\btypeof\s+$/.test(before)) continue;
      if (!before.endsWith('<')) {
        gaps.push({ line: index + 1, what: `${root} is passed on without dir` });
      } else if (!tagHoldsDir(source, lineStart + mention.index + root.length)) {
        gaps.push({ line: index + 1, what: `<${root}> has no dir` });
      }
    }
    // `codeOfLine` keeps every column, so a place in `code` is one in `source`.
    lineStart += (texts[index]?.length ?? 0) + 1;
  });

  return gaps.sort((a, b) => a.line - b.line);
}

/**
 * One `file:line what` entry for every gap in `sources`, in file-name order.
 * `reads` names the Radix packages whose root reads a direction and `ignores`
 * the ones whose root does not, each without its scope: `react-tabs`.
 *
 * - An import or a re-export from `@radix-ui/react-…` of a package that is in
 *   neither list is a gap, whatever its form.
 * - A package in `reads` is imported as a namespace, on one line:
 *   `import * as Name from '…'`. Any other import of it is a gap, and so is a
 *   re-export: `import { Root } from '…'`, `export { Root as Tabs } from '…'`,
 *   `export * from '…'`. The scan cannot follow a root that comes in by name
 *   or goes straight out again. A type imported by name is reported with
 *   them: write it through the namespace, `Name.TabsProps`.
 * - For such a namespace, a JSX `<Name.Root` with no `dir` attribute is a gap,
 *   and so is any other use of `Name.Root` as a value, such as
 *   `export const Menu = Name.Root;`: the root then reaches the page with
 *   whatever the caller passes. A closing tag and a `typeof Name.Root` are not.
 * - The same goes for the other name the package gives its root, its own name
 *   in Pascal case: `Name.Tabs` from `react-tabs`, `Name.RadioGroup` from
 *   `react-radio-group`.
 *
 * Comment lines, one-line JSX comments and what follows `//` are not read.
 */
export function radixDirectionGaps(
  sources: Sources,
  reads: readonly string[],
  ignores: readonly string[],
): string[] {
  const reading = new Set(reads);
  const ignored = new Set(ignores);
  return Object.keys(sources)
    .sort()
    .flatMap((file) =>
      gapsIn(sources[file] ?? '', reading, ignored).map((gap) => `${file}:${gap.line} ${gap.what}`),
    );
}
