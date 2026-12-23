// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACCENT_FOCUS_BORDER_RULE,
  ACCENT_TEXT_RULES,
  accentOffenders,
  readSources,
  sourceFiles,
  type AccentRule,
  type SourceKind,
} from '@ship-it-ui/source-guards';
import { describe, expect, it } from 'vitest';

/**
 * The accent is for marks. Text set in the accent colour uses `text-accent-text`
 * (one step stronger, so it stays readable on any surface), and a text field
 * shows focus with a `focus-ring` border, so a brand's focus colour reaches it.
 * The scan and what it matches are in `@ship-it-ui/source-guards`; this file
 * says what it reads here.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

/** Class strings sit in plain modules as well as in components. */
const kinds: readonly SourceKind[] = ['ts', 'tsx'];

/**
 * Both halves of the rule in one scan. `packages/ui` runs the text rules from
 * `styles/accent-text.test.ts` and the focus border from `styles/globals.test.ts`.
 * No file here is exempt, so there is no allow-list.
 */
const rules: readonly AccentRule[] = [...ACCENT_TEXT_RULES, ACCENT_FOCUS_BORDER_RULE];

describe('accent usage', () => {
  it('finds source files to scan', () => {
    expect(sourceFiles(srcDir, kinds).length).toBeGreaterThan(10);
  });

  it('has no accent-coloured text and no accent focus border in packages/shipit/src', () => {
    expect(accentOffenders(readSources(srcDir, kinds), rules)).toEqual([]);
  });
});
