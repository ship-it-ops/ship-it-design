---
type: pattern
status: active
created: 2026-12-14
updated: 2026-12-14
summary: Documenting a component that is the whole page (AppShell)? Give it a route outside the docs layout and show it in iframes of fixed width with DemoFrame. An inline preview nests a second main and never reaches md.
paths:
  [
    apps/docs-site/app/demo/*,
    apps/docs-site/components/docs/DemoFrame.tsx,
    apps/docs-site/components/demo/*,
    apps/docs-site/app/layout.tsx,
  ]
---

# A page-level component is documented in a full-page demo route, shown in frames

## The pattern

Most components are shown on their docs page with `<LivePreview example="…" />`, inline in the article. A component that is a whole page, such as `AppShell`, cannot be shown that way:

- it renders a `<main>` and a skip link, and the docs page already has both, so the preview would nest a second `<main>` and repeat the id `main-content`;
- its fixed and sticky parts would attach to the docs window, not to the preview;
- its `md:` layout follows the width of the window. The docs' text column is about 600px wide, so an inline preview could never show the layout for a wide window.

So a page-level component gets:

1. **A demo component** under `apps/docs-site/components/demo/` that builds a small application from the package.
2. **A route outside the docs layout**, `apps/docs-site/app/demo/<name>/page.tsx`, that renders only that component. The docs site's own frame is applied by `app/(docs)/layout.tsx`, the home page and `app/not-found.tsx`, not by the root layout, so a route under `app/demo/` has no docs frame.
3. **Frames on the docs page**: `DemoFrame` (`apps/docs-site/components/docs/DemoFrame.tsx`) renders an `iframe` of a fixed pixel width inside a focusable, named, scrolling region. Inside an `iframe`, media queries follow the frame's own width. A 1024px frame shows the wide layout and scrolls sideways inside the column; a 375px frame shows the phone layout.
4. **A link to the route**, so the reader can open the demo full page.

## Things to get right

- **The base path.** Build a frame's `src`, and any plain link to the route, from `process.env.NEXT_PUBLIC_BASE_PATH`. The site is deployed under a base path, and nothing adds it to a plain `href`.
- **The frame's width.** Do not cap it with `max-w-full`: a frame that shrinks to the column shows the phone layout.
- **The demo's links.** Use a `LinkProvider` component that behaves like a router's link (see [[a-router-link-has-already-prevented-the-click]]).
- **Checking it.** The build passes even when the docs frame is missing or doubled. Count the docs sidebar's `<aside>` in the built HTML of the home page, a docs page and `404.html` (one each), and none in the demo route. Each built page is one line, so count matches with `grep -o … | wc -l`, not lines with `grep -c`.
- **The local server.** `python3 -m http.server` does not serve `404.html` for an unknown address; open `/404.html` directly.
