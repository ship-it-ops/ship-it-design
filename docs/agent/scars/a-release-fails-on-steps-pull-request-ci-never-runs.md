---
type: scar
status: active
created: 2026-12-24
updated: 2026-12-31
summary: Releasing, adding a package or touching release.yml? Publishing is npm trusted publishing per package, with no token; a new package needs one publish by hand first, and its trusted publisher expires unless the workflow publishes through it within two days; changesets/action stays on v1 while the CLI is v2.
paths: [.github/workflows/release.yml, .github/PIPELINES.md, .github/dependabot.yml]
---

# A release fails on steps that pull-request CI never runs

## What happened

The release of 2026-12-23 (#123) passed every check on its pull request and then failed three times on `main`, each time on a step no pull request exercises:

1. **The version pull request was never opened.** A dependabot batch on the branch had moved `changesets/action` to a commit that was v2.1.0 while its comment still said `# v1`. v2 of the action stops with an error on Changesets CLI v2, which this repository uses. Fixed by pinning v1.9.0 again and telling dependabot to ignore that action's major updates (#126).
2. **Nothing approved the version pull request.** It is opened by a bot, the Claude review skips bot pull requests, and `main` requires one approval. The maintainer had it approved from their account after its contents were checked (versions, changelogs and consumed changesets only) (#128).
3. **Three of eleven packages were refused by npm** with `E404 … could not be found or you do not have permission`. Eight packages publish through npm trusted publishing; `@ship-it-ui/map` had never been given a trusted publisher and had relied on the `NPM_TOKEN` secret, and `@ship-it-ui/boards` and `@ship-it-ui/markdown` were new, and a trusted publisher can only be set on a package that exists. The token had expired on 2026-08-18. The release was left half published for about an hour: `map` 0.0.15, still the latest, required exactly the `ui` version before the release.

It was finished by setting `map`'s trusted publisher on npmjs.com and re-running the failed job, and by publishing the two new packages by hand from a clean checkout of the release commit, then giving them trusted publishers and creating their tags and GitHub releases by hand. All eleven packages now have a trusted publisher, and there is no npm token.

## It happened again on 2026-12-31

The next release (#132, version pull request #133) published nine packages and npm refused `@ship-it-ui/boards` 0.0.2 and `@ship-it-ui/markdown` 0.0.2 with the same E404. `npm trust list @ship-it-ui/boards` answered "No trust configurations found". npm's page on trusted publishers says why: a new trusted publisher "must complete its first successful publish within 2 days", and one that does not "expires and can no longer be used or edited". The two set on 2026-12-23 came after the publish by hand and were never used by a run. For about eight hours the published `boards` and `markdown` required exactly the `ui` and `icons` versions before the release.

It was finished by setting both again from a signed-in terminal and re-running the failed job of the Release run, which published the two with provenance and made their tags and GitHub releases. Both records were still listed after that publish. npm's page gives no lifetime for a trusted publisher that a publish has used, and the record it returns has no date in it, so "still listed after its first publish" is the only check there is.

## What follows from it

- A trusted publisher set on a package counts for nothing until a run of `release.yml` has published through it. Give a new package a patch release from the workflow within two days of setting it, and before a release list the record of every package that has not yet published from the workflow: `npx npm@latest trust list @ship-it-ui/<package>`. Since 2026-12-31 all eleven have.
- `.github/PIPELINES.md` has the procedure: "Publishing credentials", "Adding a package" and "Releasing to `latest`". Read them before the release that adds a package.
- A hand-published version has no provenance (provenance is made only in CI). `boards` 0.0.1 and `markdown` 0.0.1 are the two.
- npm's two-factor step needs a terminal and the maintainer's approval in a browser. An agent can run the command through a pseudo-terminal (`script -q /dev/null npm publish …`) and open the link npm prints; the approval stays the maintainer's.
- A new package takes about ten minutes to appear on the registry, and existing ones a few. The Release workflow decides what to publish from the registry, so re-running it too early makes it try again.
- `snapshot.yml` could not publish: it needed a token, there was none, and the packages trust `release.yml` only. It never published successfully, and was removed on 2026-12-24 ([[snapshot-releases-are-removed-for-now]]).
- Check every pinned action against the version in its comment when a batch touches them: `gh api repos/<owner>/<repo>/commits/<sha> --jq .commit.message` shows the release a commit is.

## Tripwire

If you are about to merge a release that adds a package, bumps `changesets/action` or `@changesets/cli`, or changes `release.yml`, stop and check that every package to be published has a trusted publisher on npm and that the action and the CLI are the same major line.

## Do not

- Do not add a package to a release expecting the workflow to create it on npm.
- Do not title a fix to the release pipeline `chore…`: `release.yml` skips those pushes, so the merge would not run it.
- Do not report a release as published from the workflow log alone; read the registry.
