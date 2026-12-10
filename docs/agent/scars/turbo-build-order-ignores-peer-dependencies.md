---
type: scar
status: active
created: 2026-12-10
updated: 2026-12-10
summary: 'A package whose tests or typecheck need another workspace package built must list it in devDependencies too: turbo `^build` follows dependencies and devDependencies, not peers. `ui` tests failed in every fresh checkout…'
paths: [packages/ui/package.json, turbo.json]
---

# Turbo does not build a workspace package you list only as a peer dependency

## What Happened

`@ship-it-ui/ui` listed `@ship-it-ui/tokens` only under `peerDependencies`.
Commit `7e7d2c3` added `packages/ui/src/styles/globals.test.ts`, which imports
`@ship-it-ui/tokens` and compiles the generated `tokens.css`, with a comment
saying turbo's `test` task builds tokens first. It does not: turbo orders
`^build` by `dependencies` and `devDependencies`. In the maintainer's checkout
the tokens `dist` already existed, so everything passed.

On 2026-12-10 a plan was built by task agents in fresh checkouts. Every one
that ran `pnpm exec turbo run test typecheck --filter=@ship-it-ui/ui` hit
`TS2307: Cannot find module '@ship-it-ui/tokens'` and stylesheet compile
failures, and had to build tokens by hand first. The fix (commit `363ae54`)
adds `"@ship-it-ui/tokens": "workspace:*"` to `ui`'s devDependencies.
Verified by deleting `packages/tokens/dist` and `packages/tokens/styles/tokens.css`
and running `ui`'s test and typecheck through turbo: `tokens:build` ran first.

## Tripwire

Adding an import of another workspace package to a package's source or tests?
Check that package's `devDependencies` (or `dependencies`), not only its peers.
`pnpm exec turbo run test --filter=<pkg> --dry=json | grep '<dep>#build'` shows
whether turbo will build it first.

## Why It Hurt

It only fails in a fresh checkout or on a cold CI cache, which is exactly
where nobody is looking. Locally the stale build output hides it.

## Don't Do This

- Don't trust "it passes here" for a test that reads another package's build
  output. Delete that output and run the check through turbo.
- Don't write "turbo builds X first" in a comment without the dry run.

## Related

- [[ci-strict-resolution-masks]]: the sibling trap, an undeclared dependency that local symlinks hide
- [[docs-site-stale-ui-dist]]: stale build output hiding a change
