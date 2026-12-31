/**
 * Layout check: confirms, in Chrome, the layouts jsdom cannot see, such as a card's header in a
 * narrow box or a column of links that fills its place in a grid. Each check is a module in
 * `layout-checks/`, and every module there is run: to add a check, add a file.
 *
 * It needs a docs build (`pnpm exec turbo run build --filter=docs-site`, which writes
 * `apps/docs-site/out`) and Google Chrome installed locally. It is run by hand, from the
 * repository root:
 *
 *   node apps/docs-site/scripts/layout-check.mjs [--only <check>[,<check>]]
 *
 * It prints one line per check, sorted by name: `ok <check>`; `FAIL <check> <what it measured>`;
 * or `FAIL <check> (could not run: <reason>)` when the check broke before it could measure. Exit
 * status: 0 when every check it ran passes, 1 when one fails, a module is not a check or the docs
 * are not built, 2 on a usage error.
 *
 * A check module exports its `name` and an async `run(page, helpers)`, which returns when the
 * check passes and calls `helpers.fail(<what it measured>)` when it does not. The helpers are in
 * `page-checks.mjs`.
 */
import { readdir } from 'node:fs/promises';

import { runPageChecks } from './page-checks.mjs';

const FOLDER = new URL('./layout-checks/', import.meta.url);

/** Every module in the folder, sorted by the name of its check. */
async function loadChecks() {
  const files = (await readdir(FOLDER)).filter((file) => file.endsWith('.mjs'));
  const checks = await Promise.all(
    files.map(async (file) => {
      const check = await import(new URL(file, FOLDER));
      if (typeof check.name !== 'string' || typeof check.run !== 'function') {
        throw new Error(`layout-checks/${file} must export a \`name\` and a \`run\` function`);
      }
      return check;
    }),
  );
  return checks.sort((a, b) => a.name.localeCompare(b.name));
}

try {
  await runPageChecks('layout-check', await loadChecks());
} catch (error) {
  console.error(`layout-check: ${error.message}`);
  process.exitCode = 1;
}
