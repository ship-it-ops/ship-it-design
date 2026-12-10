#!/usr/bin/env node
/**
 * `shipit` CLI entry. Currently ships one command: `build-tokens`.
 *
 * Usage:
 *   shipit build-tokens [--check] [--allow-unverified] [--watch] [--cwd <dir>]
 */

import { existsSync, mkdirSync, realpathSync, watch, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { argv, exit } from 'node:process';
import { pathToFileURL } from 'node:url';

import { createJiti } from 'jiti';

import { checkConfig, type PairResult } from './check.js';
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
  'Usage: shipit build-tokens [--check] [--allow-unverified] [--watch] [--cwd <dir>]';

export type ParsedArgs =
  | { check: boolean; allowUnverified: boolean; watch: boolean; cwd: string }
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
  const parsed = { check: false, allowUnverified: false, watch: false, cwd: process.cwd() };
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i]!;
    if (arg === '--check') parsed.check = true;
    else if (arg === '--allow-unverified') parsed.allowUnverified = true;
    else if (arg === '--watch') parsed.watch = true;
    else if (arg === '--cwd') {
      const dir = rest[++i];
      if (dir === undefined || dir.startsWith('--')) return { error: '--cwd needs a directory.' };
      parsed.cwd = resolve(dir);
    } else return { error: `Unknown argument "${arg}".` };
  }
  return parsed;
};

export type RunOptions = {
  cwd?: string;
  /** Measure the contrast of the resolved themes; any failing pair makes the code 1. */
  check?: boolean;
  /** With `check`, let pairs whose colours cannot be read pass. */
  allowUnverified?: boolean;
};
export type RunResult = {
  code: 0 | 1;
  wrote: string | null;
  error?: string;
  /** Problems in the config that did not stop the build. */
  warnings: string[];
  /** With `check`: every measured pair. */
  check?: PairResult[];
};

const checkFails = (results: PairResult[], allowUnverified: boolean): boolean =>
  results.some(
    (result) => result.status === 'fail' || (result.status === 'unverified' && !allowUnverified),
  );

export const runBuildTokens = async ({
  cwd = process.cwd(),
  check = false,
  allowUnverified = false,
}: RunOptions = {}): Promise<RunResult> => {
  try {
    const configPath = findConfig(cwd);
    const config: ShipItConfig = configPath ? await loadConfig(configPath) : {};
    const { css, warnings } = configPath
      ? buildSparseOverride(config, { sourceConfig: configPath.replace(cwd + '/', '') })
      : { css: '', warnings: [] };

    // Checked before any early return, so a config that emits nothing is still measured.
    const results = check ? checkConfig(config) : undefined;
    const code = results && checkFails(results, allowUnverified) ? 1 : 0;
    const checked = results ? { check: results } : {};

    if (css === '') return { code, wrote: null, warnings, ...checked };

    const outRel = config.output ?? '.ship-it/tokens.css';
    const outAbs = isAbsolute(outRel) ? outRel : resolve(cwd, outRel);
    mkdirSync(dirname(outAbs), { recursive: true });
    writeFileSync(outAbs, css, 'utf8');
    return { code, wrote: outAbs, warnings, ...checked };
  } catch (err) {
    return {
      code: 1,
      wrote: null,
      error: err instanceof Error ? err.message : String(err),
      warnings: [],
    };
  }
};

const formatRatio = (ratio: number): string => `${ratio.toFixed(2)}:1`;

/** The lines `--check` prints: each failing and unverified pair, then the summary. */
const checkReport = (results: PairResult[]): string[] => {
  const lines: string[] = [];
  let failing = 0;
  let unverified = 0;
  for (const result of results) {
    if (result.status === 'fail') {
      failing++;
      lines.push(
        `✗ ${result.theme}: ${result.pair} ${formatRatio(result.ratio!)} (needs ${result.min}:1)`,
      );
    } else if (result.status === 'unverified') {
      unverified++;
      lines.push(`? ${result.theme}: ${result.pair} cannot read "${result.value}"`);
    }
  }
  lines.push(`contrast: ${results.length} pairs, ${failing} failing, ${unverified} unverified`);
  return lines;
};

const main = async (): Promise<void> => {
  const args = parseArgs(argv.slice(2));
  if ('error' in args) {
    console.error(args.error);
    console.error(USAGE);
    exit(1);
  }
  const { cwd, check, allowUnverified, watch: watchMode } = args;

  const runOnce = async (): Promise<void> => {
    const result = await runBuildTokens({ cwd, check, allowUnverified });
    for (const warning of result.warnings) console.warn(`! ${warning}`);
    if (result.error) console.error(`✗ ${result.error}`);
    else if (result.wrote) console.log(`✓ wrote ${result.wrote}`);
    else console.log('· no ship-it.config found — nothing to do');
    if (result.check) for (const line of checkReport(result.check)) console.log(line);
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
