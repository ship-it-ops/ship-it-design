---
type: status
status: active
created: 2026-12-09
updated: 2026-12-10
summary: Hand-off. A branded consumer is to be rebuilt on these packages. The first plan (theming, contrast check, test app, router links) was built on 2026-12-10 on a local branch and awaits merging; six follow-on plans are not written yet
branch: next-release
done_when: manual
paths: [packages/tokens/src/*, packages/ui/src/styles/*]
---

# Branded-consumer support: plan and implement theming, router links and the missing components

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
- The maintainer has not yet looked at the stronger focus ring.

## Next

The proposed work, in rough order. Items 1, 2, 4 and 8 are covered by the
approved plan [[branded-consumer-theming-and-links]]; the rest are follow-on
plans that have not been written.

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
- [[primary-role-split-from-accent]], [[nested-theme-scopes-over-inverse-tokens]], [[link-provider-over-aschild]]: its decisions
- [[tailwind-theme-key-without-namespace-is-silent]]: why style changes need a compile test
- [[theme-tokens-resolution-chain]]: how a token becomes a utility class
- [[v0-changeset-patch-policy]]: every changeset here is a patch
- [[ds-upstream-gaps-roadmap]]: the earlier gap list from another consumer

## Done when

The plan is approved, built and released, and the consumer has adopted the
packages. This does not end in one pull request: the maintainer says when it
is finished.
