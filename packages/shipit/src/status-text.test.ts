// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  readSources,
  sourceFiles,
  statusTextMismatches,
  type SourceKind,
  type StatusTextAllowList,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * Words never read a base status role (`text-ok`, `text-warn`, `text-err`,
 * `text-info`): it is held to 3:1, for icons, glyphs and dots. Words read the
 * text role (`text-ok-text`, ...), held to 4.5:1. The scan and what it matches
 * are in `@ship-it-ui/source-guards`; this file says what it reads here.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * Files that may use the base status roles, keyed by path from `src/`. None do:
 * every status colour in this package reaches words, so it reads a text role.
 */
const allowList: StatusTextAllowList = {};

describe('status-coloured text', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('every source file uses the base status roles exactly as its allow-list entry says', () => {
    expect(statusTextMismatches(readSources(srcDir, kinds), allowList)).toEqual([]);
  });
});
