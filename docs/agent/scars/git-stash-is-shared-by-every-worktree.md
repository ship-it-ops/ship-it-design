---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-11
summary: 'About to tell an agent in a worktree to "stash, run, restore"? The stash stack is shared with the main checkout and every other worktree: a pop can apply someone else''s work. Have it write tests first, or set changes as…'
paths: [.husky/pre-commit]
---

# git stash has one stack for every worktree of a repository

## What Happened

On 2026-12-11 the plan [[component-behaviour-additions]] told every task agent
to show its new tests failing by "stash your change, run, restore". Task agents
run in linked worktrees, several at once. A reviewer checked it in a scratch
repository: `refs/stash` is one stack for the whole repository, so a stash made
in one worktree shows in every other and in the main checkout. Two things go
wrong:

- pops interleave across worktrees, so an agent can apply another task's change
  and lose its own;
- a `git stash` that saves nothing prints "No local changes to save", and the
  `git stash pop` that follows takes whatever is on top. At the time the
  maintainer's checkout held two entries (`WIP on main` and a lint-staged
  backup); a pop in a throwaway worktree would have applied one and dropped it
  from their list.

It was caught in review, before any agent ran.

The repository's own pre-commit hook (husky, lint-staged) also uses the stack:
it makes a backup entry and drops it by hash when it finishes. That is why a
stale `lint-staged automatic backup` entry can be seen there. Leave it alone.

## Tripwire

A plan, a briefing or a habit that has an agent in a worktree run `git stash`,
`git stash pop` or `git stash drop`.

## What To Do Instead

- To show a test fails without the change: write the tests first, run them
  against the unchanged code, record the failure, then implement. A test for a
  new module fails on its import, and that is enough.
- To set a change aside afterwards: `git diff -- <files> > "$TMPDIR/<task>.patch"`,
  `git checkout -- <files>`, run, then `git apply` the patch.
- To check a single mutation: edit, run the one test file, `git checkout -- <file>`.

## Related

- [[component-behaviour-additions]]: the plan whose conventions now forbid it
