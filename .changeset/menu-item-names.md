---
'@ship-it-ui/ui': patch
---

A menu item is now named by its label alone, so a screen reader announces
"Copy" rather than "Copy ⌘C", and a typed letter reaches the item by the first
letter of its label even when it has a character icon. A label that is text,
or text with values in it (`Copy {name}`), is given to Radix as the item's
type-ahead text; an item's own `textValue` still wins.

Changes in behaviour:

- In `MenuItem`, `ContextMenuItem` and `MenubarItem`, an item's icon and
  shortcut hint are no longer part of its accessible name or its type-ahead
  text. An item named "Copy ⌘C" is now named "Copy", with "⌘C" as its
  description; an `aria-describedby` the caller passes is kept, before the
  shortcut.
- A checked `MenuCheckboxItem` draws its tick as an icon instead of the
  character "✓", and is named by its label alone.
