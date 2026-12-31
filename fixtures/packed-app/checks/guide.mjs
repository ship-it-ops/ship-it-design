/**
 * Every file that the guide "Your first app" shows is the app's own file, word for word. Of
 * `package.json`, whose name and versions differ, it is the scripts.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';

export const name = 'guide';

const GUIDE = 'apps/docs-site/app/(docs)/get-started/first-app/page.mdx';

/** The files the guide shows with their path in a comment. One it lost is not compared. */
const SHOWN = [
  'index.html',
  'ship-it.config.ts',
  'src/App.test.tsx',
  'src/App.tsx',
  'src/app.css',
  'src/link.tsx',
  'src/main.tsx',
  'src/theme.config.ts',
  'tsconfig.json',
  'vite.config.ts',
];

const CODE_BLOCK = /^```[^\n]*\n([\s\S]*?)^```[ \t]*$/gm;

/** How a one-line comment starts and ends in the languages the guide shows. */
const COMMENT_MARKS = [
  ['// ', ''],
  ['/* ', ' */'],
  ['<!-- ', ' -->'],
];

/** The path in a line that is a comment with a path and nothing else, or undefined. */
function pathIn(line) {
  const marks = COMMENT_MARKS.find(([start, end]) => line.startsWith(start) && line.endsWith(end));
  if (!marks) return undefined;
  const text = line.slice(marks[0].length, line.length - marks[1].length);
  return /^\S+$/.test(text) ? text : undefined;
}

/** The code blocks that are files of the app: the path, and the text under it. */
function filesIn(blocks) {
  return blocks.flatMap((block) => {
    const [firstLine, ...rest] = block.split('\n');
    const file = pathIn(firstLine);
    return file === undefined ? [] : [{ file, text: rest.join('\n').trim() }];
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
  const page = readFileSync(path.join(repoRoot, GUIDE), 'utf8');
  const blocks = [...page.matchAll(CODE_BLOCK)].map(([, block]) => block);
  const files = filesIn(blocks);

  const problems = [];
  for (const file of SHOWN) {
    if (!files.some((shown) => shown.file === file)) problems.push(`${file}: not in the guide`);
  }

  // These two have no comment with a path: JSON has no comments, and the other is a plain list.
  const { scripts } = JSON.parse(readFileSync(path.join(appDir, 'package.json'), 'utf8'));
  const shownPackage = blocks.find((block) => block.startsWith('{') && block.includes('"scripts"'));
  if (!shownPackage || !isDeepStrictEqual(JSON.parse(shownPackage).scripts, scripts)) {
    problems.push("package.json: the guide does not show the app's scripts");
  }
  if (!blocks.includes(readFileSync(path.join(appDir, '.gitignore'), 'utf8'))) {
    problems.push('.gitignore: not in the guide as it is in the app');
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
