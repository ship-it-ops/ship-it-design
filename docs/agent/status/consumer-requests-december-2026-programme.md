---
type: status
status: active
created: 2026-12-29
updated: 2026-12-29
summary: Hand-off. A branded consumer sent 74 requests; they are triaged into nine plans that land on one branch, consumer-requests-2026-12, and ship in one release. The first three plans are written and approved; nothing is built or committed. Next is to build them, Combobox plan before overlays plan, then plan the other six.
branch: consumer-requests-2026-12
done_when: manual
paths:
  [
    docs/agent/plans/combobox-selection-select-lists-and-field-press.md,
    docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md,
    docs/agent/plans/changelogs-in-packages-and-the-stability-promise.md,
  ]
head: 5d94809b07b19a63b50492ba012bbf40e1274ea9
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
- Commit: `5d94809b07b1` ci: remove the snapshot release workflow, which is not needed for now (#130)
- Upstream: none; the branch has no upstream as far as this clone knows
- Commits not on the default branch: none
- Working tree: 0 changed and 0 untracked outside `docs/agent/`, 13 under `docs/agent/`
- Stashes: 2
  - `stash@{0}: WIP on main: 52af924 DS upstream-gaps roadmap: fix JP Euro feedback across icons/tokens/ui/shipit/next (#103)`
  - `stash@{1}: lint-staged automatic backup (555579b)`
- Other worktrees: 2
  - `/Users/mohamede/Repos/Ship-It-Ops/ship-it-design/.claude/worktrees/agent-ad9e562247ad1785d` on `worktree-agent-ad9e562247ad1785d`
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
- Nothing is committed, staged or pushed. Every file this work wrote is under
  `docs/agent/` or `.private/`.

## What is left, in order

1. Build the three approved plans on `consumer-requests-2026-12` with
   `/shipit:build docs/agent/plans/<plan>.md`:
   [[changelogs-in-packages-and-the-stability-promise]] at any point, then
   [[combobox-selection-select-lists-and-field-press]], then
   [[overlays-that-return-focus-and-fit-the-window]]. The overlays plan stops at
   its T5 unless the Combobox plan is on the branch. Each of the two large plans
   starts by writing a Chrome check that must fail on today's code:
   `node apps/docs-site/scripts/picker-check.mjs` and
   `node apps/docs-site/scripts/overlay-check.mjs`, on a docs build.
2. Plan the tabs, tables, rows and shell work, and the touch sizes, as two plans
   with `/shipit:plan`; show each to the maintainer once; build them on the same
   branch.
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
- The three written plans have not been executed; their Chrome checks were
  written blind, which is why each check is its own file owned by the task that
  must make it pass.
- The older hand-off [[branded-consumer-support-handoff]] was never sealed and
  describes released work; it was left as it is.
- The early part of this session was not summarised, but it was long: figures
  quoted from the checkers' reports (line numbers, counts of options and files)
  rest on those reports unless a plan's Facts section says the planner opened
  the file.

## Read first

- `docs/agent/plans/combobox-selection-select-lists-and-field-press.md`
- `docs/agent/plans/overlays-that-return-focus-and-fit-the-window.md`
- `ds-requests-response.md`, in the folder under `.private/` named above
