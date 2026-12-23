---
'@ship-it-ui/shipit': patch
---

`Footer` column links and `NotifRow` rows with an `href` now render through
`Anchor`. Under a `LinkProvider`, internal links navigate through the app's
client-side router instead of reloading the page; links with
`target="_blank"` stay plain anchors and keep their `rel`. Without a provider
nothing changes.
