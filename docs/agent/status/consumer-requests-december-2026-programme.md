---
type: status
status: active
created: 2026-12-29
updated: 2026-12-30
summary: Hand-off. A branded consumer sent 74 requests; they are triaged into nine plans that land on one branch, consumer-requests-2026-12, and ship in one release. Five plans and a batch of follow-up fixes are built and pushed to the branch, with no pull request. Next is the plan for packaging; the plans still to be written are each shown to the maintainer before they are built.
branch: consumer-requests-2026-12
done_when: manual
paths:
  [
    docs/agent/plans/combobox-selection-select-lists-and-field-press.md,
    docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md,
    docs/agent/plans/changelogs-in-packages-and-the-stability-promise.md,
    docs/agent/plans/tabs-tables-rows-and-the-app-shell.md,
    docs/agent/plans/touch-sizes-for-every-control.md,
  ]
head: 7692eaa598b64eeb4dae6d7e938a8af2992c1721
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
- Commit: `7692eaa598b6` fix(ui): keep the tap area of a tab out of the way of a caller's selectors
- Upstream: `origin/consumer-requests-2026-12`, 0 ahead and 0 behind as of the last fetch
- Commits not on the default branch: 83
  - `7692eaa598b6` fix(ui): keep the tap area of a tab out of the way of a caller's selectors
  - `a35e320188b4` fix(ui): keep tap areas behind a control's content and out of a caller's way
  - `125e217bc90a` docs(docs-site): say which controls follow touch density and which do not
  - `2c6ce76a5b96` feat(ui): let a finger reach close, dismiss, reveal, remove and menu buttons
  - `ce48fc92d0a8` fix(ui): keep the tap area of the last sort button inside a flush table
  - `31e8ad0522b1` feat(ui): give a table's sort buttons and checkboxes touch sizes
  - `04c873312edb` fix(ui): widen the tap area of short tabs without moving their labels
  - `97ae71f6d5e4` feat(ui): give tabs, navigation, segments, menus and back links a touch size
  - `be01bc638ab7` feat(ui): let switches, checkboxes and radios take a press just outside them
  - `1f399012caeb` feat(ui): give comboboxes, date pickers and the search field touch sizes and a size prop
  - `dbdecdb9364e` feat(tokens): add tap size tokens and a Chrome check that taps every control
  - `32eee290b2c6` docs(agent): list the CSS snapshot among the files of the first touch task
  - `b7547ad06cb2` docs(agent): name the limits the touch page has to list
  - `b39cfca87247` docs(agent): give the first touch task its values and names
  - `8160bdc0798c` docs(agent): plan touch sizes for the controls that have none
  - `c0b627a7df9a` fix(ui): keep the page still for whichever trigger Radix gives focus back to
  - `098804fb16c4` docs(agent): update the hand-off of the consumer requests programme
  - `8a1ef3b017d4` docs(agent): record which follow-ups of the four plans are closed
  - `fd6c2c8133e0` fix(ui): return focus to a sticky header without ending a scroll the application started
  - `6277af4f5cd0` fix(ui): keep a Combobox quiet while disabled or composing, and its highlight on its option
  - `07c9055f63b0` docs: say that every changeset is a patch while the packages are at 0.0.x
  - `d84c2c0a8878` docs(docs-site): correct the layer of the Combobox list and what goNext does on the last step
  - `0657d6d03b6b` fix(ui): keep a long meta text inside a record row that wraps
  - `50ea1993e0ae` fix(ui): draw the badge of a horizontal nav bar item that has children
  - `263a00fc9a00` fix(ui): keep the page still when focus returns to a sticky header, and return it from every overlay
  - `698217351e6f` docs(agent): update the hand-off of the consumer requests programme
  - `0f63ecffef7a` docs(agent): record execution of the tabs, tables, rows and shell plan
  - `c6124a4b1b6f` fix(ui): keep only the height of a scrolling strip of tabs, so that it still narrows in a row
  - `dc93d3d17d92` test(ui): catch a lost scroll box position, wrapped card actions and a hovered tab
  - `07bd5666fd2b` fix(ui): keep a scrolling strip of tabs at its height in a box of limited height
  - … and 53 more
- Working tree: 0 changed and 0 untracked outside `docs/agent/`, 3 under `docs/agent/`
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

## What is left, in order

1. Plan packaging with `/shipit:plan` as one plan, show it to the maintainer
   once, and build it on the same branch: a packed-install job on a strict layout
   first, then a build a bundler can trim (a spike chooses between marking calls
   pure and one file per module, which would amend [[ssr-rsc-support-strategy]]),
   icons split additively, a stylesheet entry without fonts, a dependency-free
   test-setup entry, licences, an upgrade page, a start-to-finish guide.
2. Plan and build the last four, together or apart: form details; the theme check and type;
   boards and Markdown; words, states and links.
3. Put one question to the maintainer with a proposal: right-to-left. Radix sets
   `dir="ltr"` on `SegmentedControl`, `Tabs`, `RadioGroup` and `Slider`, so it
   needs one answer for the whole library.
4. When all nine are built: the whole check, the scan for private names, one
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
- The grouping of the plans still to be written is the triage's, not yet
  designed: each may regroup requests once its code is read.
- Nothing was tried in Safari, in Firefox, on a real touch device or with a
  screen reader; each plan's Status section lists what a person still has to
  show.
- The last fix commits of three plans (`023de4e`, `0e9a3f6`, `5cc4acf`,
  `c6124a4`) and the last of the fifth (`7692eaa`) were tested but not read by an independent reviewer.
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
