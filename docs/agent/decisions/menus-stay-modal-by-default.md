---
type: decision
status: active
created: 2026-12-28
updated: 2026-12-28
summary: 'An open menu hides the rest of the page from assistive technology and axe reports aria-hidden-focus. Do not flip the default to modal={false}: it changes outside clicks and scrolling in every app. Document the prop inst…'
paths:
  [
    packages/ui/src/components/DropdownMenu/*,
    packages/ui/src/components/ContextMenu/*,
    packages/boards/src/MoveHandle.tsx,
  ]
---

# DropdownMenu and ContextMenu stay modal by default; an app passes modal={false} itself

## Context

`DropdownMenu` and `DropdownMenuRoot` are Radix's menu root unchanged
(`packages/ui/src/components/DropdownMenu/DropdownMenu.tsx:17` and `:270`), and
Radix menus are modal unless told otherwise. While a modal menu is open, Radix
marks the rest of the page `aria-hidden` and the controls there keep their Tab
stops. axe reports that as `aria-hidden-focus` on any page scanned with a menu
open; it lets the same thing pass for an open dialog, because it knows a modal
dialog and not a modal menu. A branded consumer asked for `modal={false}` as the
default, or for `inert` on what the menu hides.

## Decision

The default stays modal. `modal={false}` already works on both menus and is the
route for an app that scans with axe while a menu is open; the docs say so.

Who decided: the maintainer was shown "keep menus modal by default and document
`modal={false}`" as the recommendation on 2026-12-28 and replied "Go ahead and
move forward with what you believe is best".

## Alternatives considered

- **`modal={false}` as the default:** with it a click outside the menu also acts
  on what is under the pointer, the page scrolls under the open menu, and
  pointer events outside are no longer blocked. Every app using a menu would
  change in a patch release. `ContextMenu` has the same default and would have
  to follow. `packages/boards/src/MoveHandle.tsx` has code and a comment that
  rely on the open menu hiding the page.
- **`inert` on what the menu hides:** the hiding is done inside Radix
  (`hideOthers`), not in this package, so it is not ours to swap.

In practice the reported controls cannot be reached while the menu is open:
Radix prevents Tab inside a menu. That was read from Radix's source, not tried
with a screen reader.

## What would change this

- Radix changes what a modal menu does to the rest of the page.
- A screen reader is shown reaching a hidden control while a menu is open.
- A second consumer asks, and the maintainer accepts the change to outside clicks.
