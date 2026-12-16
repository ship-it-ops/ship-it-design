---
type: status
status: active
created: 2026-12-09
updated: 2026-12-15
summary: Hand-off, read its Start here first. All nine plans for the branded consumer are built and pushed on `next-release` (head bc05fc7, no pull request); what is left is the maintainer's pull request, checks only a person can do, and a list of open items with where each is recorded.
branch: next-release
done_when: manual
paths: [packages/tokens/src/*, packages/ui/src/styles/*]
---

# Branded-consumer support: plan and implement theming, router links and the missing components

## Start here (written 2026-12-15, at the end of a long session)

**Where things stand.** Branch `next-release`, head `bc05fc7`, pushed; no pull
request is open from it, on purpose: the maintainer opens the one pull
request when they choose. Every item of this hand-off is built, in nine
plans (listed under Next). The last full checks, on `355e161` (`bc05fc7` adds
notes only): `pnpm test:force` 22 of 22 tasks, 4,266 tests; `pnpm
typecheck:force` 23 of 23; `pnpm lint` 23 of 23; `pnpm build --force` 12 of
12; `pnpm format:check` passes; changesets are patch only. Check these facts
with `git log`, `git status` and `gh pr list` before relying on them.

**What is left, and where each item is recorded.** Nothing is planned or in
flight. If the maintainer asks for more, these are the known open items:

- From [[framework-free-theme-controller]] (its Status, "Follow-ups" and
  "Still open"): focus rings drawn only as a shadow (the house pattern on
  `Button`, the `Select` and `Menubar` triggers, the `Combobox` input) vanished
  in forced colours, see [[a-shadow-focus-ring-vanishes-in-forced-colours]],
  closed by [[forced-colours-focus-outline]];
  `apps/branded-fixture/package-types.test.ts` checks the built type files only
  for ui, tokens, icons and boards, so a missing `.d.cts` elsewhere is caught
  by nothing before publishing; the docs search dialog is about 700px tall at
  every width.
- From [[boards-and-markdown-packages]] (its Status, "Left open"): a
  sandboxed-frame Mermaid renderer (the text check cannot be proven complete,
  see [[a-text-check-before-mermaid-cannot-be-proven-complete]]); ordinary
  diagrams the check refuses; Mermaid's own queue stalling on a draw that never
  settles; the documented drag-and-drop edge cases; the "Done" `Badge`'s
  contrast; and `NumberInput` in forced colours, closed by
  [[forced-colours-focus-outline]].
- For a person, not an agent: screen readers, Safari and Firefox, a real
  touch device, Windows high contrast itself, a real OS appearance switch, CI
  on the pull request, and whether the npm token may create the new package
  names `@ship-it-ui/boards` and `@ship-it-ui/markdown` at the first release.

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
- Three questions wait for the maintainer:
  [[combobox-submits-its-label-and-its-value]],
  [[form-drawer-says-nothing-while-saving]] and
  [[data-state-focus-and-repeated-announcements]].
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
