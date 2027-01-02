/**
 * Geometry snapshot: writes down, from Chrome, where every element of every docs example is drawn,
 * and compares two such files. It shows that a change meant to move nothing did move nothing: take
 * a snapshot of the docs built before the change and one of the docs built after it, and compare.
 *
 * A snapshot needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally; a comparison needs neither. It is run
 * by hand, from the repository root:
 *
 *   node apps/docs-site/scripts/geometry-snapshot.mjs --snapshot <file.json> [--rtl] [--only <page>[,<page>]]
 *   node apps/docs-site/scripts/geometry-snapshot.mjs --compare <a.json> <b.json> [--new <page>]
 *
 * A page is named by its path without a leading slash, such as `components/button`; the home page
 * is `/`.
 *
 * `--snapshot` loads every page of the export, which is every `index.html` in it but `404` and
 * what is under `_next`, in a window 1280px by 800px, or only the pages `--only` names. On each it
 * waits for the examples to load, then reads every example pane (`.docs-preview`) until two
 * readings 250ms apart are the same. A reading holds, for each element in the pane, its path (the
 * tag name and the child index of each element from the pane down to it) and its rectangle
 * relative to the pane; and, where its `::before` or `::after` has content, the resolved `top`,
 * `left`, `width` and `height` of that pseudo-element, which no rectangle shows. A pane that holds
 * a `canvas` or an `iframe`, or that is not the same twice within 10 seconds, is written as skipped
 * with the reason. It prints `ok <page> <panes> panes, <elements> elements, <skipped> skipped` for
 * each page, then the same counts for all of them after `<pages> pages`. A page that does not
 * load, and a pane that is not skipped and holds no element of non-zero size, is an error: the
 * page's line is `FAIL <page> <what happened>` and no file is written. The file is one JSON object
 * of the panes, each under `<page>#<its index on the page>`, with every key sorted, so that two
 * snapshots of one build are the same bytes.
 *
 * `--rtl` sets `dir="rtl"` on the document of each page once it has loaded. The Tabs around each
 * pane follows `dir` on `<html>`, so under `--rtl` the examples themselves mirror, and a comparison
 * with a snapshot taken without it shows the boxes that moved.
 *
 * A snapshot holds rectangles and nothing more. It cannot see text that moves inside an unchanged
 * box, which side a border or a rounded corner is on, a mirrored glyph (its box is the same), or a
 * layer portalled out of its pane.
 *
 * `--compare` prints one line for each difference between two snapshots: an element whose
 * rectangle, or a pseudo-element whose box, differs by more than 0.5px; a pane whose elements are
 * not the same ones, with the first path that differs; a pane that is in one file only, unless it
 * is on the page `--new` names, which one of the two builds does not have; and a pane that is
 * skipped in one file only. A pane skipped in both is printed with its reason and not compared. The
 * last two lines are `<S> skipped` and `<N> differences`. An element placed against the page or the
 * window, such as a list of toasts, is measured from its pane like any other, so it differs when
 * the pane is somewhere else on its page.
 *
 * Exit status: 0 when the snapshot is written or the comparison finds no difference, 1 on an error
 * or a difference or when the docs are not built, 2 on a usage error.
 */
/* global document, getComputedStyle -- used by the functions that run in the page */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runPageChecks } from './page-checks.mjs';

const SCRIPT = 'geometry-snapshot';
const USAGE = `usage: ${SCRIPT}.mjs --snapshot <file.json> [--rtl] [--only <page>[,<page>]]
       ${SCRIPT}.mjs --compare <a.json> <b.json> [--new <page>]`;
const OUT = fileURLToPath(new URL('../out', import.meta.url));
const HOME = '/';
const WINDOW = { width: 1280, height: 800 };
/** What a pane shows while its example loads: the fallback in `LivePreview.tsx`. */
const LOADING = 'Loading…';
/** How long the examples of a page may take to load, in ms. */
const LOADING_LIMIT = 10_000;
/** The time between two readings of a page's panes, in ms. */
const READ_GAP = 250;
/** How long a pane may take to give the same reading twice, in ms. */
const SETTLE_LIMIT = 10_000;
/**
 * How far a box may move or grow between two snapshots, in px. The small part is the error of a
 * subtraction, so that 0.5 is within it whatever the two numbers are.
 */
const SLACK = 0.5 + 1e-9;

class UsageError extends Error {}

// ---------------------------------------------------------------------------------------------
// A snapshot

/** The name of every page in the export, sorted. */
async function findPages() {
  let files;
  try {
    files = await readdir(OUT, { recursive: true });
  } catch {
    // No export: `runPageChecks` says how to build one.
    return [];
  }
  return files
    .map((file) => file.split(sep))
    .filter((parts) => parts.at(-1) === 'index.html' && !parts.includes('_next'))
    .map((parts) => parts.slice(0, -1).join('/') || HOME)
    .filter((name) => name !== '404')
    .sort();
}

/**
 * Runs in the page. A reading of every example pane: its elements in document order, or why it is
 * skipped.
 */
function readPanes() {
  const round = (value) => Math.round(value * 100) / 100;
  return [...document.querySelectorAll('.docs-preview')].map((pane) => {
    // A diagram, a map or a graph, which draws late and in a way no rectangle shows.
    if (pane.querySelector('canvas')) return { skipped: 'holds a canvas' };
    if (pane.querySelector('iframe')) return { skipped: 'holds an iframe' };
    const origin = pane.getBoundingClientRect();
    const elements = [];
    const read = (parent, prefix) => {
      for (const [index, element] of [...parent.children].entries()) {
        const entry = { path: `${prefix}${element.localName}[${index}]` };
        // An element that draws no box, such as one that is `display: none`, is nowhere, and
        // Chrome puts it at the top left corner of the window. Measured from the pane, it would
        // move whenever the pane does: it is written at 0,0.
        const drawn = element.getClientRects().length > 0;
        const box = element.getBoundingClientRect();
        entry.rect = {
          x: drawn ? round(box.left - origin.left) : 0,
          y: drawn ? round(box.top - origin.top) : 0,
          width: round(box.width),
          height: round(box.height),
        };
        for (const pseudo of ['before', 'after']) {
          const { content, top, left, width, height } = getComputedStyle(element, `::${pseudo}`);
          if (content !== 'none' && content !== 'normal') {
            entry[pseudo] = { top, left, width, height };
          }
        }
        elements.push(entry);
        read(element, `${entry.path}>`);
      }
    };
    read(pane, '');
    return { elements };
  });
}

/** Waits until no pane of the page shows the fallback its example loads behind. */
async function examplesLoaded(page, fail) {
  try {
    await page.waitForFunction(
      (loading) =>
        [...document.querySelectorAll('.docs-preview > *')].every(
          (child) => child.textContent !== loading,
        ),
      LOADING,
      { timeout: LOADING_LIMIT },
    );
  } catch (error) {
    if (error?.name !== 'TimeoutError') throw error;
    fail(`an example still shows "${LOADING}" after ${LOADING_LIMIT / 1000} seconds`);
  }
}

/**
 * Reads the panes of the page until every one is the same as 250ms before, and returns them. After
 * 10 seconds it returns them as they are, with each pane that is still changing skipped.
 */
async function settledPanes(page) {
  const read = async () => (await page.evaluate(readPanes)).map((pane) => JSON.stringify(pane));
  const deadline = Date.now() + SETTLE_LIMIT;
  let before = await read();
  for (;;) {
    await page.waitForTimeout(READ_GAP);
    const now = await read();
    const same = now.map((pane, index) => pane === before[index]);
    if (same.every(Boolean) || Date.now() > deadline) {
      return now.map((pane, index) =>
        same[index]
          ? JSON.parse(pane)
          : { skipped: `did not settle in ${SETTLE_LIMIT / 1000} seconds` },
      );
    }
    before = now;
  }
}

/** How many panes and elements there are in `panes`, and how many of the panes are skipped. */
function count(panes) {
  const elements = panes.reduce((sum, pane) => sum + (pane.elements?.length ?? 0), 0);
  const skipped = panes.filter((pane) => pane.skipped).length;
  return `${panes.length} panes, ${elements} elements, ${skipped} skipped`;
}

/** The check that reads the panes of one page into `read`, or adds the page to `failed`. */
function pageCheck(name, rtl, read, failed) {
  const run = async (page, { open, fail }) => {
    await open(name === HOME ? '' : `/${name}`, WINDOW);
    if (rtl) await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));
    await examplesLoaded(page, fail);
    const panes = await settledPanes(page);
    const empty = panes.flatMap((pane, index) =>
      pane.skipped || pane.elements.some(({ rect }) => rect.width > 0 && rect.height > 0)
        ? []
        : [index],
    );
    if (empty.length > 0) fail(`no element of non-zero size in pane ${empty.join(', ')}`);
    read.set(name, panes);
    return count(panes);
  };
  return {
    name,
    run: (page, helpers) =>
      run(page, helpers).catch((error) => {
        failed.push(name);
        throw error;
      }),
  };
}

/** JSON of the panes, one to a line, with the keys of every object sorted. */
function serialise(panes) {
  const sorted = (key, value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value;
  const lines = Object.keys(panes)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${JSON.stringify(panes[key], sorted)}`);
  return `{\n${lines.join(',\n')}\n}\n`;
}

async function snapshot(file, rtl, argv) {
  const read = new Map();
  const failed = [];
  const checks = (await findPages()).map((name) => pageCheck(name, rtl, read, failed));
  await runPageChecks(SCRIPT, checks, argv);
  if (failed.length > 0) {
    console.error(`${SCRIPT}: wrote no file, because of ${failed.sort().join(', ')}`);
  }
  // Anything but 0 is an error that `runPageChecks` has printed.
  if (process.exitCode !== 0) return;
  const panes = {};
  for (const [name, list] of read) {
    for (const [index, pane] of list.entries()) panes[`${name}#${index}`] = pane;
  }
  await writeFile(file, serialise(panes));
  console.log(`${read.size} pages, ${count(Object.values(panes))}`);
}

// ---------------------------------------------------------------------------------------------
// A comparison

/** The page and the index of the pane a snapshot holds under `key`. */
function paneOf(key) {
  const at = key.lastIndexOf('#');
  return { page: key.slice(0, at), index: Number(key.slice(at + 1)) };
}

function byPageThenIndex(keyA, keyB) {
  const [a, b] = [paneOf(keyA), paneOf(keyB)];
  if (a.page !== b.page) return a.page < b.page ? -1 : 1;
  return a.index - b.index;
}

/** Every box of a pane with its path: each element's rectangle, then its pseudo-elements'. */
function boxesOf(pane) {
  return pane.elements.flatMap(({ path, rect, before, after }) => [
    { path, box: rect },
    ...(before ? [{ path: `${path}::before`, box: before }] : []),
    ...(after ? [{ path: `${path}::after`, box: after }] : []),
  ]);
}

/** A length as a number of px; `NaN` for one that is not in px, such as `auto`. */
function px(length) {
  if (typeof length === 'number') return length;
  return length.endsWith('px') ? Number(length.slice(0, -2)) : NaN;
}

/** Whether two boxes of one kind differ. A length that is not in px has to be the same text. */
function differ(boxA, boxB) {
  return Object.keys(boxA).some((side) => {
    const [a, b] = [px(boxA[side]), px(boxB[side])];
    return Number.isNaN(a) || Number.isNaN(b) ? boxA[side] !== boxB[side] : Math.abs(a - b) > SLACK;
  });
}

/** A box for a message. */
function show(box) {
  return 'x' in box
    ? `${box.x},${box.y} ${box.width}x${box.height}`
    : `top ${box.top} left ${box.left} width ${box.width} height ${box.height}`;
}

async function compare([fileA, fileB], added) {
  const [a, b] = await Promise.all(
    [fileA, fileB].map(async (file) => JSON.parse(await readFile(file, 'utf8'))),
  );
  let skipped = 0;
  let differences = 0;
  const difference = (line) => {
    console.log(line);
    differences += 1;
  };

  for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(byPageThenIndex)) {
    const { page, index } = paneOf(key);
    const label = `${page} pane ${index}`;
    const [paneA, paneB] = [a[key], b[key]];
    if (!paneA || !paneB) {
      if (page !== added) difference(`${label} is only in ${paneA ? fileA : fileB}`);
    } else if (paneA.skipped && paneB.skipped) {
      const reasons = [...new Set([paneA.skipped, paneB.skipped])].join(' -> ');
      console.log(`${label} skipped: ${reasons}`);
      skipped += 1;
    } else if (paneA.skipped || paneB.skipped) {
      const reason = paneA.skipped ?? paneB.skipped;
      difference(`${label} is skipped only in ${paneA.skipped ? fileA : fileB}: ${reason}`);
    } else {
      const [boxesA, boxesB] = [boxesOf(paneA), boxesOf(paneB)];
      const length = Math.max(boxesA.length, boxesB.length);
      let first = 0;
      while (first < length && boxesA[first]?.path === boxesB[first]?.path) first += 1;
      if (first < length) {
        const [pathA, pathB] = [boxesA, boxesB].map((boxes) => boxes[first]?.path ?? 'nothing');
        difference(`${label} holds other elements, the first: ${pathA} -> ${pathB}`);
        continue;
      }
      for (const [at, { path, box }] of boxesA.entries()) {
        if (differ(box, boxesB[at].box)) {
          difference(`${label} ${path}: ${show(box)} -> ${show(boxesB[at].box)}`);
        }
      }
    }
  }
  console.log(`${skipped} skipped`);
  console.log(`${differences} differences`);
  return differences === 0 ? 0 : 1;
}

// ---------------------------------------------------------------------------------------------
// The command line

/**
 * Takes `option` and the `values` arguments after it out of `argv`. Returns those arguments, or
 * `null` when the option is not there.
 */
function take(argv, option, values) {
  const at = argv.indexOf(option);
  if (at === -1) return null;
  const taken = argv.splice(at, values + 1).slice(1);
  if (taken.length < values || taken.some((value) => value.startsWith('-'))) {
    throw new UsageError(USAGE);
  }
  return taken;
}

/** Whether `argv` is nothing, or the `--only` that `runPageChecks` takes, in one of its two forms. */
function onlyPages(argv) {
  if (argv.length === 0) return true;
  return argv.length === 2
    ? argv[0] === '--only'
    : argv.length === 1 && argv[0].startsWith('--only=');
}

try {
  const argv = process.argv.slice(2);
  const file = take(argv, '--snapshot', 1);
  const rtl = take(argv, '--rtl', 0) !== null;
  const files = take(argv, '--compare', 2);
  const added = take(argv, '--new', 1);
  if (file !== null && files === null && added === null && onlyPages(argv)) {
    await snapshot(file[0], rtl, argv);
  } else if (files !== null && file === null && !rtl && argv.length === 0) {
    process.exitCode = await compare(files, added?.[0].replace(/^\/+|\/+$/g, ''));
  } else {
    throw new UsageError(USAGE);
  }
} catch (error) {
  const usage = error instanceof UsageError;
  console.error(usage ? error.message : `${SCRIPT}: ${error.message}`);
  process.exitCode = usage ? 2 : 1;
}
