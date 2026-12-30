---
type: status
status: active
created: 2026-12-29
updated: 2026-12-29
summary: Hand-off. A branded consumer sent 74 requests; they are triaged into nine plans that land on one branch, consumer-requests-2026-12, and ship in one release. Four plans and a batch of follow-up fixes are built and pushed to the branch, with no pull request. Next is the plan for touch sizes; five are still to be planned, each shown to the maintainer before it is built.
branch: consumer-requests-2026-12
done_when: manual
paths:
  [
    docs/agent/plans/combobox-selection-select-lists-and-field-press.md,
    docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md,
    docs/agent/plans/changelogs-in-packages-and-the-stability-promise.md,
    docs/agent/plans/tabs-tables-rows-and-the-app-shell.md,
  ]
head: 8a1ef3b017d45506036ab10f3ac91a4b8e5bc219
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
- Commit: `8a1ef3b017d4` docs(agent): record which follow-ups of the four plans are closed
- Upstream: `origin/consumer-requests-2026-12`, 8 ahead and 0 behind as of the last fetch
- Commits not on the default branch: 66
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
  - `d104d36983c8` fix(ui): close the AppShell drawer for a path that follows a moment without one
  - `f62a868bac24` feat(ui): add size, flush edges, sort sensitivity and a quiet sort mark to data tables
  - `0243b8375345` feat(ui): let data table rows open something without a link
  - `40893d7401b9` feat(ui): let a data table place its own sort select
  - `a8810f32cf6d` fix(ui): keep hidden labels inside the scroll boxes that hold them
  - `adc90021307c` feat(ui): space strips with a variable, fill a section nav's column and align pages
  - `15a47bc560c6` fix(ui): let a card's header wrap and its title break a long word
  - `1abb72aebc53` feat(ui): let badges truncate and records wrap their status and actions
  - `2c37fadbe885` feat(ui): let a data table scroll sideways in its own box
  - `a906606cb032` docs(agent): correct the plan, T3 keeps an application's own padding on a folding section nav
  - `9fb03562ac6a` feat(ui): let horizontal tabs scroll, with the active tab in view
  - `09828ecde92f` feat(ui): let AppShell choose its breakpoint and close its drawer when the window widens
  - `0740b438e84e` test(docs-site): add a Chrome check of layouts, failing on the card title and section nav
  - `21decadb8392` fix(ui): draw no navigation badge for an empty value, and let icon slots grow
  - `3f10960847f3` docs(agent): approve the tabs, tables, rows and shell plan
  - `0c988f542efa` docs(agent): update the hand-off of the consumer requests programme
  - `4620ba5a878f` docs(agent): draft the tabs, tables, rows and shell plan and record keyboard scrolling
  - … and 36 more
- Working tree: 0 changed and 0 untracked outside `docs/agent/`, 1 under `docs/agent/`
- Stashes: 2
  - `stash@{0}: WIP on main: 52af924 DS upstream-gaps roadmap: fix JP Euro feedback across icons/tokens/ui/shipit/next (#103)`
  - `stash@{1}: lint-staged automatic backup (555579b)`
- Other worktrees: 5
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ab09be4a48b4003f5` on `worktree-agent-ab09be4a48b4003f5`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ad9e562247ad1785d` on `worktree-agent-ad9e562247ad1785d`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ae1d099178647c9f1` on `worktree-agent-ae1d099178647c9f1`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-aef555307f529a399` on `worktree-agent-aef555307f529a399`
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-af561db2bd7825737` on `worktree-agent-af561db2bd7825737`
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
- While the Combobox plan was built the maintainer added a rule that replaces
  part of it: what the box shows is what its form submits. The plan's Status
  section has the rule in full.

## What is left, in order

1. Plan the touch sizes with `/shipit:plan`, show the plan to the maintainer
   once, and build it on the same branch.
2. Plan and build packaging as one plan: a packed-install job on a strict layout
   first, then a build a bundler can trim (a spike chooses between marking calls
   pure and one file per module, which would amend [[ssr-rsc-support-strategy]]),
   icons split additively, a stylesheet entry without fonts, a dependency-free
   test-setup entry, licences, an upgrade page, a start-to-finish guide.
3. Plan and build the last four: form details; the theme check and type; boards
   and Markdown; words, states and links.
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
- The grouping of the five plans still to be written is the triage's, not yet
  designed: each may regroup requests once its code is read.
- Nothing was tried in Safari, in Firefox, on a real touch device or with a
  screen reader; each plan's Status section lists what a person still has to
  show.
- The last fix commits of three plans (`023de4e`, `0e9a3f6`, `5cc4acf`,
  `c6124a4`) were tested but not read by an independent reviewer.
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
