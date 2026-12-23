# Ship-It Design System

The official design system and React component library for Ship-It Ops front-end
applications. Single source of truth for design tokens, icons, components,
patterns, and ShipIt-AI-specific composites.

## What's inside

A pnpm + Turborepo monorepo. Eleven publishable packages, three internal
packages, a Next.js docs site, and a test consumer.

```
apps/
  docs-site/                Next.js 16 docs site — MDX, static export to GitHub Pages
  branded-fixture/          A branded test consumer, compiled and tested in CI
packages/
  tokens/         (publish) @ship-it-ui/tokens       — colors, type, spacing, radius,
                                                     shadow, motion, breakpoints, z-index
  icons/          (publish) @ship-it-ui/icons        — IconGlyph + glyph map + SVGR pipeline
  ui/             (publish) @ship-it-ui/ui           — generic components + patterns + hooks
  shipit/         (publish) @ship-it-ui/shipit       — ShipIt-AI domain composites
                                                     (AI surfaces, graph, entity, marketing)
  next/           (publish) @ship-it-ui/next         — Next.js App Router helpers (theme
                                                     persistence without a flash)
  boards/         (publish) @ship-it-ui/boards       — sortable lists and boards (optional)
  markdown/       (publish) @ship-it-ui/markdown     — Markdown renderer and field, Mermaid
                                                     diagrams (optional)
  map/            (publish) @ship-it-ui/map          — MapLibre map primitive (optional)
  cytoscape/      (publish) @ship-it-ui/cytoscape    — Cytoscape graph adapter (optional)
  graph-editor/   (publish) @ship-it-ui/graph-editor — React Flow graph editor (optional)
  graph-tokens/   (publish) @ship-it-ui/graph-tokens — token helpers the graph adapters share
  tsconfig/       (internal) shared TypeScript presets
  eslint-config/  (internal) shared ESLint flat config
  source-guards/  (internal) the source scans the packages' guard tests share
docs/                       Long-form repo docs (architecture, contributing, etc.)
```

Each publishable package has its own `README.md`. `@ship-it-ui/ui` depends on
`@ship-it-ui/tokens` + `@ship-it-ui/icons`; `@ship-it-ui/shipit`, `@ship-it-ui/boards` and
`@ship-it-ui/markdown` depend on `@ship-it-ui/ui` + `@ship-it-ui/icons`. Apps may install only
what they need.

## Tech stack

| Concern              | Choice                                                                           |
| -------------------- | -------------------------------------------------------------------------------- |
| Framework            | React 19 with TypeScript                                                         |
| Styling              | Tailwind CSS 4.1+ (`@theme inline`) over CSS-variable tokens                     |
| Theming              | Dark-first. `:root` is dark; `[data-theme="light"]` opts in.                     |
| Accent system        | OKLCH single-hue knob — `--accent-h` (default `200`) reskins all                 |
| Headless behavior    | Radix UI primitives                                                              |
| Variant API          | `class-variance-authority` + `clsx` + `tailwind-merge`                           |
| Library build        | `tsup` (ESM + CJS + types)                                                       |
| Docs site            | Next.js 16 + MDX (static export)                                                 |
| Testing              | Vitest + `@testing-library/react` + `@testing-library/user-event` + `vitest-axe` |
| Versioning & release | Changesets                                                                       |
| Task orchestration   | Turborepo                                                                        |
| Package manager      | pnpm 9                                                                           |
| Node                 | 24 (see `.nvmrc`)                                                                |

## Getting started

```bash
nvm use                    # Node 24 (per .nvmrc)
corepack enable            # ensures the right pnpm version
pnpm install
pnpm dev                   # docs site dev server on http://localhost:3000
```

## Common scripts

Run from the repo root.

```bash
pnpm build                 # build all packages + docs static export
pnpm test                  # Vitest across every package (turbo-cached)
pnpm test:force            # same as `test`, but bypasses turbo's cache
pnpm typecheck             # tsc --noEmit across the project graph
pnpm lint                  # ESLint
pnpm format                # Prettier write
pnpm format:check          # Prettier check (no writes)
pnpm changeset             # describe a version bump for a PR
```

Per-package: `pnpm --filter @ship-it-ui/ui test`, etc.

## CI

GitHub Actions workflows in `.github/workflows/`:

| Workflow              | Triggers on                         | What it does                                                                                           |
| --------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `ci.yml`              | every PR + push to `main`           | format → lint → typecheck → test → build                                                               |
| `changeset-check.yml` | every PR touching `packages/*`      | fails if a publish-worthy change has no `.changeset/*.md`                                              |
| `snapshot.yml`        | `release: snapshot` label or manual | publishes a `0.0.0-pr-<N>-*` (or `0.0.0-snapshot-*` off main) build to npm under the matching dist-tag |
| `release.yml`         | push to `main` with changesets      | opens "Version Packages" PR; publishes on merge                                                        |

## Where to read next

- **[`docs/architecture.md`](./docs/architecture.md)** — how tokens, icons, ui,
  and shipit fit together; theming model; build pipeline.
- **[`docs/adding-a-component.md`](./docs/adding-a-component.md)** — step-by-step
  authoring guide (components, patterns, and shipit composites).
- **[`docs/design-handoff.md`](./docs/design-handoff.md)** — translating a Figma
  / design-tool handoff into tokens and components.
- **[`docs/contributing.md`](./docs/contributing.md)** — branching, commits,
  PR checklist, Changesets workflow.

## License

[MIT](./LICENSE)
