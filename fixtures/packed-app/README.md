# Packed app

A small Vite app that uses `@ship-it-ui/*` as npm would deliver it. `run.mjs` builds and packs every published package, installs the tarballs in a copy of `app/` outside the repository, and runs each check in `checks/`. It is not a workspace package, and it publishes nothing.

```bash
node fixtures/packed-app/run.mjs                    # everything
node fixtures/packed-app/run.mjs --only types,build # some of the checks
node fixtures/packed-app/run.mjs --no-build         # pack the dist folders as they are
node fixtures/packed-app/run.mjs --keep             # leave the folder and print where it is
```

## Changing a version in the app

The lock file is committed. After changing `app/package.json`, run the script with `--keep` and copy `app/pnpm-lock.yaml` from the folder it prints back to `fixtures/packed-app/app/`. The checksums of the tarballs in it change with every build; that alone is no reason to update it.

## Adding a check

Add a file `checks/<name>.mjs`; `run.mjs` finds it by itself. It exports `name`, the same as the file's, and an async `run({ appDir, packages, repoRoot })` that throws to fail:

- `appDir`: the installed copy of the app.
- `packages`: for each packed package its `name`, its `manifest` as packed, and `dir`, the folder its tarball was unpacked into.
- `repoRoot`: this repository.
