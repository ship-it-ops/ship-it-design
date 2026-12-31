#!/usr/bin/env node
/**
 * `shipit` CLI entry. Currently ships one command: `build-tokens`.
 *
 * Usage:
 *   shipit build-tokens [--check] [--allow-unverified] [--strict-tints] [--watch] [--cwd <dir>]
 */

import { existsSync, mkdirSync, realpathSync, watch, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { argv, exit } from 'node:process';
import { pathToFileURL } from 'node:url';

import { createJiti } from 'jiti';

import { checkConfig, checkTints, TEXT_MIN, type PairResult } from './check.js';
import type { ShipItConfig } from './config.js';
import { buildSparseOverride } from './emit-sparse.js';

const CONFIG_BASENAMES = ['ship-it.config.ts', 'ship-it.config.mjs', 'ship-it.config.js'];

const findConfig = (cwd: string): string | null => {
  const found = CONFIG_BASENAMES.map((name) => join(cwd, name)).filter(existsSync);
  if (found.length === 0) return null;
  if (found.length > 1) {
    throw new Error(
      `Multiple ship-it config files found in ${cwd}: ${found.map((f) => f.replace(cwd + '/', '')).join(', ')}. Keep only one.`,
    );
  }
  return found[0]!;
};

const loadConfig = async (configPath: string): Promise<ShipItConfig> => {
  // Both caches are disabled so `--watch` mode picks up edits. Without this,
  // jiti hands back the originally-loaded module on every re-import.
  const jiti = createJiti(configPath, {
    interopDefault: true,
    moduleCache: false,
    fsCache: false,
  });
  const mod = (await jiti.import(configPath)) as ShipItConfig | { default: ShipItConfig };
  // Accept both `export default defineConfig(...)` and direct exports.
  return 'default' in mod ? (mod.default as ShipItConfig) : (mod as ShipItConfig);
};

export const USAGE =
  'Usage: shipit build-tokens [--check] [--allow-unverified] [--strict-tints] [--watch] [--cwd <dir>]';

export type ParsedArgs =
  | { check: boolean; allowUnverified: boolean; strictTints: boolean; watch: boolean; cwd: string }
  | { error: string };

/**
 * Reads the command line (without the node and script paths). Anything it
 * does not recognise is an error, so a misspelt or unsupported flag such as
 * `--check` on an older version cannot pass silently.
 */
export const parseArgs = (argv: string[]): ParsedArgs => {
  const [command, ...rest] = argv;
  if (command !== 'build-tokens') {
    return { error: command === undefined ? 'Missing command.' : `Unknown command "${command}".` };
  }
  const parsed = {
    check: false,
    allowUnverified: false,
    strictTints: false,
    watch: false,
    cwd: process.cwd(),
  };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!;
    if (arg === '--check') parsed.check = true;
    else if (arg === '--allow-unverified') parsed.allowUnverified = true;
    else if (arg === '--strict-tints') parsed.strictTints = true;
    else if (arg === '--watch') parsed.watch = true;
    else if (arg === '--cwd') {
      const dir = rest[++i];
      if (dir === undefined || dir.startsWith('--')) return { error: '--cwd needs a directory.' };
      parsed.cwd = resolve(dir);
    } else return { error: `Unknown argument "${arg}".` };
  }
  if (parsed.strictTints && !parsed.check) return { error: '--strict-tints needs --check.' };
  return parsed;
};

export type RunOptions = {
  cwd?: string;
  /** Measure the contrast of the resolved themes; any failing pair makes the code 1. */
  check?: boolean;
  /** With `check`, let pairs whose colours cannot be read pass. */
  allowUnverified?: boolean;
  /** With `check`, make text that is too faint on a tint count towards the code too. */
  strictTints?: boolean;
};
export type RunResult = {
  code: 0 | 1;
  wrote: string | null;
  error?: string;
  /** Problems in the config that did not stop the build. */
  warnings: string[];
  /** With `check`: every measured pair. */
  check?: PairResult[];
  /** With `check`: text on the tints that components draw. Counts only with `strictTints`. */
  tints?: PairResult[];
  /** The config file that was loaded, relative to `cwd`, or null when there was none. */
  configPath: string | null;
};

const checkFails = (results: PairResult[], allowUnverified: boolean): boolean =>
  results.some(
    (result) => result.status === 'fail' || (result.status === 'unverified' && !allowUnverified),
  );

export const runBuildTokens = async ({
  cwd = process.cwd(),
  check = false,
  allowUnverified = false,
  strictTints = false,
}: RunOptions = {}): Promise<RunResult> => {
  try {
    const configAbs = findConfig(cwd);
    const configPath = configAbs ? configAbs.replace(cwd + '/', '') : null;
    const config: ShipItConfig = configAbs ? await loadConfig(configAbs) : {};
    const { css, warnings } = configPath
      ? buildSparseOverride(config, { sourceConfig: configPath })
      : { css: '', warnings: [] };

    // Checked before any early return, so a config that emits nothing is still measured.
    const checked = check ? { check: checkConfig(config), tints: checkTints(config) } : undefined;
    const counted = checked ? [...checked.check, ...(strictTints ? checked.tints : [])] : [];
    const code = checkFails(counted, allowUnverified) ? 1 : 0;

    if (css === '') return { code, wrote: null, warnings, configPath, ...checked };

    const outRel = config.output ?? '.ship-it/tokens.css';
    const outAbs = isAbsolute(outRel) ? outRel : resolve(cwd, outRel);
    mkdirSync(dirname(outAbs), { recursive: true });
    writeFileSync(outAbs, css, 'utf8');
    return { code, wrote: outAbs, warnings, configPath, ...checked };
  } catch (err) {
    return {
      code: 1,
      wrote: null,
      error: err instanceof Error ? err.message : String(err),
      warnings: [],
      configPath: null,
    };
  }
};

const formatRatio = (ratio: number): string => `${ratio.toFixed(2)}:1`;

const unverifiedLine = ({ theme, pair, value }: PairResult): string =>
  `? ${theme}: ${pair} cannot read "${value}"`;

/** One line per failing and unverified pair, with the number of each. */
const pairLines = (results: PairResult[], failLine: (result: PairResult) => string) => ({
  lines: results
    .filter((result) => result.status !== 'pass')
    .map((result) => (result.status === 'fail' ? failLine(result) : unverifiedLine(result))),
  failing: results.filter((result) => result.status === 'fail').length,
  unverified: results.filter((result) => result.status === 'unverified').length,
});

const tintReport = (tints: PairResult[]): string[] => {
  const { lines, failing, unverified } = pairLines(
    tints,
    ({ theme, pair, ratio, min }) => `~ ${theme}: ${pair} ${formatRatio(ratio!)} (below ${min}:1)`,
  );
  return [
    ...lines,
    `tints: ${tints.length} pairs, ${failing} below ${TEXT_MIN}:1, ${unverified} unverified`,
  ];
};

/** The lines `--check` prints: the tints, then the pairs, each closed by its summary. */
const checkReport = (results: PairResult[], tints?: PairResult[]): string[] => {
  const { lines, failing, unverified } = pairLines(
    results,
    ({ theme, pair, ratio, min }) => `✗ ${theme}: ${pair} ${formatRatio(ratio!)} (needs ${min}:1)`,
  );
  return [
    ...(tints ? tintReport(tints) : []),
    ...lines,
    `contrast: ${results.length} pairs, ${failing} failing, ${unverified} unverified`,
  ];
};

/**
 * The lines one build prints: `err` for stderr (warnings, then any error) and
 * `out` for stdout (what was written, then the `--check` report).
 */
export const report = (result: RunResult): { out: string[]; err: string[] } => {
  const out: string[] = [];
  const err = result.warnings.map((warning) => `! ${warning}`);
  if (result.error) err.push(`✗ ${result.error}`);
  else if (result.wrote) out.push(`✓ wrote ${result.wrote}`);
  else if (result.configPath === null) out.push('· no ship-it.config found — nothing to do');
  else out.push(`· ${result.configPath} sets nothing that needs CSS — nothing written`);
  if (result.check) out.push(...checkReport(result.check, result.tints));
  return { out, err };
};

const main = async (): Promise<void> => {
  const args = parseArgs(argv.slice(2));
  if ('error' in args) {
    console.error(args.error);
    console.error(USAGE);
    exit(1);
  }
  const { cwd, check, allowUnverified, strictTints, watch: watchMode } = args;

  const runOnce = async (): Promise<void> => {
    const result = await runBuildTokens({ cwd, check, allowUnverified, strictTints });
    const { out, err } = report(result);
    for (const line of err) console.error(line);
    for (const line of out) console.log(line);
    if (!watchMode) exit(result.code);
  };

  await runOnce();

  if (watchMode) {
    console.log(`… watching ${cwd} for ship-it.config changes`);
    const watcher = watch(cwd, { persistent: true }, (_event, filename) => {
      if (filename?.startsWith('ship-it.config.')) {
        console.log(`↺ ${filename} changed — rebuilding`);
        void runOnce();
      }
    });
    process.on('SIGINT', () => {
      watcher.close();
      exit(0);
    });
  }
};

// Only run main() when invoked as a binary, not when imported by tests.
// Resolve the symlink because `import.meta.url` is the realpath but
// `process.argv[1]` is the symlink path (e.g., `node_modules/.bin/shipit`).
const isDirectInvocation = (): boolean => {
  if (!process.argv[1]) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
};

if (isDirectInvocation()) {
  void main();
}
