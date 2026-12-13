---
'@ship-it-ui/ui': patch
---

`PageContainer` and `PageHeader` are the two pieces an application page starts
with. `PageContainer` centres a page's content in a column capped at 720px
(`width="narrow"`), 1080px (the default), 1440px (`wide`) or not at all
(`full`), padded from the screen's edges unless `padded={false}`; it renders no
landmark, so it goes inside the application's own `<main>`. `PageHeader` renders
the page's title as an `h1` (or the level given with `titleAs`) at one of three
sizes, with an optional back link, breadcrumbs, eyebrow, description, meta row,
actions and content below such as tabs. The actions sit beside the title when
there is room and wrap under it when there is not. Its root is a `div`, so it
adds no second `banner` landmark to a page that has a top bar.
