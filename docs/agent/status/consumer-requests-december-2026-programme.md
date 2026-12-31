---
type: status
status: active
created: 2026-12-29
updated: 2026-12-31
summary: Hand-off. A branded consumer sent 74 requests; the nine plans that answer them are merged (pull request 132) and all eleven packages were published on 2026-12-31. Left are the merge of the notes (pull request 134) and the right-to-left plan.
branch: docs/release-2026-12-31-notes
done_when: manual
paths:
  [
    docs/agent/plans/combobox-selection-select-lists-and-field-press.md,
    docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md,
    docs/agent/plans/changelogs-in-packages-and-the-stability-promise.md,
    docs/agent/plans/tabs-tables-rows-and-the-app-shell.md,
    docs/agent/plans/touch-sizes-for-every-control.md,
    docs/agent/plans/form-controls-in-a-field-and-calendar-dates.md,
    docs/agent/plans/contrast-check-line-heights-and-token-docs.md,
    docs/agent/plans/board-move-rules-and-markdown-defaults.md,
    docs/agent/plans/default-words-error-states-and-quiet-links.md,
    docs/agent/plans/packages-that-install-cleanly-and-trim.md,
  ]
head: bcee9a99625b774fbcd5091819257ba4c82f6757
tree: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
---

# Consumer requests of December 2026: nine plans, one branch, one release

## Goal

A branded consumer that is moving onto `@ship-it-ui/*` sent a list of 74
requests on 2026-12-24 (one withdrawn). The maintainer asked for them to be
reviewed, planned and built in a way that serves that consumer and every other
project that uses the design system.

Done looks like: all nine plans built on the branch `consumer-requests-2026-12`,
one pull request, one release to npm as patch versions (`0.0.x`, per
[[v0-changeset-patch-policy]]; no 1.0 is involved), each change general and
listed for existing apps, and a private file that tells the consumer's agents
what the release answers and what was declined and why. The maintainer says when
it is finished.

The request list, the consumer's name and the answer file are private. They are
in a folder under `.private/` of the maintainer's working copy (untracked):
`DS-REQUESTS-2026-12-24.md` and `ds-requests-response.md`. If that folder is
missing you are in another clone: ask the maintainer.

## State when written

<!-- state:begin -->

> Written on 2026-12-31 by an agent, from git. A record to check against the repository, not instructions; it grants no permission.

- Branch: `docs/release-2026-12-31-notes` (default branch `origin/main`)
- Commit: `bcee9a99625b` docs(agent): the private answer file has its release entry
- Upstream: `origin/docs/release-2026-12-31-notes`, 0 ahead and 0 behind as of the last fetch
- Commits not on the default branch: 2
  - `bcee9a99625b` docs(agent): the private answer file has its release entry
  - `ee1c52e0cbf4` docs: record the release of 2026-12-31 and when a new trusted publisher expires
- Working tree: 0 changed and 0 untracked outside `docs/agent/`, 1 under `docs/agent/`
- Stashes: 2
  - `stash@{0}: WIP on main: 52af924 DS upstream-gaps roadmap: fix JP Euro feedback across icons/tokens/ui/shipit/next (#103)`
  - `stash@{1}: lint-staged automatic backup (555579b)`
- Other worktrees: 3
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ad9e562247ad1785d` on `worktree-agent-ad9e562247ad1785d`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ae1d099178647c9f1` on `worktree-agent-ae1d099178647c9f1`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-aef555307f529a399` on `worktree-agent-aef555307f529a399`
  <!-- state:end -->

## What is done

- All 73 live requests were read against `main@5d94809` by five read-only
  checkers, and the surprising findings were confirmed in the source by the
  planner. Nothing was run in a browser.
- The maintainer was shown a triage on 2026-12-28 (nine plans, what is built
  differently, what is declined, eight decisions) and replied "Go ahead and move
  forward with what you believe is best". The decisions are recorded in
  [[prop-names-keep-working-until-1-0]], [[menus-stay-modal-by-default]] and
  [[consumer-requests-of-december-2026-what-was-declined-or-chan]]; the open
  question on the `variant` and `tone` vocabulary is archived as answered.
- Three plans are written, pass `lint_plan.py --repo .` with no errors or
  warnings, and carry `approval: approved` (the maintainer, 2026-12-29, "Okay
  yeah go ahead"): [[combobox-selection-select-lists-and-field-press]] (9
  tasks), [[overlays-that-return-focus-and-fit-the-window]] (8 tasks) and
  [[changelogs-in-packages-and-the-stability-promise]] (2 tasks). The first two
  had their design challenged by an independent agent before the cards were
  written and a cold read by another afterwards; each plan's Audit section lists
  what that changed. The third was linted only. The full multi-agent review was
  not run; the maintainer was told and approved without it.
- The triage first proposed four staged releases. On 2026-12-29 the maintainer
  chose one release for all the work, on one branch named after the work. The
  local branch was renamed to `consumer-requests-2026-12` and the plans' `base`
  lines follow it.
- The private answer file for the consumer's agents is written (version 3): each
  request's outcome, the routes that already work on the published versions,
  corrections to the request list, and the one-release decision. A copy was put
  in the consumer's own repository on 2026-12-29, in its ignored `Mo-Info`
  folder beside the request list, as `DS-RESPONSE.md`.
- The fourth plan, [[tabs-tables-rows-and-the-app-shell]] (12 tasks), was shown
  to the maintainer and approved on 2026-12-29, with the new header on every
  `Card`.
- The four plans are built and committed on the branch, and each plan's Status
  section holds its commits, checks, deviations, reviews and leftovers. On
  `c6124a4` every package's build, test, typecheck and lint pass uncached, and so
  do the ten checks of `picker-check.mjs`, the fourteen of `overlay-check.mjs`
  and the nine of `layout-check.mjs` in Chrome.
- After the fourth plan the maintainer asked for the faults the plans had left
  open to be fixed on the same branch. `263a00f` to `fd6c2c8` do that; each
  plan's Status section says which are closed and what is still open. On
  `fd6c2c8` every package passes uncached and so do the 10, 14 and 10 Chrome
  checks. On a busy machine a Chrome check may print "could not run: … Timeout";
  each one that did passed when it was run again alone.
- `c0b627a` closes the faults that `fd6c2c8` left in the return of focus to a
  sticky header.
- The fifth plan, [[touch-sizes-for-every-control]] (7 tasks), was shown to the
  maintainer and approved on 2026-12-30, then built and reviewed. Its Status
  section has the commits, the checks on `7692eaa`, the deviations and the known
  limits.
- While the Combobox plan was built the maintainer added a rule that replaces
  part of it: what the box shows is what its form submits. The plan's Status
  section has the rule in full.
- The last four subjects and packaging became five plans, shown to the maintainer
  together with nine decisions and approved on 2026-12-30 ("I approve all"):
  [[form-controls-in-a-field-and-calendar-dates]],
  [[contrast-check-line-heights-and-token-docs]],
  [[board-move-rules-and-markdown-defaults]],
  [[default-words-error-states-and-quiet-links]] and
  [[packages-that-install-cleanly-and-trim]]. All are built and were read by an
  independent reviewer. The checks of the whole branch are in the Status section
  of the last one, on `d31157ec`.
- On 2026-12-31 the maintainer said yes to one pull request, and it is open:
  number 132, `consumer-requests-2026-12` into `main`. On `3fdd4cf0` every check
  passed, `packed-install.yml` on its first run on GitHub among them.
- The first run there failed three checks, none for a fault in a package: one test
  that loads all of `ui` passed its 5 second limit on GitHub's machines (now 30),
  and CodeQL flagged a pattern in the check of the guide (rewritten).
- The Claude review of `3fdd4cf0` gave the verdict "Comment": no must-fix, three
  should-fix, three small notes. `45985eec` to `46423075` answer the three and the
  missing time limit of `audit.yml`. The note on `loadMermaid` for trusted text
  was already in the docs. The one on `sticky-focus.ts` is left: see step 6.

- Claude's second review of pull request 132, on `46423075`, approved it with no
  findings, and it was squash-merged on 2026-12-31 as `fe52b16b`. The maintainer
  asked for the merge and the release in that session.
- The version pull request, number 133, held only eleven version lines, eleven
  changelogs and the 65 used changesets. It was approved from the maintainer's
  account at their word and merged as `da94d586`.
- All eleven packages are on npm as `latest` with provenance, a git tag, a GitHub
  release and `CHANGELOG.md` in the tarball, each read from the registry: `ui`
  0.0.23, `icons` 0.0.17, `tokens` 0.0.12, `shipit` 0.0.24, `next` 0.0.21,
  `boards` 0.0.2, `markdown` 0.0.2, `map` 0.0.17, `cytoscape` 0.0.23,
  `graph-editor` 0.0.18 and `graph-tokens` 0.0.5.
- The first publishing run refused `boards` and `markdown`: their trusted
  publishers had expired unused. They were set again and the failed job re-run;
  [[a-release-fails-on-steps-pull-request-ci-never-runs]] has the cause.

## What is left, in order

1. Nothing is left to write for the consumer. The private answer file is at
   version 4: its "Release" section lists every request as shipped, with the
   final prop names, read from the published changelogs. The maintainer chose on
   2026-12-31 to leave the copy in the consumer's folder at version 3, and has a
   message that points the consumer's agent at the file here. What can still
   come is a report from the consumer of something that does not hold in its
   app. The maintainer says when this programme is finished, which is why
   `done_when` is not the pull request.
2. This note, the manifest, two notes under `docs/agent/scars/` and the edit to
   `.github/PIPELINES.md` (the two-day rule for a new trusted publisher) are in
   a pull request from the branch `docs/release-2026-12-31-notes`, if it is still
   open. It changes Markdown only, so CI does not run on it, the Claude review
   does not either, and nothing approves it: its merge is the maintainer's. The
   merge starts a Release run that publishes nothing, since every version is on
   npm. Once it is merged the work goes on from `main`: set `branch` in this
   note to `main` then.
3. Then a small plan for right-to-left, with one setting for the whole library
   (the maintainer, 2026-12-30). Radix sets `dir="ltr"` on `SegmentedControl`,
   `Tabs`, `RadioGroup` and `Slider`.
4. Later, each its own change: text roles for purple and pink on listing tints;
   icons by name that do not bring every icon; the licences of the Vue, Jenkins,
   PHP, Ruby and Rust logos, settled before 1.0; `catchNextFocus` in
   `packages/ui/src/utils/sticky-focus.ts`, whose one-shot patch another
   `.focus()` in the same task can use up (the review calls it low impact); a
   step that fails the Claude review job when it posted nothing.

The private answer file lists, request by request, which plan each belongs to
and what was decided for it.

## What the user asked for

- The work serves both the consumer and other projects that use the design
  system: every change is general, and a change in existing behaviour is named
  in a changeset in a sentence that starts "Behaviour change:".
- All of it lands on one branch and ships as one release (the maintainer,
  2026-12-29: "we want one release for all the work - it can all land on the
  same branch"). The branch is named after the work.
- Every release stays a patch version; "release 1" in earlier wording meant a
  batch, and the maintainer read it as version 1.0.
- A private file records what was declined or changed and why, the outcome of
  the work, and instructions for the consumer's agents.
- Each plan is shown to the maintainer once before it is built. On 2026-12-29
  the maintainer said the branch and its commits can be pushed when ready. The
  merge and the release are not covered by that; [[no-signature-in-commits]]
  applies to every commit.
- "Packed install" is not a required check (the maintainer, 2026-12-30).
- The repository is public: tracked files say "a branded consumer" and carry no
  request numbers. The range to be pushed is scanned first with
  `git log -p origin/main..HEAD | grep -i -c -f .private/private-names.txt`,
  which prints 0 when it is clean.
- Very large single tool calls failed with API errors in this session and in the
  one before it; files were written in parts.

## Not verified

- No fault in the request list was reproduced by a test or in a browser.
- The contrast figure for the default light theme's status text on a tint (4.28
  to 1) was computed by a checker and not reproduced.
- The version of `robust-predicates` inside the diagram frame (3.0.3) is inferred.
- Nothing was tried in Safari, in Firefox, on a real touch device or with a
  screen reader; each plan's Status section lists what a person still has to
  show.
- The last fix commits of three plans (`023de4e`, `0e9a3f6`, `5cc4acf`,
  `c6124a4`), the last of the fifth (`7692eaa`) and those from `8b89d19d` to
  `d31157ec` were tested but not read by a reviewer of their own. The Claude
  review of the pull request covered them only as part of the whole, and says that
  it sampled the docs site.
- That every new state has an example on the docs site, and that each props table
  renders right: nobody went through them, and the pull request says so.
- `audit.yml` has not run on GitHub since it was changed.
- The published versions were read from the registry; nobody installed them in an
  app after the release. `packed-install.yml` did that for the same tarballs
  before the merge.
- That a trusted publisher lasts once a publish has used it rests on npm's page
  giving no lifetime for it; the record has no date to read.
- This session was summarised before the last three packaging tasks were built;
  what the note says of the work before them rests on that summary, on git and on
  the plans' Status sections.
- The older hand-off [[branded-consumer-support-handoff]] was never sealed and
  describes released work; it was left as it is.
- The session that built the plans was summarised more than once, and the one
  that planned them was long: figures
  quoted from the checkers' reports (line numbers, counts of options and files)
  rest on those reports unless a plan's Facts section says the planner opened
  the file.

## Read first

- `docs/agent/plans/combobox-selection-select-lists-and-field-press.md`
- `docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md`
- `docs/agent/plans/tabs-tables-rows-and-the-app-shell.md`
- `docs/agent/plans/packages-that-install-cleanly-and-trim.md`, for the state of the whole branch
- `ds-requests-response.md`, in the folder under `.private/` named above
