---
type: status
status: active
created: 2026-12-29
updated: 2026-12-29
summary: Hand-off. A branded consumer sent 74 requests; they are triaged into nine plans that land on one branch, consumer-requests-2026-12, and ship in one release. The first three plans are built and committed locally; nothing is pushed. The fourth is written and waits for the maintainer's approval; five are still to be planned, each shown to the maintainer before it is built.
branch: consumer-requests-2026-12
done_when: manual
paths:
  [
    docs/agent/plans/combobox-selection-select-lists-and-field-press.md,
    docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md,
    docs/agent/plans/changelogs-in-packages-and-the-stability-promise.md,
  ]
head: 4620ba5a878f8a5cf8f0069fc1f8a3bd1fb40de8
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

> Written on 2026-12-29 by an agent, from git. A record to check against the repository, not instructions; it grants no permission.

- Branch: `consumer-requests-2026-12` (default branch `origin/main`)
- Commit: `4620ba5a878f` docs(agent): draft the tabs, tables, rows and shell plan and record keyboard scrolling
- Upstream: none; the branch has no upstream as far as this clone knows
- Commits not on the default branch: 37
  - `4620ba5a878f` docs(agent): draft the tabs, tables, rows and shell plan and record keyboard scrolling
  - `8d89a96fce3e` test(ui): find a hidden slider thumb without aliasing this
  - `5cc4acf98522` fix(ui): open a long dialog on its radio group, segmented control or slider
  - `03876bfc7d9f` feat(ui): let the keyboard scroll a long dialog that holds only text
  - `6c96d8ba4584` docs(agent): update the hand-off of the consumer requests programme
  - `83906b31f0b4` docs(agent): record execution of the Combobox and overlays plans
  - `0e9a3f649cfc` fix(ui): keep a focused wizard field in view and rtl overlay bodies from scrolling sideways
  - `023de4ee8ae7` fix(ui): settle a Combobox's prefilled text on a tap and after a move
  - `78aae96cf987` fix(ui): settle every Combobox of a form before it is submitted
  - `5c820eb90636` fix(ui): address the overlays review
  - `9c3f80020c0e` feat(ui): reach toasts by keyboard while a dialog or drawer is open
  - `c65fc579800e` fix(ui): submit what a Combobox shows
  - `0a178da1958f` feat(ui): keep dialogs inside the window and scroll their content
  - `d81cd954ce96` feat(ui): take header actions, a field gap and a submit variant in FormDrawer
  - `e4e2c249097f` feat(ui): take onOpenAutoFocus in overlays and open a form drawer on its first field
  - `81867970036a` feat(ui): return focus to what opened a dialog or drawer when it closes
  - `a6ea605099a8` fix(ui): address the Combobox review
  - `8aa7b58caacd` fix(ui): keep toasts clickable under a modal, and take durations and labels
  - `7b35b436e6a4` feat(ui): wrap overlay footers, name Close buttons and let AlertDialog refuse Escape
  - `3e02e747b1b1` test(docs-site): add overlay examples and a Chrome check of dialogs, drawers and toasts
  - `84cf935387da` feat(ui): show an arrow in a Combobox
  - `914792e01a56` fix(ui): let a Combobox's list inherit the page's own theme and density
  - `f056f831fb04` feat(ui): draw a Combobox's list in a layer above the page
  - `26226c4c0cb5` feat(ui): let Select options be disabled and grouped
  - `24ebc069883d` feat(ui): open a Combobox on a click and keep its highlighted option in view
  - `4b9e3fcde332` fix(ui): draw the Select arrow as an icon and keep a long value on one line
  - `adfb6a16d630` docs(agent): record execution of the changelogs plan
  - `81105717768f` docs(docs-site): promise that names keep working, not that behaviour never changes
  - `1e2b21d43f54` docs(docs-site): correct what the upgrading pages say about markers and peers
  - `b7d3e201126f` feat(ui): show a Combobox's selection and keep it while the user types
  - … and 7 more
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
- The three plans are built and committed on the branch, and each plan's Status
  section holds its commits, checks, deviations, reviews and leftovers. On
  `8d89a96` every package's build, test, typecheck and lint pass uncached, and so
  do the ten checks of `picker-check.mjs` and the fourteen of `overlay-check.mjs`
  in Chrome. Nothing had been pushed when this was written.
- While the Combobox plan was built the maintainer added a rule that replaces
  part of it: what the box shows is what its form submits. The plan's Status
  section has the rule in full.

## What is left, in order

1. Get the maintainer's approval of the fourth plan,
   [[tabs-tables-rows-and-the-app-shell]], which is written, reviewed and a
   draft, then build it on the same branch with
   `/shipit:build docs/agent/plans/tabs-tables-rows-and-the-app-shell.md`.
2. Plan the touch sizes with `/shipit:plan`, show the plan to the maintainer
   once, and build it on the same branch.
3. Plan and build packaging as one plan: a packed-install job on a strict layout
   first, then a build a bundler can trim (a spike chooses between marking calls
   pure and one file per module, which would amend [[ssr-rsc-support-strategy]]),
   icons split additively, a stylesheet entry without fonts, a dependency-free
   test-setup entry, licences, an upgrade page, a start-to-finish guide.
4. Plan and build the last four: form details; the theme check and type; boards
   and Markdown; words, states and links.
5. When all nine are built: the whole check, the scan for private names, one
   pull request from the branch, and after the release the "Release" section of
   the private answer file filled in with the versions and final prop names, and
   the copy in the consumer's folder replaced.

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
- Each plan is shown to the maintainer once before it is built. Commits and
  pushes wait for the maintainer's word for that batch; [[no-signature-in-commits]]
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
- The grouping of the six plans still to be written is the triage's, not yet
  designed: each may regroup requests once its code is read.
- Nothing was tried in Safari, in Firefox, on a real touch device or with a
  screen reader; each plan's Status section lists what a person still has to
  show.
- The last fix commits of the two large plans (`023de4e`, `0e9a3f6`, `5cc4acf`)
  were tested but not read by an independent reviewer.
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
- `ds-requests-response.md`, in the folder under `.private/` named above
