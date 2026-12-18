import { isCommentLine, type AllowedFiles, type Sources } from './source-files';

/**
 * Every link a component renders goes through `Anchor` from `@ship-it-ui/ui`,
 * so an app's `LinkProvider` can route it. A JSX `<a` opening tag, or a
 * `createElement('a', ...)`, bypasses the provider and reloads the page.
 */

/** A JSX anchor opening: `<a` followed by whitespace, `>` or the end of the line. */
const RAW_ANCHOR = /<a(?=\s|>|$)/;

/** An anchor created without JSX: `createElement('a'` or `createElement("a"`. */
const CREATED_ANCHOR = /createElement\(\s*(['"])a\1/;

/** 1-based numbers of the lines of `source` that open a raw anchor, comment lines left out. */
export function rawAnchorLines(source: string): number[] {
  return source.split('\n').flatMap((line, index) => {
    if (isCommentLine(line)) return [];
    return RAW_ANCHOR.test(line) || CREATED_ANCHOR.test(line) ? [index + 1] : [];
  });
}

/**
 * One `file:line` entry for every raw anchor in `sources`, in file-name order.
 * A file named in `allowed` is not scanned.
 */
export function rawAnchors(sources: Sources, allowed: AllowedFiles = {}): string[] {
  return Object.keys(sources)
    .filter((file) => !(file in allowed))
    .sort()
    .flatMap((file) => rawAnchorLines(sources[file] ?? '').map((line) => `${file}:${line}`));
}
