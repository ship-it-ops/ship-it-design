---
'@ship-it-ui/icons': patch
---

Each icon can now be imported by itself, so an app ships only the icons it uses. `@ship-it-ui/icons/glyphs` and `@ship-it-ui/icons/logos` have one export per icon, named as in the manifest, and the new `Glyph` component from `@ship-it-ui/icons/glyph` draws one: `<Glyph icon={caretDown} size={14} />`. It takes the same `size`, `label` and `<svg>` attributes as `IconGlyph` and draws the same SVG. The icon `package` is a reserved word in JavaScript, so import it as `package as packageIcon`.

`IconGlyph` works as before. Use it when the name comes from data: it can be asked for any name, so it ships all the icons, about 180 kB gzipped.
