---
type: status
status: active
created: 2026-12-09
updated: 2026-12-24
summary: Hand-off, read its Start here first. The twelve plans were released on 2026-12-23 (#123) and all eleven packages are on npm; `next-release` is gone, work starts from `main`. Left are checks only a person can do (Firefox and Safari on the Mermaid page among them) and a list of things noticed and not fixed.
branch: main
done_when: manual
paths: [packages/tokens/src/*, packages/ui/src/styles/*]
---

# Branded-consumer support: plan and implement theming, router links and the missing components

## Start here (rewritten 2026-12-17, after an audit of the whole branch)

**Released (added 2026-12-24).** The branch was merged as #123 on 2026-12-23
and published the same day: eleven packages, among them the first versions of
`@ship-it-ui/boards` and `@ship-it-ui/markdown`. `next-release` no longer
exists; work starts from `main`. The release failed three times after the
merge, on steps that pull-request CI does not run: read
[[a-release-fails-on-steps-pull-request-ci-never-runs]] and
`.github/PIPELINES.md` before the next one. The rest of this section was
written before the release. The audit and the maintainer's decisions still
describe what shipped; under "What is left", the first two entries are done.

**Where things stand.** Branch `next-release`, head `72460e8`, pushed; no pull
request is open from it, on purpose: the maintainer opens the one pull request
when they choose. Eleven plans are built (the nine listed under Next, then
[[forced-colours-focus-outline]] and [[accessibility-defect-fixes]]). Check
these facts with `git log`, `git status` and `gh pr list` before relying on
them.

**The audit of 2026-12-17.** The maintainer asked for a review of everything
on the branch before the pull request. Six independent reviewers read all the
package source; the maintainer then had the findings fixed, and on 2026-12-18
said to commit and push the result: thirteen commits on `next-release` after
`72460e8` (check `git log` for whether they reached `origin`). What it did:

- Two ways past the Mermaid text check were closed (a sequence diagram's actor
  icon, and a directive written inside a word); see
  [[a-text-check-before-mermaid-cannot-be-proven-complete]].
- Nine defects were fixed: a caller's z-index on an overlay
  ([[class-merger-must-know-token-named-utilities]]), a nested form submitting
  a drawer, `FormDrawer` focus return, Escape in `InlineEdit`
  ([[radix-dialog-takes-escape-before-a-controls-own-handler]]), a stale order
  in boards, an `@import` that survived cleaning, the Markdown image advice,
  the `DataTable` sort order, and dependabot's Tailwind ignore.
- `@ship-it-ui/next` was rebuilt on the ui theme controller
  ([[next-theme-pieces-are-built-on-the-ui-theme-controller]]).
- Duplicates were merged: one address normaliser (`normaliseHref`), one private
  busy button, one menu-item module, the docs site's code blocks on ui's
  `CodeBlock`, and the copied guard tests into the private package
  `packages/source-guards`.
- The changesets were tidied (entries that described fixes to unreleased code
  were folded into the entries that introduce each component; 99 remain, all
  `patch`) and gaps were filled (redrawn icons, the `info` tone type, the
  heading font, Tailwind 4.1 as the floor, `markdown` being ES modules only).
- The last full checks, on that tree before it was committed: `pnpm test:force` 23 of 23
  tasks, 4,464 tests; `pnpm typecheck:force` 24 of 24; `pnpm lint` 24 of 24;
  `pnpm build` 12 of 12; `pnpm format:check` passes; the built docs have no
  broken example; and in headless Chrome the docs' code is coloured in both
  themes and the Mermaid page asks no other host for anything.

**What the maintainer decided on 2026-12-17** (their words in quotes):

- The npm token: "lets assume it does for the repo in NPM we are uploading
  to". Nobody has checked that `NPM_TOKEN` may create
  `@ship-it-ui/boards` and `@ship-it-ui/markdown`; the first release shows it.
  (It could not: the token had expired. See
  [[a-release-fails-on-steps-pull-request-ci-never-runs]].)
- A sandboxed renderer for Mermaid is wanted on this branch before the pull
  request, so the Mermaid entry can ship in this release. See "What is left".
- The clickable `Card`'s wider contract is accepted
  ([[clickable-card-is-operated-through-a-button-that-ignores-the]]).
- Seven behaviour changes made outside the approved lists stay for now
  ([[behaviour-changes-outside-the-approved-lists-stay-for-now]]).
- dnd-kit is on caret ranges in `@ship-it-ui/boards`, not exact pins as the
  boards plan chose.

**What is left.**

- **The sandboxed Mermaid renderer: done (updated 2026-12-24).** The plan
  [[sandboxed-mermaid-renderer]] was built and released as
  `@ship-it-ui/markdown` 0.0.1; its Status section lists every commit and what
  the reviews found. CI ran the package's browser test green on the release
  pull request. Still for a person: open the docs' Mermaid page in Firefox and
  in Safari with the Network panel open and confirm no request goes to any
  host but the docs site's own.
- **A review on the pull request: done (updated 2026-12-24).** The CI review
  job skips a pull request that changes `.github/workflows/ci.yml`. The
  `ci.yml` changes went to `main` first (#122), and the CI review then ran on
  #123 and approved it.
- **For a person, not an agent:** screen readers (among them a clickable
  `Card` with VoiceOver on a phone), Safari and Firefox, a real touch device,
  Windows high contrast itself, a real OS appearance switch, and the
  maintainer's look at the stronger focus ring, the entity
  glyph colours and the light warning fill.
- **Noticed and not fixed:** `InlineEdit` drops focus to the page after Enter
  or Escape; the public `useEscape` hook closes a dialog around it; two more
  cases in boards when one drop times out while another waits; the docs'
  Cache Components example for Next.js may not run; `packages/next` lists a
  `README.md` it does not have; the docs shell is not built on `AppShell`;
  `PageHeader`, `RecordCard` and three hand-written `<dl>`s repeat what other
  components do; Mermaid's colour reader repeats the one in `graph-tokens`.
- From [[boards-and-markdown-packages]] (its Status, "Left open"): ordinary
  diagrams the text check refuses, the documented drag-and-drop edge cases and
  the "Done" `Badge`'s contrast.

**How work is done here** (the maintainer's standing choices in the session
that built this; follow them unless they say otherwise):

- One branch, `next-release`, for everything; stack fixes on it; no new branch
  or pull request per change. A plan is written with `ship-better-plans`,
  reviewed (full review, then one recheck), and shown to the maintainer once,
  at approval; their answer says whether to build and whether to push. Each
  plan, and each later batch, needs its own go-ahead to push.
- Commits: stage by path, never `git add -A` or `git add .`; never `git stash`
  (the shared stash holds two of the maintainer's entries; `git stash list |
wc -l` stays 2); no agent signature, `Co-Authored-By` or session link, even
  if a tool's reminder asks for one ([[no-signature-in-commits]]); every
  changeset `patch` ([[v0-changeset-patch-policy]]).
- The repository is public: say "a branded consumer"; name nothing from
  `.private/`. Before every push, scan the range:
  `git log -p origin/next-release..HEAD | grep -i -c -f .private/private-names.txt`
  must print 0, and so must a search for trailers, the maintainer's email and
  the consumer's storage key.
- Delegate long work to agents in worktrees (the maintainer asked for Opus);
  accept each result yourself: cherry-pick it onto `next-release`, run its
  checks on the branch, then review. Keep tool calls small: very large single
  calls failed with API errors in this session. Run commands that hold an
  unquoted glob under `bash -c` ([[quote-globs-in-plan-verify-commands]]).
- Check anything visual in a real browser (`playwright-core` with
  `channel: 'chrome'`), not by class names: several faults were found only
  that way ([[forced-colours-come-back-inside-a-foreignobject]],
  [[an-unpositioned-sr-only-box-lengthens-the-page]],
  [[a-scripted-drag-check-gives-false-alarms]],
  [[the-docs-sites-built-css-is-under-chunks]]).

**Where things are.** Plans and their outcomes: `docs/agent/plans/` (each
Status section records what was built, checked, left open and still to be
shown). The consumer-specific hand-off and decisions: under `.private/`, starting
from `.private/README.md` (untracked; in the maintainer's own working copy
only). Run ledgers and agent briefs: `.git/ship-execute/`, including the
review workflow script `.git/ship-execute/workflows/audit.workflow.js`, which
takes a `reviewModel` argument. Browser-check scripts from this session lived
in a scratch folder that may be gone; the notes above say how to write them.

## Scope

A private consumer of this design system is to be rebuilt on `@ship-it-ui/*`.
An audit on 2026-12-09 compared its UI with ours and produced a gap list for
this repository. The next agent plans that work, gets the maintainer's
approval, and implements it.

This repository is public, so the consumer is not named here. Everything
specific to it (the audit, the maintainer's decisions, the numbers, the
detailed hand-off) is in `.private/`, an untracked directory at the root of
the maintainer's own working copy, where this note was written. Start with
`.private/README.md`, which points to the hand-off. If that directory is
missing, you are in another clone or worktree: ask the maintainer rather than
reconstructing it.

## State

When written, on branch `next-release` (pushed):

- Two bugs the audit found are fixed in `7e7d2c3`: the named z-index layer
  classes generated no CSS, and the focus ring was far below 3:1 contrast. See
  [[tailwind-theme-key-without-namespace-is-silent]].
- Updated 2026-12-10: the first plan,
  [[branded-consumer-theming-and-links]], was written, reviewed and approved by
  the maintainer, who chose to build it straight away. It was built on 2026-12-10 on the local
  branch `ship/branded-consumer-theming-and-links` (21 tasks, reviewed); its
  Status section says what is still to be shown. Check `git branch` and
  `git log` for whether that branch has since been merged or pushed.
- Updated 2026-12-10, later: `next-release` was fast-forwarded to that work and
  pushed (`917f629`). The maintainer then said: "we want 1 PR with everything on
  it so complete everything on this one branch before being ready to PR". Asked
  what that covers, the maintainer chose all five follow-on plans plus the first plan's loose
  ends, to be shown each finished plan once for approval before it is built, with
  a full review where a plan is risky and a light one where it is mechanical. The
  maintainer also said "Now you can commit and push" for this work. That was said to the
  agent in that session: a later session should confirm it still holds before
  pushing. No pull request is to be opened until the maintainer says the branch is ready.
- Updated 2026-12-11: the second plan,
  [[size-tokens-and-density-scope]] (type and control sizes as tokens, density
  as a `data-density` scope, and the first plan's open items), was reviewed and
  approved by the maintainer, who chose to build it on `next-release` and push
  when its final checks pass. It was built and pushed on 2026-12-11 (22 tasks, reviewed);
  its Status section says what is still to be shown. Three follow-on plans
  remain after it: behaviour on existing
  components, new components, and the optional packages; plus a theme
  controller outside any one framework.
- Updated 2026-12-11, later: the third plan,
  [[component-behaviour-additions]] (footer, description and a non-dismissible
  mode for Drawer and Dialog; a Select option that means "all"; vertical Tabs
  that fold; DataTable sorting, hideable columns and row links; a `toast()`
  function for client code; a clickable Card that is a real button; smaller
  additions to Banner, Alert, Combobox and FileChip), was reviewed and approved
  by the maintainer, who chose to build it on `next-release` and push when its
  final checks pass. It was built and pushed on 2026-12-11 (18 tasks, reviewed,
  seven fix commits); its Status section says what is still to be shown and what
  was left open. Two follow-on plans remain: new components and the optional
  packages; plus a theme controller outside any one framework. Each needs the
  maintainer's approval before it is built, and its own go-ahead before a push.
- Updated 2026-12-12: item 6 (new components) was split into three plans. The
  first, [[field-binding-and-form-drawer]] (a `Field` that binds its control
  through context, twelve controls that take the binding and show an invalid
  state, seven field bundles, `PasswordInput`, `FormDrawer`, and a Radix
  upgrade that fixes a `Select` inside an open `Drawer`), was reviewed and
  approved by the maintainer, who chose to build it on `next-release` and push
  when its final checks pass. It was built and pushed on 2026-12-12 (10 tasks,
  reviewed, six fix commits); its Status section says what is still to be shown
  and what was left open. Still to be planned, each needing the maintainer's
  approval before it is built and its own go-ahead before a push: the second
  part of item 6 (a loading, error and empty state; a description list; text
  and back links; a page and page header; section navigation; a filter bar and
  a column picker; a generic record card and row), the third part (an assembled
  app shell and a sidebar rail), the optional packages, and a theme controller
  outside any one framework.
- Updated 2026-12-12, later: the second plan of item 6,
  [[page-states-links-and-page-header]] (a loading state, an error state with
  retry, a `DataState` switch that announces loading and empty, text and back
  links, a description list, a page container and header, a loading mode for
  `DataTable`, a heading level for `Card` titles), was reviewed and approved by
  the maintainer, who chose to build it on `next-release` and push when its
  final checks pass. It was built and pushed on 2026-12-12 (12 tasks, reviewed,
  five fix commits); its Status section says what is still to be shown and
  what was left open. A design challenge before it was written split the rest
  of item 6 again. Still to be planned, each needing the maintainer's approval
  before it is built and its own go-ahead before a push: filters and records
  (a filter bar with a separate "more filters" popover, a column-visibility
  example, labelled remove buttons on `Tag` and `Chip`, a record card, a record
  row and list, after `Card`'s click handling is shared); the app shell with
  section navigation; the optional packages; and a theme controller outside
  any one framework.
- Updated 2026-12-13: the third plan of item 6,
  [[filters-and-record-displays]] (`FilterBar` and `MoreFilters`, `RecordCard`
  and `RecordRow` whose title is the link or button, a column-visibility
  example for `DataTable`, tag remove buttons named by their tag, menu items
  named by their label, and docs previews without the page's list styles), was
  reviewed and approved by the maintainer, who chose to build it on
  `next-release` and push when its final checks pass. It was built and pushed on
  2026-12-13 (11 tasks, reviewed, four fix commits); its Status section says
  what is still to be shown and what was left open. Still to be planned, each
  needing the maintainer's approval before it is built and its own go-ahead
  before a push: the app shell with section navigation; the optional packages;
  and a theme controller outside any one framework.
- Updated 2026-12-14: the last plan of item 6,
  [[app-shell-and-section-navigation]] (`AppShell` with a rail that collapses to
  icons, a phone drawer, a skip link and the `<main>` landmark; `NavItem` and
  `NavSection` drawn for a collapsed rail, with `badgeLabel` and `useNavRail`;
  `SectionNav`, links styled as `Tabs`; `MenuLinkItem`; `SkipLink`; a theme and
  a focus-return hook on `Drawer`; a full-page docs demo), was reviewed and
  approved by the maintainer, who chose to fold the shell into it and to build
  it on `next-release` and push when its final checks pass. It was built and
  pushed on 2026-12-14 (12 tasks, reviewed, five fix commits); its Status
  section says what is still to be shown and what was left open. Item 6 is
  done. Still to be planned, each needing the maintainer's approval before it
  is built and its own go-ahead before a push: the optional packages (item 7)
  and a theme controller outside any one framework.
- Updated 2026-12-15: item 7, [[boards-and-markdown-packages]] (two new
  optional packages: `@ship-it-ui/boards` with `SortableList` and `Board`,
  moved by dragging or from a menu on the handle; `@ship-it-ui/markdown` with
  `Markdown`, `MarkdownField` and a hardened Mermaid entry; plus `StatusRegion`,
  `CopyButton` and `CodeBlock` in `@ship-it-ui/ui`), was approved by the
  maintainer with "build and push", and built on 2026-12-15 (15 tasks, two
  security reviews and a third narrower one, three whole-change reviews, one
  review of their fixes, nine fix commits). Its Status section says what is
  still to be shown and what was left open, including a sandboxed-frame
  Mermaid renderer as a follow-up. Item 7 is done. Still to be planned, needing
  the maintainer's approval before it is built and its own go-ahead before a
  push: a theme controller outside any one framework.
- Updated 2026-12-15, later: the last item, [[framework-free-theme-controller]]
  (light, dark and system, stored in localStorage or a cookie and set before
  the first paint by a generated script; functions from the React-free
  `@ship-it-ui/ui/theme`, `useThemeMode`, `ThemeScript`, `ThemeModeControl` and
  `MenuRadioItem` from the root; `useTheme` goes through a controller; the docs
  site uses it; `@ship-it-ui/next` unchanged), was approved by the maintainer
  with "build and push", and built on 2026-12-15 (13 tasks, two reviews of the
  whole change, one review of their fixes). The maintainer chose dark as the
  default for the library and the docs site, and had forced colours fixed in
  `SegmentedControl` and the dropdown menu. Its Status section says what is
  still to be shown. Every item of this hand-off is now built; what is left is
  the one pull request from `next-release`, which the maintainer opens.
- The maintainer decided on 2026-12-12 that the default labels of new
  components follow the docs voice guide:
  [[new-components-default-labels-follow-the-voice-guide]]. It applies to the
  plans still to come.
- Three questions that waited for the maintainer were answered and built in
  [[accessibility-defect-fixes]] on 2026-12-16; their notes are archived.
- The maintainer has not yet looked at the stronger focus ring.

## Next

The proposed work, in rough order. Done so far:

- items 1, 2, 4 and 8: plan [[branded-consumer-theming-and-links]];
- item 3: plan [[size-tokens-and-density-scope]];
- item 5: plan [[component-behaviour-additions]];
- item 6, the new components, in four plans: forms
  ([[field-binding-and-form-drawer]]); states, links and a page header
  ([[page-states-links-and-page-header]]); filters and records
  ([[filters-and-record-displays]]); and the app shell and section navigation
  ([[app-shell-and-section-navigation]]).

- item 7, the optional packages: plan [[boards-and-markdown-packages]];
- the theme controller: plan [[framework-free-theme-controller]].

Nothing is left to plan. What is left is the one pull request from
`next-release`, which the maintainer opens when they choose, and the open
items listed under Start here.

Notes that bear on the plans still to come. New form controls bind to
`Field` as [[a-form-control-binds-to-its-field-with-usefieldcontrol]] says; a
component that announces a change follows
[[a-live-region-filled-as-it-mounts-is-not-announced]]; and a docs task checks
the built site as [[docs-page-styles-and-broken-examples-pass-the-build]]
says. A container that passes clicks to a control inside it follows
[[a-clickable-container-marks-itself-interactive]], and a focus ring drawn
with a shadow follows [[a-shadow-focus-ring-vanishes-in-forced-colours]]. A
parent that reacts to a followed link follows
[[a-router-link-has-already-prevented-the-click]]; a component that is a whole
page is documented as
[[a-page-level-component-is-documented-in-a-framed-demo-route]] says. Text
hidden for screen readers in an app that scrolls an inner area follows
[[an-unpositioned-sr-only-box-lengthens-the-page]], and anything about forced
colours is looked at in a browser, as
[[forced-colours-come-back-inside-a-foreignobject]] says.

1. Move `tailwindcss` off `4.0.0-beta.3` in `packages/ui` and `apps/docs-site`
   (the engine installed beside it is 4.3.3).
2. Brand through `ship-it.config.ts`: a `primary` role separate from `accent`,
   an `info` colour, an inverse surface, a heading font used by component
   titles, and radius and shadow keys.
3. Size and density: replace the literal font sizes and control heights in
   `@ship-it-ui/ui` with tokens; make density one page-level setting.
4. A router-agnostic link slot (`asChild`) on `NavItem`, `NavBar` items,
   `Crumb` and `CardLink`.
5. Behaviour on existing components: Drawer and Dialog footer and locked mode,
   vertical Tabs, DataTable responsive columns and row links, a toast function
   callable outside React, Select with an "all" choice.
6. New components: a field family, one loading/error/empty component,
   FormDrawer, Page and PageHeader, DescriptionList, a filter bar, a generic
   record card and row, an assembled app shell.
7. Optional packages for a board with sortable lists, and for Markdown.
8. A branded test consumer compiled in CI, as the acceptance test.

Write each follow-on plan with `ship-better-plans` into `docs/agent/plans/`,
in generic wording ("a branded consumer"). Two things the first plan's review
turned up bear on them: the class merger must be taught any new token-named
utility (see that plan's T2), and status colours used as text still read the
base role.

## Don't

- Don't put the consumer's name, tokens or code into tracked files, commit
  messages, changesets or pull requests.
- Don't commit `.private/`. It is in `.git/info/exclude`; stage by path.
- Don't start building before the maintainer approves a plan.

## Related

- [[branded-consumer-theming-and-links]]: the approved first plan
- [[size-tokens-and-density-scope]], [[component-behaviour-additions]], [[field-binding-and-form-drawer]] and [[page-states-links-and-page-header]]: the second to fifth, all built
- [[filters-and-record-displays]], [[app-shell-and-section-navigation]], [[boards-and-markdown-packages]] and [[framework-free-theme-controller]]: the sixth to ninth, all built
- [[primary-role-split-from-accent]], [[nested-theme-scopes-over-inverse-tokens]], [[link-provider-over-aschild]]: its decisions
- [[tailwind-theme-key-without-namespace-is-silent]]: why style changes need a compile test
- [[theme-tokens-resolution-chain]]: how a token becomes a utility class
- [[v0-changeset-patch-policy]]: every changeset here is a patch
- [[ds-upstream-gaps-roadmap]]: the earlier gap list from another consumer

## Done when

The plan is approved, built and released, and the consumer has adopted the
packages. This does not end in one pull request: the maintainer says when it
is finished.
