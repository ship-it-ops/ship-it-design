# Customizing Ship-It tokens

The Ship-It DS ships with sensible defaults for color and typography. Consumer apps can re-skin those defaults via a typed config file at the app root, plus pass arbitrary CSS colors to a small set of components for one-off cases.

## Setup

1. **Install the tokens package** (if not already a dependency):

   ```bash
   pnpm add @ship-it-ui/tokens
   ```

2. **Create `ship-it.config.ts` at the repo root:**

   ```ts
   import { defineConfig } from '@ship-it-ui/tokens/config';

   export default defineConfig({
     accentH: 280, // rotate the master accent hue (OKLCH H component)
     color: {
       dark: { panel: '#0d0f14', primary: '#7c3aed', onPrimary: '#ffffff' },
       light: { accent: 'oklch(0.42 0.14 280)', primary: '#6d28d9', onPrimary: '#ffffff' },
     },
     typography: {
       fontFamily: {
         sans: '"Söhne", system-ui, sans-serif',
         heading: '"Söhne Breit", "Söhne", system-ui, sans-serif',
       },
     },
   });
   ```

3. **Run the CLI** (recommend wiring into `prebuild` / `predev`):

   ```bash
   npx shipit build-tokens         # one-shot
   npx shipit build-tokens --watch # re-emit on config changes during dev
   ```

   Suggested `package.json` scripts:

   ```json
   {
     "scripts": {
       "prebuild": "shipit build-tokens",
       "predev": "shipit build-tokens"
     }
   }
   ```

4. **Import the override file in your app entrypoint, AFTER the DS globals:**

   ```ts
   import '@ship-it-ui/ui/styles/globals.css'; // DS defaults
   import './.ship-it/tokens.css'; // your overrides
   ```

   CSS variables on `:root` cascade by source order, so the override import wins. If the config sets a line height for a type step, import the file from your stylesheet instead: see [Line heights](#line-heights).

5. **Commit both `ship-it.config.ts` and `.ship-it/tokens.css`.** The generated file is small and auditable; committing it means a fresh `git clone && pnpm build` works without running the CLI first.

## What can be overridden

**Color** — every semantic role in `colorSemanticDark` and `colorSemanticLight`:
`bg`, `panel`, `panel-2`, `border`, `borderStrong`, `text`, `textMuted`, `textDim`, `accent`, `accentText`, `accentDim`, `accentGlow`, `accentSoft`, `accentSoftText`, `onAccent`, `focusRing`, `primary`, `onPrimary`, `ok`, `warn`, `err`, `info`, `purple`, `pink`, plus on-color foregrounds (`okFg`, `warnFg`, `errFg`, `infoFg`), CTA gradient stops, marketplace semantics (`rating`, `verified`, `sale`), and `accentH`. `okText`, `warnText`, `errText` and `infoText` are not on-color foregrounds: they are the roles for status-coloured words on a surface. Set a status colour and its text role together, `ok` with `okText`, `warn` with `warnText` and `err` with `errText`; the CLI warns when a status colour is overridden without its text role. Colours are set per theme, under `color.dark` and `color.light`; a dark value never applies to the light theme.

**Typography** — `fontFamily.sans` / `.mono` / `.heading`, `fontSize.*`, `fontWeight.*`, `lineHeight.*`, `tracking.*`. `heading` is the family titles use (`font-heading`); it falls back to the sans stack when not set. Most text inside the components reads the type scale, so `fontSize.*` changes component text too. Icon glyphs drawn as characters, and text at a size the scale has no step for, keep pixel sizes, such as the 20px `OTP` digits or the 26px `StatCard` metric; a `fontSize.*` override does not reach them. `lineHeight.*` also takes the type steps: see [Line heights](#line-heights).

**Density** — `density.comfortable` and `density.touch`, each a partial map of the density tokens, written as `--density-comfortable-<key>` and `--density-touch-<key>` on `:root`. A value is a length. See [Density](#density).

**Radius** — `radius.xs`, `.sm`, `.md`, `.base`, `.lg`, `.xl`, `.full`, written as `--radius-<key>` on `:root` for both themes. A value is `0`, a length in `px`, `rem`, `em` or `%`, `calc(...)` or `var(--name)`.

**Shadow** — `shadow.dark` and `shadow.light`, each with `sm`, `base` and `lg`, written as `--shadow-sm`, `--shadow` and `--shadow-lg` for that theme.

The TS schema enforces the closed key set — typos are compile errors. An unknown top-level key is ignored with a warning. To add a brand-new semantic role (e.g., `tier-gold`), fork the tokens package rather than working around the config.

### Line heights

`lineHeight` takes the same step names as `fontSize`, so a step can carry its own line height:

```ts
typography: {
  fontSize: { body: '15px' },
  lineHeight: { body: 1.6 },
},
```

`text-body` then sets both. A step you do not set changes nothing: its class sets only the font size.

Import the generated file from the stylesheet that imports `globals.css`, after it. The path is relative to that stylesheet:

```css
@import '@ship-it-ui/ui/styles/globals.css';
@import './.ship-it/tokens.css';
```

Tailwind reads the line heights of the steps from there. An import from a script sets every other override, but not these.

- A `leading-*` class on the element wins over the step's line height. In `cn(...)` it must come after the size, as in `cn('text-body', 'leading-[1.3]')`: a size that comes later removes it.
- Components that use the class of the step take the line height too, so rows and controls without a fixed height can grow.
- `lineHeight.tight`, `.snug`, `.normal` and `.relaxed` are variables, such as `var(--line-height-tight)`. No `leading-*` class reads them: `leading-tight` is Tailwind's own value.
- The mobile steps (`text-m-*`) and text sized by a density token are not covered.

## Roles

Each colour role has one job. Components read the role, not the colour, so a brand can move one without moving the others:

- **`primary`** is the fill of filled actions (a primary `Button` or `IconButton`, `SplitButton`, `FAB`) and of a control's on state (a checked `Checkbox`, `Switch` or `Radio`, the `Slider` range, the selected `Calendar` day). **`onPrimary`** is text and icons on that fill.
- **`accent`** is for marks: dots, underlines, progress bars, carets, borders and strokes. It is never text.
- **`accentText`** is accent-coloured text: links, active navigation rows, eyebrows, check marks. Set it to a shade of your accent that reads as text on `bg`, `panel` and `panel-2`.
- **`focusRing`** is the focus indicator: the `:focus-visible` outline, `ring-focus-ring` and the focus border of text-entry controls. It must reach 3:1 against every surface.
- **`info`**, **`infoFg`** and **`infoText`** are an informational status colour beside `ok`, `warn` and `err`: the fill, text on the fill, and info-coloured text on a surface.
- **Status colours** have a text role for words (`okText`, `warnText`, `errText`, `infoText`) and a base role for icons and dots (`ok`, `warn`, `err`, `info`).
- **A graph node** draws in its entity type's mark colour (`colorVar`), which `registerEntityType` from `@ship-it-ui/shipit` can change.

By default `primary`, `focusRing` and `info` alias the accent, `onPrimary` and `infoFg` alias `onAccent`, and `infoText` aliases `accentText`, so nothing changes until you set one.

A role may be set to another role with `var(--color-<name>)`, using the role's kebab-case CSS name:

```ts
color: {
  light: { focusRing: 'var(--color-accent-text)', info: 'var(--color-primary)' },
},
```

**Tints follow an overridden accent.** When you set `accent` to a colour that does not use `var(--accent-h)`, the build derives `accentDim`, `accentGlow` and `accentSoft` from it, as translucent mixes at the default tokens' strength for that theme, unless you set them yourself; `accentSoftText` follows `accentText` when only `accentText` is set. A key you set is never replaced.

**Warnings.** `shipit build-tokens` prints a line starting with `!` for a problem that does not stop the build:

- `color.<theme>.accent is overridden but accentText is not` — accent-coloured text keeps the default hue, which may not match or read on your surfaces. Set `accentText` to a text-safe shade of your accent.
- `color.<theme>.<role> is overridden but <role>Text is not` — for `ok`, `warn` or `err`: status-coloured words keep the default colour. Set the text role to a text-safe shade.
- `Unknown config key "<key>" is ignored.` — a top-level key the config does not know, often a typo.

An invalid value is an error, not a warning: the build stops and names the key. A value containing `;`, `{`, `}` or `/*` is always rejected.

**A shadow of `none` is written as `0 0 #0000`.** Components compose `--shadow` into one `box-shadow` list with rings and inset shadows. `none` inside that list makes the whole declaration invalid, which removes the focus ring with it. A transparent zero shadow draws nothing and keeps the list valid.

## Checking contrast

```bash
npx shipit build-tokens --check
```

`--check` builds both themes from the defaults and your config, then measures:

- every text role (`text`, `textMuted`, `textDim`, `accentText`, `okText`, `warnText`, `errText`, `infoText`) on `bg`, `panel` and `panel-2`;
- `accentText` on `accentDim` and `accentSoftText` on `accentSoft`, each laid over every surface;
- text on each solid fill: `onPrimary` on `primary`, `onAccent` on `accent`, `okFg` on `ok`, `warnFg` on `warn`, `errFg` on `err`, `infoFg` on `info`;
- `primary`, `focusRing`, `ok`, `warn`, `err` and `info` against `bg`, `panel` and `panel-2`;
- text on the tints that components draw, reported apart: see [Text on tints](#text-on-tints).

Text must reach **4.5:1** (WCAG 1.4.3); fills and the focus ring must reach **3:1** (WCAG 1.4.11). `accent` against a surface is not measured, because `accent` is for marks rather than text or controls; if a mark in your app must stand out on its own, check it yourself.

The check reads hex, the fourteen basic colour keywords the config accepts (such as `black`, `white`, `red`), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `hwb()`, `oklch()`, `transparent`, `color-mix(in oklab | oklch | srgb, <colour> P%, transparent)`, and `var(--color-<name>)` aliases to another role. It cannot read other forms, such as `lab()`, `lch()` or `color()`. A pair it cannot read is printed with `?` and fails the check, unless you pass `--allow-unverified`.

It prints each failing pair (`✗`) and each unreadable pair (`?`), then a summary line, which is the last line of the report:

```
contrast: 108 pairs, 0 failing, 0 unverified
```

and exits 1 when any of these pairs fails or cannot be read. The check runs even when there is no config file, and after each rebuild under `--watch`.

`--check`, `--strict-tints`, the step names under `typography.lineHeight`, and the `primary`, `onPrimary`, `info`, `infoFg`, `infoText`, `radius`, `shadow` and `typography.fontFamily.heading` keys need the release of `@ship-it-ui/tokens` that follows 0.0.10. An older CLI rejects `--check` or `--strict-tints` as an unknown argument, and an older config type rejects the new keys. **A run that does not print a `contrast:` summary line checked nothing.**

### Text on tints

Badges, banners and listing cards put status text on a tint: the status colour at a low opacity over the surface behind it. `--check` measures these over `bg`, `panel` and `panel-2` in both themes:

- **15%**, as in badges: `okText`, `warnText`, `errText` and `infoText`, each on its own colour;
- **18%**, as in banners: the same four, and `accentText` on `accent`;
- **25%**, as in listing cards: `okText` and `warnText`.

It prints a line starting with `~` for each pair below 4.5:1 and a `?` line for each it cannot read, then a `tints:` summary, all before the lines above:

```
~ light: okText on 25% ok over panel-2 4.37:1 (below 4.5:1)
tints: 66 pairs, 1 below 4.5:1, 0 unverified
```

These lines do not change the exit code. To make them count, add `--strict-tints`:

```bash
npx shipit build-tokens --check --strict-tints
```

The command then also exits 1 when text on a tint is below 4.5:1, or cannot be read and `--allow-unverified` is not given. `--strict-tints` without `--check` is an error.

## Names shared with Tailwind

Some of our steps have the name of a Tailwind step and another value. The class compiles either way, so the difference shows only on the page.

**Spacing**, for every class that takes a step (`p-`, `m-`, `gap-`, `h-`, `w-`, `leading-` and the rest):

| Step             | Here                       | Tailwind's |
| ---------------- | -------------------------- | ---------- |
| `1` to `4`       | 4px, 8px, 12px, 16px       | the same   |
| `5`              | 22px                       | 20px       |
| `6`              | 28px                       | 24px       |
| `8`              | 40px                       | 32px       |
| any other number | Tailwind's multiple of 4px | the same   |

So `7` (28px) equals `6`, and `9` (36px) is smaller than `8`. Where you need Tailwind's value, write it out: `p-[20px]`. Spacing is not part of the config.

**Letter-spacing**:

| Class              | Here    | Tailwind's |
| ------------------ | ------- | ---------- |
| `tracking-xtight`  | -0.9px  | none       |
| `tracking-tighter` | -0.05em | the same   |
| `tracking-tight`   | -0.3px  | -0.025em   |
| `tracking-normal`  | 0       | the same   |
| `tracking-wide`    | 1.4px   | 0.025em    |
| `tracking-wider`   | 0.05em  | the same   |
| `tracking-widest`  | 0.1em   | the same   |
| `tracking-xwide`   | 1.8px   | none       |

Ours are lengths in px, so they do not grow with the text. `tracking.*` in the config changes them.

## Theme scopes

`data-theme="dark"` or `data-theme="light"` on any element themes its subtree, not only on `<html>`:

```tsx
<section data-theme="dark" className="bg-bg">
  {/* dark tokens here, whatever the page theme */}
</section>
```

- The scope sets the text colour and `color-scheme`, but not the background. Give the scoped element a surface (`bg-bg`, `bg-panel`) if it should look like its theme.
- Content rendered in a portal, such as menus, tooltips, popovers, dialogs and toasts, is attached to `<body>`, outside the scope, and takes the root theme. Pass `data-theme` to that content (on its content or portal element) when it should match the scope.
- The `@ship-it-ui/cytoscape` and `@ship-it-ui/graph-editor` canvases read the theme from the document element, so they also take the root theme inside a scope.

## Density

`data-density` on any element sets the size of the density-aware controls inside it: `comfortable` (the default), `touch`, or `auto`, which is touch when the device's main pointer is coarse. The nearest element with the attribute wins. Content portalled to `<body>` takes the document's density, so for a whole app put the attribute on `<html>`. The docs site's Touch & density page lists which components follow it.

Each size is a token with two values. Components read one resolved variable, such as `--control-h-md`, and it has two sources, `--density-comfortable-control-h-md` and `--density-touch-control-h-md`. Override the sources with the `density` key:

```ts
export default defineConfig({
  density: {
    comfortable: { controlHMd: '36px' },
    touch: { controlHMd: '48px' },
  },
});
```

- Values are lengths. The source variables are not declared by default; setting one replaces the token's default.
- An override takes effect on `:root`, or on an element that also carries `data-density`. To restyle one region in CSS, give it `data-density` and set the source variables there, or set a resolved variable such as `--control-h-md` directly on it.
- A radius or type token overridden on a region that has no `data-density` no longer reaches the density-aware controls inside it.
- The token families are `control*` (`Button` and the buttons built from it: height, horizontal padding, text, gap and corner radius), `iconControl*` (the glyph size and corner radius of `IconButton`), `field*` (`Input`, `Select`, `NumberInput`), `search*`, `chip*`, `card*`, `switch*`, `check*` (`Checkbox` and `Radio`), `radioDot` and `controlLabelText`. The `control*` heights (`controlHSm`, `controlHMd`, `controlHLg`) also set the height and width of `IconButton` and the size of `Pagination`'s page buttons; an `iconControl*` override never changes an `IconButton`'s height. The full list is the exported `density` object in `@ship-it-ui/tokens`.

## Upgrading

After upgrading `@ship-it-ui/tokens`, run `shipit build-tokens` and commit the regenerated override file. Theme scopes and the light-theme fix depend on its new selectors: the file now writes dark values under `:root:not([data-theme='light'])` and `[data-theme='dark']`, and light values under `[data-theme='light']`. An override file generated by an older CLI writes dark values under bare `:root`, which leaks them into the light theme and does not reach a dark scope.

## Output location

Default: `.ship-it/tokens.css` at the repo root.

To relocate (e.g., co-locate with your other styles or rename to fit a convention):

```ts
export default defineConfig({
  // ...
  output: './app/styles/shipit-overrides.css',
});
```

## Per-component one-off overrides

Some components accept a `color` prop for situations where you legitimately need a one-off color (a brand color on a tier badge, a per-user avatar accent) without polluting global tokens:

```tsx
<Badge color="#7c3aed">Premium</Badge>
<StatusDot color="oklch(0.7 0.2 280)" />
<Avatar name="Alex" color={user.brandColor} />
<Rating value={4.5} readOnly color="#f59e0b" />
```

**Supported components:** `Badge`, `Tag`, `Chip`, `StatusDot`, `Rating`, `Avatar`.

When both `color` and the semantic variant prop (`variant` on Badge, `state` on StatusDot) are set, `color` takes precedence at runtime — the variant is ignored. The two are not type-level exclusive: passing both typechecks. Invalid colors fall back to the default variant in both dev and prod; in dev, the component also logs a `console.warn` naming the offending value.

The prop is intentionally a distinct name (rather than overloading `variant`) so it's greppable in PR review and easy to lint against with `no-restricted-syntax` if your team wants to restrict the escape hatch.

## Foot-guns

**On-color foreground pairs are not auto-recomputed.** If you override `--color-ok` to a darker green, `--color-ok-fg` (which assumes a bright `ok`) may no longer contrast correctly. Solutions:

- Override both `ok` and `okFg` together when you change the lightness significantly.
- Or change only the hue/chroma within the same lightness band — the existing foregrounds will still pass contrast.

The same caveat applies to `--accent-h`: rotating the hue keeps the accent ramp internally consistent, but the accent-derived light/dark contrasts can drift at extreme hues.

**Overriding `fontFamily.sans` or `fontFamily.heading` does not load the font.** The DS self-hosts Geist via `@fontsource-variable`. When you swap to a different font, you're responsible for loading it (`next/font`, `@fontsource`, CDN, custom `@font-face`). The CLI does not check for a matching `@font-face`: a font that is not loaded silently falls back to the next family in the stack.

**`globals.css` still ships the DS fonts when you use your own.** Import `@ship-it-ui/ui/styles/globals.no-fonts.css` in its place to leave them out, and name your fonts with `typography.fontFamily`. `font-mono` and the three display families (`font-display-tech`, `font-display-bold`, `font-display-serif`) then have no file either, so each falls to the next family in its stack unless your app loads one.

## Reference

- Token modules: [`packages/tokens/src/`](../packages/tokens/src/)
- Config type: [`packages/tokens/src/config.ts`](../packages/tokens/src/config.ts)
- Sparse emitter: [`packages/tokens/src/emit-sparse.ts`](../packages/tokens/src/emit-sparse.ts)
- Spec: [`docs/superpowers/specs/2026-05-25-tokens-customizability-design.md`](./superpowers/specs/2026-05-25-tokens-customizability-design.md)
