---
type: scar
status: active
created: 2027-01-01
updated: 2027-01-01
summary: Comparing two docs builds, or seeing the graph editor unfitted? Turbo keeps one cache for every checkout of this repository, so a build made elsewhere is replayed. Build both sides with --force in one clean checkout.
paths: [apps/docs-site/scripts/geometry-snapshot.mjs]
---

# A docs build replayed from the shared build cache can differ from one made fresh

## What Happened

On 2027-01-01 the before-and-after geometry comparison of the right-to-left plan
([right-to-left-with-one-setting](../plans/right-to-left-with-one-setting.md))
reported 214 differences, all on the graph editor page: on the branch the canvas
sat at 100% where the base had it zoomed to fit. Two snapshots of each build
agreed with themselves, so it looked like a regression, and a bisect over the
branch's commits found every one of them fitted, then the last one not.

The cause was not in the commits. Turbo keeps one cache, under `.turbo/cache` of
the main checkout, for every worktree of this repository. The branch head had
first been built in the main checkout, and the second checkout replayed that
build from the cache. A docs build made in the main checkout draws the graph
editor unfitted at any commit (seen at a commit that held almost none of the
work); the same commit built with `--force` in a clean checkout is fitted. Why
the main checkout's build differs was not found; its `apps/docs-site/.next`
cache is a guess.

With both sides built fresh in one clean checkout the comparison printed
`0 differences`.

## Tripwire

A comparison of two docs builds that shows a whole page at another zoom or
size; a bisect whose answer is a commit that changes no product code; a turbo
line `FULL TURBO` on a build you expected to run.

## Why It Hurt

About half an hour of bisecting, with eight docs builds, for a difference that
was in the build and not in the code. A replayed build is silent: the command
exits 0 and the output is there.

## What To Do Instead

- For a comparison, build both sides in the same clean checkout with
  `pnpm exec turbo run build --filter=docs-site --force`.
- To tell a real regression from this, build the suspect commit with `--force`
  in a clean checkout and look again before bisecting.
- A page is named in the comparison's output: open it in both builds and read
  the value that differs (here, the `transform` of `.react-flow__viewport`).

## Related

- [docs-props-data-is-stale-after-a-cached-build](docs-props-data-is-stale-after-a-cached-build.md): another thing a cached docs build gets wrong
- [docs-site-stale-ui-dist](docs-site-stale-ui-dist.md)
