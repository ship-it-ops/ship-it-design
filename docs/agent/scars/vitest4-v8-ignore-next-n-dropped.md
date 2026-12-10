---
type: scar
status: active
created: 2026-12-09
updated: 2026-12-09
summary: Coverage threshold drops after a vitest major bump while tests pass? Old `v8 ignore next N` hints no longer exclude anything; use `/* v8 ignore start */ … /* v8 ignore stop */`
paths: [packages/*/scripts/*, packages/*/vitest.config.ts]
---

# vitest 4+ coverage-v8 silently ignores the counted `/* v8 ignore next N */` hint

## What Happened

Moving the workspace from vitest 3.2.6 to 5.1.2 (Dec 2026 dependabot batch,
`next-release`), all 945 tests still passed but `@ship-it-ui/tokens#test`
failed its 80% branch-coverage threshold (66.66%). The uncovered lines were
the CLI entry block in `packages/tokens/scripts/build-css.ts`, which had
been excluded with `/* v8 ignore next 3 */`. vitest 4+ remaps v8 coverage
through `ast-v8-to-istanbul`, which does not honour the counted `next N`
form, so the exclusion silently stopped applying. The same hint sat on the
CLI blocks in `packages/icons/scripts/build.ts` and `build-icon-data.ts`
(icons has no branch threshold, so it did not fail there).

Fix: replace each with a `/* v8 ignore start -- reason */` …
`/* v8 ignore stop */` pair around the same block, preserving the original
exclusion. `coverage.all` was also removed in vitest 4; every config here
already sets an explicit `coverage.include`, so deleting `all: true` was
behaviour-neutral.

## Tripwire

After a vitest major bump, a coverage threshold fails while every test
passes: grep for `v8 ignore next` before writing tests or touching
thresholds.

## Why It Hurt

Looks like a real coverage regression; the tempting "fixes" (lower the
threshold, add throwaway tests for a CLI `if (import.meta.url …)` block)
are both wrong.

## Don't Do This

- Don't lower a threshold to get past it.
- Don't write new `/* v8 ignore next N */` hints; use `start`/`stop`.

## Related

- [[hoisted-linker-stale-nested-node-modules]]: the other trap from a vitest major bump
