import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** A kind of source file, named by its extension. */
export type SourceKind = 'ts' | 'tsx';

/** Source text keyed by file, as `readSources` returns it. */
export type Sources = Readonly<Record<string, string>>;

/**
 * Files a guard leaves unscanned, each keyed by its path from the source folder
 * with the reason it may hold what the guard forbids.
 */
export type AllowedFiles = Readonly<Record<string, string>>;

const TEST_FILE = /\.test\.tsx?$/;

function walk(dir: string, kinds: readonly SourceKind[], found: string[]): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, kinds, found);
    else if (kinds.some((kind) => name.endsWith(`.${kind}`)) && !TEST_FILE.test(name)) {
      found.push(path);
    }
  }
  return found;
}

/**
 * The absolute path of every source file of the given kinds under `dir`, at any
 * depth. A test file (`*.test.ts`, `*.test.tsx`) is never a source file. The
 * paths are sorted, because the order a folder is read in differs between
 * machines and a guard's report should not.
 *
 * Throws when it finds none: a guard pointed at the wrong folder, or asked for
 * a kind the folder does not hold, would otherwise scan nothing and pass
 * whatever the source says.
 */
export function sourceFiles(dir: string, kinds: readonly SourceKind[]): string[] {
  const found = walk(dir, kinds, []);
  if (found.length === 0) {
    const wanted = kinds.map((kind) => `.${kind}`).join(' or ');
    throw new Error(`source-guards: no ${wanted} source file under ${dir}`);
  }
  return found.sort();
}

/**
 * The text of every file `sourceFiles` finds, keyed by its path from `dir`.
 * The key uses `/` on every platform, so it matches an allow-list written
 * that way.
 */
export function readSources(dir: string, kinds: readonly SourceKind[]): Record<string, string> {
  return Object.fromEntries(
    sourceFiles(dir, kinds).map((path) => [
      relative(dir, path).split(sep).join('/'),
      readFileSync(path, 'utf8'),
    ]),
  );
}

/** A line that is only a comment: it opens with `//`, `/*` or the `*` of a block comment. */
export function isCommentLine(line: string): boolean {
  return /^\s*(\/\/|\/\*|\*)/.test(line);
}
