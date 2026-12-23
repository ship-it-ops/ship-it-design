---
type: scar
status: active
created: 2026-12-12
updated: 2026-12-12
summary: A docs page with a mistyped example or component name still builds (grep the built site for the two error messages), and the unlayered .docs-prose rules beat component styles inside live examples
paths: [apps/docs-site/app/globals.css, apps/docs-site/components/docs/*]
---

# The docs build passes with a broken example, and the page styles reach into examples

## What Happened

Both were found by the review of plan [[page-states-links-and-page-header]] on
2026-12-12, before anything was built, by reading the docs site's code.

**A broken page still builds.** `LivePreview`
(`apps/docs-site/components/docs/LivePreview.tsx`) renders the words "Unknown
example" for a name that is not in the registry, and `PropsTable` renders "No
props metadata" for a component with no generated props. Neither throws, so
`next build` succeeds and lists the route. Seven existing pages already show
the second message, because their components declare no props of their own
(context-menu, dropdown-menu, kbd, popover, radio, the graph editor, the map).

**The page's text styles reach into live examples.** Every docs page is
rendered inside `<article class="docs-prose">`, and the rules for it in
`apps/docs-site/app/globals.css` are in no cascade layer. Tailwind's utilities
are in `@layer utilities`, and an unlayered rule beats a layered one whatever
its specificity, so wrapping the selectors in `:where()` did not protect the
examples as the old comment claimed. A link drawn by a component inside an
example was accent-coloured with a bottom border; a component's `h3` took the
page's heading size and margins. The components were right and the previews
showed them wrongly.

## Tripwire

A docs task whose only check is "the docs build succeeds"; a new component that
draws a link, a heading, a list, a table or a paragraph and looks different in
its docs example than in a test.

## Why It Hurt

It would have: the plan's final check compared looks in the browser, and
`TextLink`'s three looks would all have rendered alike on the docs page, for a
reason no task owned.

## What To Do Instead

- After a docs build, from the repository root:

  ```bash
  grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l    # 0
  grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l  # 7 today
  ```

  A props table also renders the caption "Props for <name>", which can be
  grepped to show a page really has the table it should.

- The pane an example is rendered in has the class `docs-preview`, and the
  eight `.docs-prose` rules for `a` and `h1` to `h4` end in
  `:not(:where(.docs-preview *))` (commit `4ad4e07`). The rules for paragraphs,
  lists, tables, code and the inherited 14px font size still reach into
  examples; that was left as a non-goal. Extend the same exclusion if a
  component needs it.
- Seen and left alone: `.docs-prose :where(li::marker)` compiles to an empty
  `:where()` in the built CSS, so the list-marker colour rule probably does
  nothing.
- An example is shown in a centred flex row about 550px wide (wider on a wide
  window). Give an example's root `w-full` when it should fill the pane.

## Related

- [[page-states-links-and-page-header]]: the plan whose T12 made the change
- [[docs-props-data-is-stale-after-a-cached-build]]: the other docs-build trap
