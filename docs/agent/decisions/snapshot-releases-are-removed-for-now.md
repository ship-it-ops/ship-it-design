---
type: decision
status: active
created: 2026-12-24
updated: 2026-12-24
summary: 'There is no snapshot workflow: the maintainer removed snapshot.yml on 2026-12-24. Do not re-add it or point a plan at it without asking; to try a build before release, pack a tarball. Restoring it starts with how it wou…'
paths: [.github/PIPELINES.md, .github/workflows/release.yml]
---

# Snapshot releases are removed for now

## Context

`.github/workflows/snapshot.yml` published one-off builds of a pull request to npm under a `pr-<number>` tag, on the label `release: snapshot` or by hand. It authenticated with an `NPM_TOKEN` secret. That token expired on 2026-08-18, and after the release of 2026-12-23 every package publishes through npm trusted publishing, which names `release.yml` only ([[a-release-fails-on-steps-pull-request-ci-never-runs]]). The workflow had never published successfully.

## Decision

The maintainer, 2026-12-24, asked what to do with the workflow that could no longer publish: "we do [not] need snapshot releases at this time". The workflow file was deleted, and its row and section were taken out of `.github/PIPELINES.md` and the README.

## Alternatives Considered

- Keep the file with a comment saying it does not work (its state for one day, #129): a workflow that cannot run is noise, and it still ran a runner on every label event.
- Give it a new npm token: npm restricts tokens that bypass two-factor authentication for direct publishing from January 2027, and the maintainer does not need the feature now.
- Move the snapshot publish into `release.yml`, where the trusted publisher applies: real work for a feature nobody asked for.

## Consequences

- Older plans and notes that say "verify with `snapshot.yml`" cannot be followed as written ([[ds-css-publishing-approach]], the upstream-gaps roadmap). To try a build outside the repository, build the package and `pnpm pack` it, then install the tarball.
- To restore it: `git show f51e313:.github/workflows/snapshot.yml` is the last version. Decide first how it authenticates; `.github/PIPELINES.md`, "Snapshot releases (removed)", gives the two ways.
- "For now" is the maintainer's word: ask before bringing it back, and before removing the pointer to it.
