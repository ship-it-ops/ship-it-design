---
'@ship-it-ui/ui': patch
---

An app now ships only the components it imports, where it used to ship the whole library. The exception is the icons: `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` and `IconGlyph` look icons up by name, so an app that uses one of them, or `ThemeModeControl`, which is built on `SegmentedControl`, still ships every icon.

Behaviour change: the files inside `dist` are arranged differently. The import paths are the same: import from `@ship-it-ui/ui` and `@ship-it-ui/ui/theme` as before. Rollup, and Vite without `@vitejs/plugin-react`, print more warnings that `use client` was ignored, one for each file. They are harmless.
