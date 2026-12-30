/** Every file that the guide "Your first app" shows is the app's own file, word for word. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const name = 'guide';

const GUIDE = 'apps/docs-site/app/(docs)/get-started/first-app/page.mdx';

/** With fewer, the guide lost a file, or this check no longer finds them. */
const LEAST_FILES = 6;

const CODE_BLOCK = /^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;

/** A first line that is a comment with a path and nothing else, in each of the three forms. */
const PATH_COMMENT = /^(?:\/\/ (\S+)|\/\* (\S+) \*\/|<!-- (\S+) -->)$/;

/** The code blocks of the page that are files of the app: the path, and the text under it. */
function filesIn(page) {
  return [...page.matchAll(CODE_BLOCK)].flatMap(([, block]) => {
    const [firstLine, ...rest] = block.split('\n');
    const comment = PATH_COMMENT.exec(firstLine);
    if (comment === null) return [];
    return [{ file: comment[1] ?? comment[2] ?? comment[3], text: rest.join('\n').trim() }];
  });
}

/** Says where two texts part, for the reader of a failed run. */
function firstDifference(shown, actual) {
  const shownLines = shown.split('\n');
  const actualLines = actual.split('\n');
  const index = shownLines.findIndex((line, i) => line !== actualLines[i]);
  const at = index === -1 ? shownLines.length : index;
  const quote = (line) => (line === undefined ? 'nothing' : JSON.stringify(line));
  return `line ${at + 1} is ${quote(shownLines[at])} in the guide and ${quote(actualLines[at])} in the app`;
}

export async function run({ appDir, repoRoot }) {
  const files = filesIn(readFileSync(path.join(repoRoot, GUIDE), 'utf8'));

  const problems = [];
  if (files.length < LEAST_FILES) {
    problems.push(`The guide shows ${files.length} files of the app, fewer than ${LEAST_FILES}`);
  }
  for (const { file, text } of files) {
    const appFile = path.join(appDir, file);
    if (!existsSync(appFile)) {
      problems.push(`${file}: the app has no such file`);
      continue;
    }
    const actual = readFileSync(appFile, 'utf8').trim();
    if (text !== actual) problems.push(`${file}: ${firstDifference(text, actual)}`);
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));
}
