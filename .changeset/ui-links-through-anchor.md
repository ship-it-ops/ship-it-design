---
'@ship-it-ui/ui': patch
---

Links rendered by `NavItem` (Sidebar), `NavBar` items and dropdown items,
`Crumb`, `CardLink`, `ListingCard` and `ListingDetail` now go through
`Anchor`. Inside a `LinkProvider`, their internal links render the app's
router link and navigate without a page reload; external links, hash links
and links that open elsewhere stay plain `<a>` elements. Without a provider
nothing changes: they render the same `<a>` as before.
