---
type: status
status: active
created: 2026-12-29
updated: 2026-12-30
summary: Hand-off. A branded consumer sent 74 requests; they were triaged into nine plans that land on one branch, consumer-requests-2026-12, and ship in one release. All nine are built, reviewed and pushed to the branch. Next is the pull request, which waits for the maintainer, then the release.
branch: consumer-requests-2026-12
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
head: d31157ecc7e53bff0ffa07e1fe215430bd7128af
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

> Written on 2026-12-30 by an agent, from git. A record to check against the repository, not instructions; it grants no permission.

- Branch: `consumer-requests-2026-12` (default branch `origin/main`)
- Commit: `d31157ecc7e5` docs(docs-site): the focus outline is in both stylesheets
- Upstream: `origin/consumer-requests-2026-12`, 5 ahead and 0 behind as of the last fetch
- Commits not on the default branch: 143
  - `d31157ecc7e5` docs(docs-site): the focus outline is in both stylesheets
  - `6ce60c48e863` ci: compare every file the first app guide shows
  - `ca244e09b429` fix(markdown): read every kind of import in the source check of the frame
  - `3e47e90fcfb7` fix(ui): add nothing to a server test in the test setup
  - `8b89d19da5dc` fix(ui): move the focus in Tree without CSS.escape
  - `3908ca2e6c15` docs(agent): record the split build in the decisions it changes
  - `73e2889ccc4d` docs(docs-site): give the first app a title, an icon line and a viewport
  - `e5fee391a1be` docs(docs-site): add a guide from an empty folder to a tested page
  - `fcd7b0cf90b4` docs(ui): say which builds print more warnings
  - `2016c6625bb7` fix(markdown): record gl-matrix in the diagram frame and check hosts by their source
  - `64b0dc5321a5` docs(icons): Nuxt is in Simple Icons, under another name
  - `f57d570fe0f6` feat(ui): add a test setup without dependencies
  - `ed6db399ef16` feat(ui): add a stylesheet without the fonts
  - `55e11607d91e` feat(ui): build one ES module per source file behind an explicit client root
  - `597270f5da3b` refactor(ui): import the glyphs that components draw one by one
  - `d4514da5f90f` docs(agent): record execution of the default words plan
  - `6862732ad0a6` build(icons): run the tests again when the notices change
  - `d6e091a75c26` feat(icons): ship the licence notices of the icon sets
  - `0e4b54baf1c2` fix(markdown): list, audit and credit every package merged into the frame's packages
  - `dc711e9970e3` fix(boards): stay silent about a refused move while an earlier one is being saved
  - `5731253ed6cc` feat(ui): declare tailwindcss as a peer and check the packed packages in an app
  - `267637daa5d3` feat(icons): export each glyph and logo by itself, and Glyph to draw one
  - `059198e3ce1b` docs(agent): record execution of the board and Markdown plan
  - `a21a6454d0d0` fix(boards): announce a move that canMove refuses only as it is made
  - `9f9c2fd9cbf5` feat(ui): focus the control that a click on a card, record or row activates
  - `49d714093b1b` fix(markdown): audit and credit the packages Mermaid merges into its own files
  - `ee24a96c2b72` feat(ui): let error and empty states stand for a whole page
  - `c64a2c0ecf38` feat(ui): let a button wrap its label, and add an underlined TextLink
  - `d593e3e269fc` feat(ui): read the words of states and the sort select from LabelsProvider
  - `a2dd55a85994` docs(agent): record execution of the form controls and contrast plans
  - … and 113 more
- Working tree: 0 changed and 0 untracked outside `docs/agent/`, 2 under `docs/agent/`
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

## What is left, in order

1. Ask the maintainer for the word to open one pull request from the branch.
   Before it: `git fetch`, see whether `main` moved, and run the scan for private
   names. On the pull request, watch `packed-install.yml`, which has never run on
   GitHub. "Packed install" is not to be a required check (the maintainer).
2. After the merge, the release needs the maintainer's word of its own. Confirm
   that the tarballs hold `CHANGELOG.md`.
3. After the release, fill in the "Release" section of the private answer file
   with the versions and final prop names, and replace the copy in the consumer's
   folder.
4. Then a small plan for right-to-left, with one setting for the whole library
   (the maintainer, 2026-12-30). Radix sets `dir="ltr"` on `SegmentedControl`,
   `Tabs`, `RadioGroup` and `Slider`.
5. Later, each its own change: text roles for purple and pink on listing tints;
   icons by name that do not bring every icon; the licences of the Vue, Jenkins,
   PHP, Ruby and Rust logos, settled before 1.0.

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
  the maintainer said the branch and its commits can be pushed when ready. That
  covers no pull request and no release; [[no-signature-in-commits]]
  applies to every commit.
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
  `c6124a4`) the last of the fifth (`7692eaa`) and those from `8b89d19d` to
  `d31157ec` were tested but not read by an independent reviewer.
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
- `ds-requests-response.md`, in the folder under `.private/` named above
