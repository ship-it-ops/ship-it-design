---
'@ship-it-ui/ui': patch
---

New `TextLink` and `BackLink` for links in running text. `TextLink` renders through `Anchor`, so an
internal path goes through the app's `LinkProvider`, and comes in three looks: `default` (accent
text, underlined), `muted` (quiet until hovered) and `plain` (the colour of the text around it,
underlined on hover). With `external` it opens in a new tab with `rel="noopener noreferrer"`, shows
an external-link mark and adds "(opens in a new tab)" to the link's name, which `externalLabel`
changes; a `target` or `rel` you pass is kept. Its classes are exported as `textLinkStyles`.
`BackLink` is a muted `TextLink` with a leading arrow, such as "Back to projects", named by its
children alone; `icon` replaces the arrow. In forced-colours mode a focused `TextLink` shows an outline, and in right-to-left text the gap
before the external-link mark stays on the side of the link's words.
