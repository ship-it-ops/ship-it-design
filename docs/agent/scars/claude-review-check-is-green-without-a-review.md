---
type: scar
status: active
created: 2026-12-31
updated: 2027-01-02
summary: 'A green "Review with Claude" check does not mean a review was posted: look at the reviews of the pull request. Each push starts a new one (11.58 dollars on a 534-file change), and a re-run can end green without one too.'
paths: [.github/workflows/ci.yml]
---

# The Claude review check is green when no review was posted

## Symptom

On pull request 132 (534 files) the job "Review with Claude" ended in success on
2026-12-31 after 28 turns and 2.28 dollars, with no error and no denied
permission. It had posted no review and no comment. The same job, run again on
the same commit, took 57 turns, 14 minutes and 11.58 dollars, and posted a
review.

## Cause

Not proven. The workflow hides Claude's output, so the log does not say where
the first run stopped. The guess is that the session ended before the step that
submits the review, perhaps while subagents were working. Two causes are ruled
out: the set-up, since the same workflow, model and Claude Code version posted a
review on pull request 123, and size alone, since that one had 904 files. GitHub
does refuse a diff of more than 300 files, which is the first thing the review
skill asks for.

The job passes whenever Claude exits cleanly. Nothing checks that a review
exists.

## What to do

- After the job, look at the reviews of the pull request, not only at the check:
  `gh pr view <number> --json reviews`.
- Running only that job again worked on pull request 132:
  `gh run rerun --job <id>`. It does not always: on pull request 135 (224 files)
  on 2027-01-01 the first run ended in success after 24 turns and 13.91 dollars,
  and the re-run after 41 turns and 4.10 dollars, and neither posted a review. The
  maintainer then switched the job to Opus (`claude_args: --model opus` in
  `ci.yml`) and had that pull request reviewed from a local session with the same
  skill. Whether Opus posts reliably is not yet known: a pull request that
  changes `ci.yml` gets no review itself.
- The job waits for format, lint and the tests, and is skipped when one fails.
- Every push starts a review of its own, so send small fixes in one push.
- The review bot's approval appears to be what meets the rule of one approval on
  `main` here: it approved pull requests 123, 129 and 130. That was not confirmed
  in the settings. A verdict of "Comment" does not count as an approval.

## Not done

A step that fails the job when no review was posted. A pull request that changes
`ci.yml` gets no review itself, so that belongs in one of its own.
