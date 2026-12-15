---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: Writing a Verify or check with grep --include=*.ts or a path glob? zsh stops with 'no matches found' before grep runs, so the check prints nothing useful. Quote the glob ('*.ts') or wrap the command in bash -c
paths: [docs/agent/plans/*]
---

# A plan Verify command with an unquoted glob fails in zsh before the command runs

## What happened

The theme controller plan's cards (2026-12-15) used checks such as `grep -rlE "…" packages/ui/src/theme --include=*.ts | grep -v test | wc -l → prints 0`. In this repository's shell (zsh, which treats an unmatched glob as an error), `--include=*.ts` was expanded by the shell, matched nothing in the current folder, and zsh stopped with "no matches found" before `grep` ran. The pipeline still printed `0`, so the check looked passed while it had checked nothing. Builders and the executor ran these commands under `bash -c` instead.

## What to do

- Quote every glob a command passes to a tool: `--include='*.ts'`, `'packages/*/src'`. A quoted glob reaches the tool unchanged in both shells.
- Or write the command as `bash -c '…'`.
- A check that ends in `| wc -l → prints 0` passes when the left side fails: make sure the left side can find what it looks for (run it once with something planted, as the cards' "break it and see it fail" asks).

## Tripwire

A `Verify` line containing `*` outside quotes, especially `--include=*.…` or `apps/*/…`.
