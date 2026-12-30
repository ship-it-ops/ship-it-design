# @ship-it-ui/ui

The React component library for the Ship-It design system.

## How this fits in

Part of the [Ship-It Design System](../../docs/architecture.md). See the
architecture overview for how `@ship-it-ui/tokens`, `@ship-it-ui/icons`,
`@ship-it-ui/ui`, and `@ship-it-ui/shipit` compose.

## Architecture

```
src/
├── components/          Atomic components (Button, Input, Avatar, Dialog, …)
│   └── Button/
│       ├── Button.tsx           Component + cva variant definitions
│       ├── Button.stories.tsx   Storybook stories (also serve as autodocs)
│       ├── Button.test.tsx      Vitest + Testing Library + vitest-axe
│       └── index.ts             Re-exports the component + types
├── patterns/            Composites of components (Tabs, Combobox, DataTable, …)
├── hooks/               useEscape, useEscapeWithin, useOutsideClick, useTheme,
│                          useThemeMode, useDisclosure, useControllableState,
│                          useKeyboardList
├── theme/               React-free theme controller and pre-paint script
│                          (the `@ship-it-ui/ui/theme` entry)
├── utils/
│   └── cn.ts            clsx + tailwind-merge
├── styles/
│   ├── globals.css           Consumer entry — base + @source at this pkg's dist
│   ├── globals.no-fonts.css  Consumer entry without the fonts — core + the same @source
│   ├── globals.base.css      Shared base — fonts + core
│   ├── fonts.css             The self-hosted fonts
│   ├── globals.core.css      Tailwind, tokens, @theme, base styles
│   ├── globals.workspace.css In-repo entry — base + @source at workspace src
│   └── animations.css        Keyframes (spin, pulse, indeterminate, dialogIn, …)
├── test/
│   └── setup.ts         Vitest global setup (test-setup + vitest-axe + cleanup)
├── test-setup.ts        The stubs jsdom needs (the `@ship-it-ui/ui/test-setup` entry)
└── index.ts             Public API barrel — only re-exports
```

`dist` has the same shape: one ES module per source file, with its `'use client'` where the
source has one, behind a generated `index.js` that names every export and the file it comes from.
A bundler can then leave out the components an app does not import. The CommonJS build is one file
per entry. Import from `@ship-it-ui/ui` (or `@ship-it-ui/ui/theme`, `@ship-it-ui/ui/test-setup`)
only: the files inside `dist` are not part of the API and can move in any release.

`Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` and `IconGlyph`
look icons up by name. An app that uses one of them, or `ThemeModeControl`, which is built on
`SegmentedControl`, ships every icon, about 180 kB gzipped, even when it passes no icon.

## Consuming the styles (Tailwind v4)

Import the stylesheet once at your app entry:

```css
/* your app's globals.css */
@import '@ship-it-ui/ui/styles/globals.css';
```

This sets up the fonts, design tokens, the `@theme` token→utility bridge, and —
critically — a `@source` directive pointing at this package's **compiled output**
(`dist`). Tailwind v4 only generates the utility classes it can find in scanned
files, so without that, the DS components would render **unstyled** (a silent
failure — nothing throws). The published `globals.css` handles `@ship-it-ui/ui`'s
own classes for you.

You must add lines yourself for anything Tailwind can't see from this file:

```css
@import '@ship-it-ui/ui/styles/globals.css';

/* if you also use @ship-it-ui/boards or @ship-it-ui/markdown */
@import '@ship-it-ui/boards/tailwind.css';
@import '@ship-it-ui/markdown/tailwind.css';

/* if you also use @ship-it-ui/shipit */
@source '../node_modules/@ship-it-ui/shipit/dist/**/*.js';

/* your own components that use DS/Tailwind classes */
@source './src/**/*.{ts,tsx}';
```

`@ship-it-ui/boards` and `@ship-it-ui/markdown` ship a `tailwind.css` holding
their own `@source` line, so one `@import` each compiles their classes. It must
be a CSS `@import` in this file, because importing it from JavaScript compiles
nothing.

`@source` paths are relative to the CSS file that contains them.

> **Migration note (from earlier 0.0.x):** previous versions shipped a
> `globals.css` whose `@source` lines pointed at monorepo-relative paths that
> don't exist in a published install, so DS components rendered unstyled for npm
> consumers. The entry is now self-contained for `@ship-it-ui/ui`'s own classes;
> add the `@source` lines above for shipit and your own code. Apps **inside this
> monorepo** import `@ship-it-ui/ui/styles/globals.workspace.css` instead (it
> scans the live workspace `src`).

### Loading your own fonts

`globals.css` brings 20 font files with it: Geist, Geist Mono and the three
display families. If your app loads its own fonts, import the stylesheet without
them, in place of `globals.css`:

```css
@import '@ship-it-ui/ui/styles/globals.no-fonts.css';
```

Everything else in it is the same. Name your fonts with `typography.fontFamily`
in `ship-it.config.ts`:

```ts
typography: {
  fontFamily: {
    sans: '"Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
},
```

`font-mono` and the display families (`font-display-tech`, `font-display-bold`,
`font-display-serif`) have no file either, so each falls to the next family in
its stack unless your app loads one.

## Theming and routing

- **Theming**: brand colours, fonts, radii and shadows through
  `ship-it.config.ts` and `shipit build-tokens`, the `--check` contrast gate,
  and `data-theme` scopes on any element. See
  [Theming](https://ship-it-ops.github.io/ship-it-design/get-started/theming/)
  and [`docs/customizing-tokens.md`](../../docs/customizing-tokens.md).
- **Theme modes**: light, dark and system, stored and set on `<html>` before
  the first paint, through the React-free controller, script and
  `theme-color` helper in `@ship-it-ui/ui/theme`, with `ThemeScript`,
  `useThemeMode` and `ThemeModeControl` from `@ship-it-ui/ui`. See
  [Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/).
- **Routing**: wrap the app in `LinkProvider` with your router's link so the
  links components render navigate without a page reload. See
  [Routing](https://ship-it-ops.github.io/ship-it-design/get-started/routing/).

## Testing an app that uses these components

jsdom leaves out browser features that these components call, so a test that opens a `Select`, for
example, throws. Load the stubs before your tests, with vitest:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['@ship-it-ui/ui/test-setup'],
  },
});
```

or with jest:

```js
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFiles: ['@ship-it-ui/ui/test-setup'],
};
```

List it after a setup file of your own that adds one of these with an `if (!window.matchMedia)` or the
like, or yours finds the stub and does nothing.

It has no dependencies, and adds each of these only where it is missing. In a test that runs without
a `window`, such as one of server rendering, it adds nothing:

- `ResizeObserver` and `IntersectionObserver`, which never report anything.
- `window.matchMedia`, which matches no query.
- `scrollIntoView`, `scrollTo`, `setPointerCapture` and `releasePointerCapture` on elements, which
  do nothing, and `hasPointerCapture`, which returns `false`.

It also stops a false `blur` of the window. jsdom 30.1.0 sends one when focus moves after a focused
element was removed, and menus and lists close on it. jsdom 29.1.1, 30.0.1 and 30.1.1 do not have
the fault. A `blur` that your test sends to `window` without a `relatedTarget` still arrives.

It does not clean up after a test or add matchers. Keep the setup you have for those, such as
`@testing-library/jest-dom`.

## Component anatomy

Every component follows the same shape — open `Button/` to see the canonical example:

| File            | What it contains                                              |
| --------------- | ------------------------------------------------------------- |
| `Component.tsx` | The implementation. Variants via `cva`. Tokens via Tailwind.  |
| `*.stories.tsx` | One story per variant + a "Sizes" / "States" composite story. |
| `*.test.tsx`    | Render, interaction, and `axe` a11y tests.                    |
| `index.ts`      | Re-exports the component and any related types.               |

## Adding a new component

See [`docs/adding-a-component.md`](../../docs/adding-a-component.md) for the
step-by-step guide. In short:

1. Copy `src/components/Button/` and rename to your component.
2. Replace the implementation, story, and tests.
3. Add a re-export line to `src/index.ts`.
4. `pnpm --filter @ship-it-ui/ui test` — make sure tests pass and axe is clean.
5. Run Storybook (`pnpm dev`) and visually verify.
6. `pnpm changeset` — describe the new component as a `minor` bump.

## Conventions

- **Always consume semantic tokens**, never primitive ones. `bg-accent`, not `bg-indigo-600`.
- **Forward refs**. Every component uses `forwardRef` so consumers can attach refs and
  Radix integrations can wire focus management.
- **`asChild` polymorphism**. Use `@radix-ui/react-slot` for components that should be
  able to render as a different element (e.g., a `Link`).
- **A11y is non-negotiable**. Tests assert `axe` violations === 0. Use
  `@testing-library/user-event` (not `fireEvent`) so interactions match real user input.
- **Styling**: Tailwind classes consuming token CSS variables. Keep all variant logic
  inside `cva` — no inline conditional classNames in JSX.
