---
type: plan
status: completed
approval: approved
created: 2026-12-28
updated: 2026-12-29
summary: Ship each package's CHANGELOG.md inside its npm tarball, and add a docs page that states the stability promise before 1.0 (no prop, value, callback or export is renamed or removed) and how to upgrade; correct the install page's claim that the package is tree-shakeable.
author: claude-fable-5-2
tags: [release, changelog, docs, stability]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@5d94809
---

# Plan: Changelogs inside the packages, and the stability promise in the docs

## Summary

Every release here is a `patch`, so a version number does not say whether behaviour changed; the changelog does, and it is not in the published packages. A consumer that pins versions has to find it on GitHub. This plan adds `CHANGELOG.md` to the files each package publishes, and one docs page that states what will not change before 1.0 and how to upgrade. Two small tasks, easy to undo. Done when a dry-run pack of a package lists its changelog and the built docs carry the page.

## Context

- **Problem:** `CHANGELOG.md` exists in all eleven published packages and none lists it in `files`, so it is not in the tarball. Nothing in the docs says what a consumer may rely on before 1.0, or how a behaviour change is announced. The install page says "Components are tree-shakeable", which is not true of the current build.
- **Why now:** a branded consumer asked, before running conversion scripts over several hundred call sites, whether prop names will change. The answer is recorded in [prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md); consumers cannot read that note.
- **Request:** the maintainer, on 2026-12-28, about the consumer's list of requests: "Please review and identify what needs to be done and plan for it", and then "Go ahead and move forward with what you believe is best".

## Success criteria

- SC-1: The tarball of every published `@ship-it-ui/*` package holds its `CHANGELOG.md`. (stated by the consumer)
- SC-2: The docs state the promise in [prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md), how a behaviour change is marked in a changelog, and how to upgrade. (stated, as "an answer … and the changelog inside each package")
- SC-3: The install page no longer claims the package is tree-shakeable. (found while checking)

## Non-goals

- Peer ranges between the packages, or a change to how versions are bumped ([internal-dep-cascade-on-publish](../decisions/internal-dep-cascade-on-publish.md)).
- Making the package tree-shakeable, and the path by which a fix for a vulnerable dependency reaches a consumer. Both belong to the packaging plan.
- Deciding when 1.0 is cut.

## Constraints

- Every changeset is a `patch`. The repository is public: no consumer is named. No commit signature; stage by path; no push without the maintainer's go-ahead.

## Facts and assumptions

- F-1: The eleven published packages each have a `CHANGELOG.md` and a `files` list without it. — ran: a loop over `packages/*/package.json` printing `files` and whether `CHANGELOG.md` exists, 2026-12-29
- F-2: The docs' Get Started pages are listed in `apps/docs-site/content/navigation.ts`. — `apps/docs-site/content/navigation.ts:45`
- F-3: The install page says "Components are tree-shakeable; import what you need:" and already tells readers to upgrade the packages together. — ran: `grep -n "tree-shakeable\|from the same release" "apps/docs-site/app/(docs)/get-started/installation/page.mdx"` → lines 14 and 97
- F-4: `docs-site` is ignored by changesets, so a docs-only change needs none. — `.changeset/config.json:10`
- A-1: Listing `CHANGELOG.md` in `files` is enough for `pnpm publish` to pack it. — if wrong: the file is still missing from npm — settled by: T1's dry-run pack

## Approach

One viable approach: add the file name to each `files` list, and write one page. A script that copies changelogs into the docs site is ruled out by size: the request is that the text travel with the package.

- **Chosen:** as above. **Deciding factor:** nothing else puts the changelog where a pinned consumer already looks.
- **Builds on:** the existing `files` lists and the Get Started section.

## Risks and rollback

| Risk                                             | Why it matters                        | Handled by                                                                 | How we would notice                  |
| ------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------ |
| The page promises more than the maintainer means | A public promise is hard to take back | the page's wording is in T2's card, for the maintainer to read at approval | the maintainer's review of this plan |

- **Rollback:** revert the two commits.
- **Migration:** N/A — no data, state or schema.

## Specification

### Requirements

N/A — a small plan; the acceptance criteria verify the success criteria directly.

### Acceptance criteria

- AC-1 (SC-1): every non-private package under `packages/` lists `CHANGELOG.md` in `files`, and a dry-run pack of `@ship-it-ui/ui` lists the file — verify: the two commands in T1.
- AC-2 (SC-2): the built docs have the page `get-started/upgrading`, it contains "Behaviour change:", and the navigation lists it — verify: the commands in T2.
- AC-3 (SC-3): the built install page does not contain "tree-shakeable" — verify: the command in T2.

### Non-functional targets

N/A — none applies.

### Interfaces and data shapes

N/A — no interface changes.

### Edge cases

| Case                                                    | Expected behaviour                                                                                  | Covered by |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ---------- |
| A package added later                                   | Its author adds `CHANGELOG.md` to `files`; T1's first command, kept in the card, shows how to check | T1         |
| Empty, malformed, concurrent or permission-denied input | Out of scope: no input surface                                                                      | —          |

## Verification

- **Setup:** `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0).
- **Commands:** build `pnpm build` · test `pnpm test` · typecheck `pnpm typecheck` · lint `pnpm lint` · format `pnpm format:check` — root `package.json`.
- **Baseline:** not run for this plan; neither task changes code that is built or tested.
- **Final check:** the executor runs T1's and T2's Verify commands on the execution branch (SC-1 to SC-3), then `pnpm format:check`. After the release, a person or the executor confirms on npm that the published `@ship-it-ui/ui` tarball holds `CHANGELOG.md` (`npm pack @ship-it-ui/ui@latest --dry-run`).

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root; run any command with an unquoted glob or a loop under `bash -c '…'`.
- The repository is public: name no consumer or product outside it. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- Format what you touch: `pnpm exec prettier --write <files>`.
- Do not edit `docs/agent/MANIFEST.md`, anything under `.private/`, or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.

### T1 — Every package publishes its changelog

- **Depends on:** none
- **Covers:** AC-1
- **Files:** `packages/boards/package.json` (modify), `packages/cytoscape/package.json` (modify), `packages/graph-editor/package.json` (modify), `packages/graph-tokens/package.json` (modify), `packages/icons/package.json` (modify), `packages/map/package.json` (modify), `packages/markdown/package.json` (modify), `packages/next/package.json` (modify), `packages/shipit/package.json` (modify), `packages/tokens/package.json` (modify), `packages/ui/package.json` (modify), `.changeset/changelogs-in-packages.md` (new)
- **Do:** Each of the eleven published packages has a `CHANGELOG.md` beside its `package.json`, written by Changesets at every release, and a `files` list that leaves it out, so it never reaches npm. In each of the eleven `package.json` files, add `"CHANGELOG.md"` to the `files` array, after `"README.md"`. Change nothing else in them. Add `.changeset/changelogs-in-packages.md`: its frontmatter lists all eleven packages by name, each as `patch` (`@ship-it-ui/boards`, `@ship-it-ui/cytoscape`, `@ship-it-ui/graph-editor`, `@ship-it-ui/graph-tokens`, `@ship-it-ui/icons`, `@ship-it-ui/map`, `@ship-it-ui/markdown`, `@ship-it-ui/next`, `@ship-it-ui/shipit`, `@ship-it-ui/tokens`, `@ship-it-ui/ui`), and its text says: "The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes: look for entries that start "Behaviour change:"."
- **Verify:** `node -e "const fs=require('fs');let bad=0;for(const d of fs.readdirSync('packages')){const f='packages/'+d+'/package.json';if(!fs.existsSync(f))continue;const p=JSON.parse(fs.readFileSync(f,'utf8'));if(p.private)continue;if(!(p.files||[]).includes('CHANGELOG.md')||!fs.existsSync('packages/'+d+'/CHANGELOG.md')){console.log('missing',p.name);bad++}}console.log('missing total',bad)"` → `missing total 0`; `bash -c 'cd packages/ui && npm pack --dry-run --ignore-scripts 2>&1 | grep -c CHANGELOG.md'` → 1 or more; `pnpm exec changeset status` → lists the eleven packages
- **Kind:** config · **Size:** S · **Reversibility:** safe

### T2 — A docs page for upgrading and the stability promise

- **Depends on:** none
- **Covers:** AC-2, AC-3
- **Files:** `apps/docs-site/app/(docs)/get-started/upgrading/page.mdx` (new), `apps/docs-site/content/navigation.ts` (modify), `apps/docs-site/app/(docs)/get-started/installation/page.mdx` (modify)
- **Do:** Write `apps/docs-site/app/(docs)/get-started/upgrading/page.mdx`, titled "Upgrading and stability", in the plain style of `apps/docs-site/app/(docs)/get-started/installation/page.mdx`, ending with the same `<EditOnGithub source="…" />` line the other pages have, pointed at the new file. It has four short sections, with this content and no more:
  - "Versions": every `@ship-it-ui/*` package is at `0.0.x` and every release before 1.0 is a patch. A version number therefore does not say whether behaviour changed.
  - "What will not change before 1.0": no public export, prop, prop value or callback is renamed or removed. When a better name is added, it is added beside the old one, and the old one keeps working. Code written against today's names keeps compiling.
  - "What can change": behaviour, in a patch release, when a fault is fixed or a default is improved. Each such change is written in the package's changelog in a sentence that starts "Behaviour change:".
  - "How to upgrade": upgrade every `@ship-it-ui/*` package you use at the same time (each names, as a peer, the exact version of the others it was built with); read `CHANGELOG.md` in each package (it is inside the npm package) and search it for "Behaviour change:"; run your tests.
    Add `{ title: 'Upgrading', slug: 'get-started/upgrading' }` to the Get Started items in `apps/docs-site/content/navigation.ts`, after the Installation entry (`:46`). On the install page, replace the sentence "That's it. Components are tree-shakeable; import what you need:" (`:14`) with "That's it. Import what you need from the package root:", because the current build is one module and a bundler cannot drop the components a page does not use; and at the end of the paragraph that starts "Install the `@ship-it-ui/*` packages from the same release" (`:97`), add a sentence linking to the new page: "[Upgrading and stability](/get-started/upgrading) says what can change between releases."
- **Verify:** `pnpm exec turbo run lint typecheck build --filter=docs-site` → passes; `grep -c 'Behaviour change:' apps/docs-site/out/get-started/upgrading/index.html` → 1 or more; `grep -c 'tree-shakeable' apps/docs-site/out/get-started/installation/index.html` → 0; `grep -c 'get-started/upgrading' apps/docs-site/content/navigation.ts` → 1
- **Kind:** docs · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Every package publishes its changelog"]
  T2["T2: A docs page for upgrading and the stability promise"]
```

- Wave 1: T1, T2 (can run in parallel)
- Critical path: T1

## Open questions

- None.

## Audit

Not reviewed before the build. The change itself was reviewed; see Status.

## Status

Approved by the maintainer on 2026-12-29 ("Okay yeah go ahead"). Linted only; no reviewer read it. All the plans for this list of requests land on one branch, `consumer-requests-2026-12`, and are published together in one release (the maintainer, 2026-12-29: "we want one release for all the work"). Build this plan on that branch.

2026-12-29, plan correction, approved by the maintainer: T1's Verify ran `pnpm pack --dry-run`, an option pnpm 9.12.0 does not have, so it could never pass. It now runs `npm pack --dry-run --ignore-scripts`, which finds the changelog with the change and not without it.

2026-12-29, built on `consumer-requests-2026-12`, `1881c10` to `8110571`. Still to be shown, after the release, by a person or the executor: `npm pack @ship-it-ui/ui@latest --dry-run` lists `CHANGELOG.md` (SC-1 on npm itself).

- T1: done, `965564c`. All eleven packages list the file, and a dry-run pack of `@ship-it-ui/ui` holds it.
- T2: done, `1881c10`, corrected by `1e2b21d` and `8110571`.
- Review: one independent reviewer, two rounds. The first found statements on the page that were not true, all from this plan's wording: the "Behaviour change:" marker is in no changelog from before this release, not every package names the others as peers, and the promise left out the exception the decision note allows. The maintainer approved correcting them, stating the exception, and removing "Tree-shakeable ESM" from the Principles page, which no card covered. The second round found that a corrected sentence promised unchanged behaviour; it now promises only the names. That last one-line fix was not reviewed again.
- Left open: `docs/contributing.md`, `.changeset/README.md` and `.github/PIPELINES.md` still describe choosing patch, minor or major and do not mention the marker. The page says the changelog is in the npm package, which becomes true only when the release is published.

- 2026-12-29: the three contributor pages now say that every changeset is a patch and name the marker (`07c9055`).

## Related

- [prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md) — the promise the page states
- [v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md) — why a version number does not signal a change
- [internal-dep-cascade-on-publish](../decisions/internal-dep-cascade-on-publish.md) — why the packages are upgraded together
- [1-0-stability-promise](../open-questions/1-0-stability-promise.md) — the open question this page answers in part
