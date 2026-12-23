---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-11
summary: Checking apps/docs-site/.generated/ (docgen.json, examples.ts) after `turbo run build`? If the build came from cache those files are stale. Run `pnpm --filter docs-site run generate` first.
paths: [apps/docs-site/scripts/build-docgen.ts, turbo.json]
---

# A cached docs build does not regenerate the props tables or the example registry

## What Happened

The docs site builds its props tables and example registry into
`apps/docs-site/.generated/` (`docgen.json`, `examples.ts`) in a `prebuild`
script (`pnpm run generate`). `turbo.json` lists `dist/**`, `.next/**` and
`out/**` as the build's outputs, not `.generated/`. So when
`pnpm exec turbo run build --filter=docs-site` is a cache hit, turbo restores
the site but the files under `.generated/` stay as the last real build in this
checkout left them.

Found on 2026-12-11 while accepting a task of [[component-behaviour-additions]].
The task's check was `node -e "…require('./apps/docs-site/.generated/docgen.json')…"`
for a `ToastProvider` entry. The task agent had built in its own worktree, so
on the main checkout the build was a cache hit and the check failed against a
stale file, although the change was right.

## Tripwire

A check that reads `apps/docs-site/.generated/docgen.json` or `examples.ts`
straight after a turbo build, on a checkout other than the one that last built
for real.

## Why It Hurt

A correct task looked wrong for a few minutes. The reverse is worse: a stale
file that happens to hold the entry would pass a check the change had broken.

## What To Do Instead

Run `pnpm --filter docs-site run generate` before reading anything under
`.generated/`, or force the build (`turbo run build --filter=docs-site --force`).

Two components had no entry at all until this plan, for a related reason:
react-docgen-typescript named the high-level `Select` after the first component
in its file (`SelectTrigger`), and skipped `ToastProvider` because its only prop
was filtered out. An explicit `displayName` and an exported props interface
fixed them; look in `docgen.json` when a props table renders empty.
