---
type: open-question
status: answered
created: 2026-12-16
updated: 2026-12-16
summary: 'A focused menu item (DropdownMenu, ContextMenu, Menubar menus) is shown in normal colours only by bg-panel-2 on bg-panel, #16161a on #111113 in dark: far below 3:1. Changing it changes how menus look; the maintainer dec…'
paths: [packages/ui/src/components/DropdownMenu/DropdownMenu.tsx]
---

# Is a focused menu item visible enough in normal colours?

> Answered: Answered and fixed by plan accessibility-defect-fixes on next-release (completed 2026-12-17)

## What is known

In normal colours, the only focus indicator of a highlighted menu item is `data-[highlighted]:bg-panel-2` (`packages/ui/src/components/DropdownMenu/DropdownMenu.tsx:70`; ContextMenu and Menubar's menus use the same pattern) on a menu drawn in `bg-panel`. The tokens are `#16161a` on `#111113` in the dark theme and `#f5f5f3` on `#ffffff` in the light one (`packages/tokens/styles/tokens.css:129-130`, `:182-183`): a few levels per channel, far below the 3:1 non-text contrast WCAG 1.4.11 asks of a focus indicator. Forced colours are fine: those items already show an outline there (`84c79f2`).

## How it was found

The planning prototype for [forced-colours-focus-outline](../plans/forced-colours-focus-outline.md) opened every overlay a docs preview launches (2026-12-16). In normal colours, six menu items showed no measurable change on focus; nothing else inside an overlay failed. That plan leaves menus as they are, since changing them changes how menus look in normal colours, and its sweep exempts menu items inside an opened overlay in normal colours, pointing here.

## Who can answer

The maintainer: whether to give highlighted menu items a stronger indicator in normal colours (a stronger background, a ring, or an outline), and in which themes. If they do, remove the sweep's menu-item exemption in `apps/docs-site/scripts/focus-sweep.mjs`.

## Answer

The maintainer decided on 2026-12-16 to add a ring, in both themes, and to give the same indicator to every list whose focused item showed only a background tint. Built by plan [accessibility-defect-fixes](../plans/accessibility-defect-fixes.md) (`68625dd`): the highlighted item of `DropdownMenu`, `ContextMenu` and `Menubar`, `Select`'s item, and the active option of `Combobox` and `CommandPalette` now draw a 2px inset ring in the focus-ring colour (`ring-2 ring-inset ring-focus-ring`) besides the tint, which stays, as do the forced-colours outline classes. The sweep's menu-item exemption is removed, and `apps/docs-site/scripts/highlight-check.mjs` opens each of the six lists by keyboard in the dark and light docs themes and checks that the focused item draws the ring.
