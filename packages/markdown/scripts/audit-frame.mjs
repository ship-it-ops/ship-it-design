/**
 * Checks the packages bundled into the Mermaid frame against the npm registry's security
 * advisories. An audit of the lockfile says what is installed; this says what `frame.js` carries.
 *
 *   node scripts/audit-frame.mjs [--build <build.json>]
 *
 * It reads the `packages` of the record `build-frame.mjs` writes, by default the one in this
 * package's `mermaid-frame` folder, and prints one line per advisory: the package with its bundled
 * versions, the severity, the affected range, the title and the link.
 *
 * Exit status: 0 when no package has an advisory, 1 when one has, 2 when it could not check.
 */
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ADVISORIES_URL = 'https://registry.npmjs.org/-/npm/v1/security/advisories/bulk';
const DEFAULT_RECORD = fileURLToPath(new URL('../mermaid-frame/build.json', import.meta.url));
const TIMEOUT_MS = 30_000;

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The packages of the record in `file`, as `{ name: [version] }`. Throws when it lists none. */
function readPackages(file) {
  let record;
  try {
    record = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read the record ${file}; build the package first.`, { cause: error });
  }
  const packages = record?.packages;
  if (!isObject(packages) || Object.keys(packages).length === 0) {
    throw new Error(`the record ${file} lists no packages.`);
  }
  for (const [name, versions] of Object.entries(packages)) {
    if (!Array.isArray(versions) || versions.length === 0) {
      throw new Error(`the record ${file} lists no version of ${name}.`);
    }
  }
  return packages;
}

/** The registry's advisories for `packages`, as `{ name: [advisory] }`; names with none are left out. */
async function fetchAdvisories(packages, fetch) {
  const response = await fetch(ADVISORIES_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(packages),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 200) {
    throw new Error(`the registry answered with status ${response.status}.`);
  }
  const advisories = await response.json();
  if (!isObject(advisories) || !Object.values(advisories).every(Array.isArray)) {
    throw new Error('the registry answered with something that is not an object of advisories.');
  }
  return advisories;
}

/** One line about an advisory. Its text comes from the registry, so line breaks are taken out. */
function advisoryLine(name, versions, advisory) {
  const { severity, vulnerable_versions: affected, title, url } = advisory;
  const line = `${name} ${versions.join(', ')}: ${severity}, affects ${affected}, ${title}, ${url}`;
  return line.replace(/\s+/g, ' ');
}

/** An error's message with those of its causes: `fetch` puts why it failed in the cause. */
function reason(error) {
  if (!(error instanceof Error)) return String(error);
  return error.cause ? `${error.message} (${reason(error.cause)})` : error.message;
}

/** Audits the record in `file` and returns the exit status. A test gives a fake `fetch`. */
export async function auditFrame(
  file,
  { fetch = globalThis.fetch, log = console.log, error: logError = console.error } = {},
) {
  try {
    const packages = readPackages(file);
    const advisories = await fetchAdvisories(packages, fetch);
    const lines = Object.entries(advisories).flatMap(([name, found]) =>
      found.map((advisory) => advisoryLine(name, packages[name] ?? [], advisory)),
    );
    if (lines.length > 0) {
      for (const line of lines) log(line);
      return 1;
    }
    log(`audit-frame: ${Object.keys(packages).length} packages checked, no advisories.`);
    return 0;
  } catch (error) {
    logError(`audit-frame: could not check: ${reason(error)}`);
    return 2;
  }
}

/** The record the command line names. Throws for an option it does not know. */
function recordFromArgs() {
  const { values } = parseArgs({ options: { build: { type: 'string', default: DEFAULT_RECORD } } });
  return values.build;
}

/** Whether node was started with this file, rather than a test importing it. */
function runAsScript() {
  if (process.argv[1] === undefined) return false;
  try {
    return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch {
    return false;
  }
}

if (runAsScript()) {
  try {
    process.exitCode = await auditFrame(recordFromArgs());
  } catch (error) {
    console.error(`audit-frame: ${reason(error)}`);
    process.exitCode = 2;
  }
}
