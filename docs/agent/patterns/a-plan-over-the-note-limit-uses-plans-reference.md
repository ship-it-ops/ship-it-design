---
type: pattern
status: active
created: 2026-12-15
updated: 2026-12-15
summary: Plan file over 256 KB (the notes index refuses it)? Move the longest cards' Do text, word for word, to docs/agent/plans-reference/<plan-slug>/T<n>.md and leave a pointer in the card; the builder's brief names the file
paths: [docs/agent/plans/*]
---

# A plan over the 256 KB note limit keeps its cards and moves the longest instructions to plans-reference

## The situation

The notes tool indexes a note only up to 256 KB. The plan for the boards and Markdown packages reached 383 KB after its review, and `index` refused it, so later sessions would not have found it.

## What was done

The full instructions of the five longest task cards (T7, T10, T11, T13, T15) were moved word for word into `docs/agent/plans-reference/boards-and-markdown-packages/T<n>.md`. Each card keeps its `Files`, `Covers`, `Verify` and a `Do` that says where the full text is. The plan linter and the plan reader still see fifteen cards, and a builder's brief tells it to read the reference file first.

## Rules that kept it safe

- Move text, do not summarise it: the card and the file must not be two versions of one instruction.
- A correction made during the build goes into the reference file and is committed like a plan correction.
- Keep `Verify` in the card: the executor runs it from the plan reader's output.

## Why not split the plan

The two packages share tasks (the docs site, the test app, the installation page), and one plan gave one approval and one review. Splitting would have doubled both for no gain.
