# branded-fixture

A private test app that uses the design system the way an outside app with its own brand would. The brand in `ship-it.config.ts` is invented for this fixture.

`pnpm test` runs `shipit build-tokens --check` on the brand and on a broken config in `bad-config/`, then compiles `app.css` against the built `@ship-it-ui/ui` output and looks for the brand's rules. `pnpm typecheck` checks `app.tsx`, a page that uses the roles, a dark scope and `LinkProvider` through the package entry. CI fails when the brand path breaks.

The config also overrides a control size for each density and one type-scale step, `titleSm`. The test finds those overrides as source variables in the generated file, and finds the default `data-density='touch'` rule and the `text-title-sm` utility that read them in the compiled stylesheet.

The app is never published, and changesets ignores it.
