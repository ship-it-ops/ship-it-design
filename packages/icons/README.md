# @ship-it-ui/icons

Iconography for the design system. Icons are curated from [Iconify](https://iconify.design/)
sets via a typed manifest, with an SVGR escape hatch for bespoke SVGs. The
primary consumer surface is `<IconGlyph name="…" />`; `<Glyph icon={…} />` draws
an icon that you import by itself.

## How this fits in

Part of the [Ship-It Design System](../../docs/architecture.md). See the
architecture overview for how `@ship-it-ui/tokens`, `@ship-it-ui/icons`,
`@ship-it-ui/ui`, and `@ship-it-ui/shipit` compose.

## How it works (Iconify manifest — canonical path)

```
src/icon-manifest.ts        scripts/build-icon-data.ts        committed, drift-tested
────────────────────        ──────────────────────────        ─────────────────────────────────────
github: ['lucide',          ──► pull body/viewBox from   ──►  src/glyphs.ts  export const github
  'github']                     @iconify-json/<set>
instagram: ['simple-icons', ──►                          ──►  src/logos.ts   export const instagram
  'instagram']
                                                              src/icon-data.ts  iconData: both sets by
                                                                name, logos as "logo:instagram"
```

`src/icon-manifest.ts` is the source of truth. It maps semantic names to Iconify
`[collection, icon]` tuples across four sets:

- **`lucide`** — stroke-based UI primitives (the default)
- **`ph`** ([Phosphor](https://phosphoricons.com/)) — softer variants when Lucide's hairlines feel wrong
- **`simple-icons`** — brand logos (GitHub, Slack, Instagram, …)
- **`solar`** (Solar, by 480 Design) — rocket variants and the car suspension

It exposes two maps: `glyphManifest` (semantic UI icons → `<IconGlyph name="…" />`)
and `logoManifest` (brand logos → `<IconGlyph kind="logo" name="…" />`).
The `GlyphName` / `LogoName` types are derived from these maps, so adding an
entry expands the typed `name` prop automatically.

> **Deprecated alias:** the brand-logo map was formerly `connectorManifest` and
> the category was `kind="connector"`. Both still work (`connectorManifest`,
> `ConnectorName`, and `kind="connector"` resolve to the same icons) but are
> `@deprecated` and will be removed at 1.0 — prefer `logoManifest` / `LogoName`
> / `kind="logo"`.

`scripts/build-icon-data.ts` reads the manifest, pulls each referenced icon from
the corresponding `@iconify-json/*` devDep, and writes three **committed** files:
`src/glyphs.ts` and `src/logos.ts`, with one `{ body; viewBox; width; height }`
export per icon, and `src/icon-data.ts`, whose `iconData` holds the same objects
by name. A `vitest` drift test (`scripts/build-icon-data.test.ts`) regenerates
the same content in-memory and byte-diffs it against the committed copies, so the
manifest can never silently desync from the data.

## Using an icon

Use `IconGlyph` when the name comes from data:

```tsx
import { IconGlyph } from '@ship-it-ui/icons';

<IconGlyph name={item.icon} className="text-accent size-4" />
<IconGlyph kind="logo" name={source.logo} className="size-5" />
```

It can be asked for any name, so a single `IconGlyph` ships all the icons, about
180 kB gzipped. When you know the icon, import it and draw it with `Glyph`, which
ships only that icon:

```tsx
import { Glyph } from '@ship-it-ui/icons/glyph';
import { caretDown } from '@ship-it-ui/icons/glyphs';
import { instagram } from '@ship-it-ui/icons/logos';

<Glyph icon={caretDown} className="text-accent size-4" />
<Glyph icon={instagram} label="Instagram" className="size-5" />
```

Import `Glyph` from `/glyph` as above: an import from the root of the package can
bring all the icons with it. Both components draw the same SVG and take the same `size`, `label` and `<svg>` attributes.
The exports have the names of the manifest. `package` is a reserved word in
JavaScript, so give it another name as you import it:
`import { package as packageIcon } from '@ship-it-ui/icons/glyphs'`.

For non-React surfaces (cytoscape `background-image`, canvas, Mermaid), call
`iconToSvgDataUrl(name, options)` to get a ready `data:image/svg+xml;…` URL.

## Licences

The code of this package is MIT. The icons keep the licences of their sets, which
[`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md) in the package lists with
their authors. An app that ships the icons passes these notices on, for example on
a page of credits. The logos are trademarks of their owners, and some have a licence
of their own: check the notices and the owner's brand rules before you use one.

## Adding an icon

1. Find the icon on [icon-sets.iconify.design](https://icon-sets.iconify.design/)
   in one of the in-use collections (`lucide`, `ph`, `simple-icons`, `solar`).
2. Add an entry to `glyphManifest` (semantic UI icon) or `logoManifest`
   (brand logo) in `src/icon-manifest.ts`, e.g. `instagram: ['simple-icons', 'instagram']`.
3. Regenerate the committed data: `pnpm --filter @ship-it-ui/icons icons:sync`
   (or the full `build`). The codegen throws if a slug doesn't exist in its
   collection, or if the name is not a JavaScript identifier. For an icon from
   `simple-icons`, first look it up in `data/simple-icons.json` of the npm package
   `simple-icons`, in the version that `licences/simple-icons.json` names. Record its
   `license` there if it has one, or `null` if that version does not have the icon.
4. Commit `src/icon-manifest.ts` **and** the regenerated `src/glyphs.ts` or
   `src/logos.ts`, `src/icon-data.ts` and `THIRD-PARTY-NOTICES.md`. CI's drift tests
   fail if you forget the regenerate.

Need a collection that isn't installed yet? Add the `@iconify-json/<set>` devDep
first, then reference it from the manifest, and add the notice its licence asks for
to `scripts/build-notices.ts`, which throws for a set without one.

## SVGR escape hatch (bespoke SVGs)

For one-off art that isn't in any Iconify set, the SVGR pipeline under
`scripts/build.ts` is still wired:

1. Drop a clean kebab-case SVG into `src/svg/` (e.g. `my-logo.svg`) — no fixed
   `width`/`height` on the root, uses `currentColor` (or solid `#000`, remapped
   automatically), ideally a 24×24 viewBox.
2. Run `pnpm --filter @ship-it-ui/icons build`. SVGR emits a typed component into
   `src/components/` and re-exports it from `src/svg-icons.ts`.
3. Import the named component: `import { MyLogoIcon } from '@ship-it-ui/icons';`.
4. Commit the SVG and the regenerated `src/svg-icons.ts`. The generated
   `src/components/*.tsx` files are gitignored — CI rebuilds them from the
   committed SVG sources.

`src/svg/` is empty by default; prefer the Iconify manifest unless you genuinely
need custom art.
