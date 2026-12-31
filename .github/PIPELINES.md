# CI / Release pipelines

How `@ship-it-ui/*` is verified and shipped.

## Topology

| Workflow              | Trigger                                                                                | What it does                                                                                                                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`              | every PR + push to `main`                                                              | Format, lint, typecheck, test, build on Node `[22, 24]`; uploads coverage, the built docs site and the package `dist` folders; then runs the Claude review on the PR.                             |
| `changeset-check.yml` | PRs (label-aware)                                                                      | Fails the PR if `packages/*` changed without an accompanying `.changeset/*.md`.                                                                                                                   |
| `release.yml`         | push to `main`                                                                         | Opens / updates the "Version Packages" PR. When that PR merges, publishes every bumped package to npm through trusted publishing (with provenance), pushes git tags, and creates GitHub releases. |
| `pages.yml`           | push to `main`, PRs touching `apps/docs-site` or the packages it uses, dispatch        | Builds the static docs site (with the repo-name subpath base) and deploys it to GitHub Pages. PR runs build-only.                                                                                 |
| `packed-install.yml`  | PRs touching the packages, the packed app, the lock file or the setup action, dispatch | Packs every published package, installs the tarballs in a small app outside the repository and runs the checks in `fixtures/packed-app/checks`. Publishes nothing.                                |

These workflows share `.github/actions/setup/action.yml` for pnpm + Node +
install, so the pnpm version, Node version, and registry-auth wiring live in
exactly two places (the composite action and `.nvmrc`).

## Supply-chain pinning

Every third-party action reference (`org/repo@<sha>`) is pinned to a full
40-character commit SHA with the version in a trailing comment, e.g.
`changesets/action@a45c4d594aa4e2c509dc14a9f2b3b67ba3780d0d # v1.9.0`. This
defends against the `tj-actions/changed-files`-style attack where a
maintainer (or compromised account) force-pushes a malicious commit onto
the floating major tag — which would otherwise execute under our
`id-token: write` privilege on `release.yml`, the identity npm trusts to publish.
First-party `actions/*` references are pinned the same way for uniformity.

The comment must name the version the SHA really is. On 2026-12-23 a pin whose
comment said `# v1` was `changesets/action` v2.1.0, which stops with an error on
Changesets CLI v2; pull-request CI does not run that step, so it first failed
on `main`, after the release had merged. `changesets/action` stays on v1 for as
long as `@changesets/cli` in `package.json` is v2: move both together.

Dependabot (`.github/dependabot.yml`) opens a single grouped PR with SHA
bumps; that PR is reviewed and merged as time allows. It is told to ignore
major updates of `changesets/action`, for the reason above.

## Publishing credentials

There is no npm token. `release.yml` publishes through npm **trusted
publishing**: each package on npm names this repository and that workflow as
its trusted publisher, and npm exchanges the run's OIDC identity (the
`id-token: write` permission) for a short-lived publish credential. The same
identity signs each tarball's provenance.

Every published package needs this connection, set on npmjs.com under the
package's **Settings → Trusted Publisher**:

| Field                | Value                                      |
| -------------------- | ------------------------------------------ |
| Publisher            | GitHub Actions                             |
| Organization or user | `ship-it-ops`                              |
| Repository           | `ship-it-design`                           |
| Workflow filename    | `release.yml`                              |
| Environment name     | empty (the job uses no GitHub environment) |
| Allowed actions      | "Allow npm publish" ticked                 |

or, from a signed-in terminal with a recent npm:

```bash
npx npm@latest trust github @ship-it-ui/<package> --file release.yml \
  --repository ship-it-ops/ship-it-design --allow-publish --allow-stage-publish --yes
npx npm@latest trust list @ship-it-ui/<package>
```

A package without the connection is refused when the workflow publishes it;
npm answers `E404 … could not be found or you do not have permission`, the same
words it uses for an expired token.

A new connection expires unless the workflow publishes through it within two
days of its creation, and an expired one is no longer listed. Once a publish has
used it, npm states no lifetime for it. Before a release, list the connection of
any package that has not yet been published by the workflow.

Secrets under **Settings → Secrets and variables → Actions** (there is no
`NPM_TOKEN`: the last one expired on 2026-08-18 and the secret was removed on
2026-12-23):

| Secret                    | Used by                     | Notes                               |
| ------------------------- | --------------------------- | ----------------------------------- |
| `GITHUB_TOKEN`            | release, ci                 | Auto-provided by Actions. No setup. |
| `CLAUDE_CODE_OAUTH_TOKEN` | ci (the review job), claude | Signs the Claude action in.         |

## Adding a package

A trusted publisher can only be set on a package that already exists on npm,
so the first version of a new package cannot come from the workflow. Do this
once, after the Version Packages PR that carries the package's first version
has merged:

1. In a clean checkout of that commit: `pnpm install --frozen-lockfile`, then
   `pnpm exec turbo run build --filter=@ship-it-ui/<package>`.
2. In the package folder: `pnpm pack --pack-destination <somewhere>`. `pnpm pack`
   replaces the `workspace:*` ranges with real versions; check the tarball's
   `package.json` and file list.
3. Signed in to npm as a maintainer, from a folder outside the repository:
   `npm publish <tarball> --access public --provenance=false`. Provenance can
   only be made inside CI, so this one version has none. npm asks for a
   two-factor approval in the browser.
4. Wait until `https://registry.npmjs.org/@ship-it-ui/<package>/<version>`
   answers: a new package takes about ten minutes to appear. Re-running the
   Release workflow before that makes it try to publish the package again.
5. Set the trusted publisher (above), then re-run the failed Release job if
   other packages were waiting on it. The publish by hand does not count as its
   first use: release a patch of the package from the workflow within two days,
   or npm expires the connection and the next release is refused for that
   package (this happened to `boards` and `markdown` on 2026-12-31).
6. Create the package's git tag and GitHub release by hand
   (`gh release create '@ship-it-ui/<package>@<version>' --target <release commit>`,
   with the changelog entry as notes): the workflow only makes them for
   packages it publishes itself.

## Local equivalents

Anything CI does, you can run locally to triage a failure before pushing:

```bash
pnpm install
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm changeset status --since=origin/main   # mirrors the changeset gate
node fixtures/packed-app/run.mjs            # mirrors the packed install
```

The packed app's lock file is committed: after changing a version in
`fixtures/packed-app/app/package.json`, run the script with `--keep` and copy
`app/pnpm-lock.yaml` back from the folder it prints.

## Adding a changeset

```bash
pnpm changeset
```

Pick the affected packages, the bump (always `patch` while the packages are at
`0.0.x`), and a short summary, which names a change that existing apps will
notice in a sentence starting "Behaviour change:". The generated file lands in
`.changeset/`; commit it with your PR. The `changeset-check` job blocks merges
that touch `packages/*` without one.

**Skipping the gate.** Apply the `no-changeset` label on PRs that don't ship
(refactors confined to internal tooling, CI changes, doc-only edits). The
gate honors the label.

## Snapshot releases (removed)

There is no snapshot workflow. `snapshot.yml` published one-off `pr-<number>`
builds of a pull request to npm; the maintainer removed it on 2026-12-24, as
snapshot releases are not needed at this time. It had never published
successfully, and it could not have since 2026-08-18: it used an npm token,
which expired, while every package now trusts `release.yml` alone.

To bring it back, start from the last version of the file
(`git show f51e313:.github/workflows/snapshot.yml`) and decide how it
authenticates first. Each package's trusted publisher names `release.yml`, so
npm refuses a publish from any other workflow file: either the snapshot publish
becomes a job in `release.yml`, or it uses a granular npm token with write
access to the `@ship-it-ui` scope, which npm restricts for direct publishing
from January 2027.

## Releasing to `latest`

The release workflow is fully automated. The flow:

1. Author lands changesets via PRs to `main`.
2. `release.yml` watches `main`. As soon as one or more `.changeset/*.md`
   files exist on `main`, it opens a **"Version Packages"** PR. That PR
   bumps versions, regenerates `CHANGELOG.md` files, and deletes the
   consumed changesets.
3. A maintainer approves and merges the Version Packages PR. It is opened by
   a bot, and the Claude review skips bot PRs, so nothing approves it
   automatically, while `main` requires one approval. Check before approving
   that it changes only `package.json` version lines, `CHANGELOG.md` files and
   the consumed `.changeset/*.md` files.
4. The next `release.yml` run sees no pending changesets but does see new
   versions; it runs `pnpm release` (build + `changeset publish`), which:
   - Publishes each bumped package to npm with `--provenance`, through its
     trusted publisher.
   - Pushes a git tag per published package.
   - Opens a GitHub release per published package, sourced from CHANGELOG.

A **"Released the following packages"** summary is appended to the workflow
run for quick verification. Confirm against the registry itself
(`https://registry.npmjs.org/@ship-it-ui/<package>/<version>`), not only the
log: listings lag by a few minutes. The run is safe to re-run after a partial
failure: it publishes only the versions npm does not have yet.

`release.yml` skips a push whose commit message starts with `chore`, except
`chore(release)`. A fix to the release pipeline itself must therefore not be
titled `chore…`, or its merge will not run the workflow.

## Provenance + access

- **Provenance**: enforced two ways. The workflows set
  `NPM_CONFIG_PROVENANCE=true` and each `package.json` declares
  `"publishConfig": { "provenance": true }`.
- **Access**: scoped npm packages default to private. We pin `public` in two
  places (`.changeset/config.json` and per-package `publishConfig.access`)
  so a misconfiguration in one location can't cause a private-by-accident
  publish.

## Ignored packages

`docs-site` (the docs site, deployed to Pages) and `branded-fixture` (a test
fixture app) are never published to npm. They are listed in
`.changeset/config.json`'s `ignore` array. Anything else under `apps/` should
follow the same pattern.

`@ship-it-ui/eslint-config`, `@ship-it-ui/tsconfig` and
`@ship-it-ui/source-guards` are workspace-internal and marked `private: true`,
so `changeset publish` skips them.
