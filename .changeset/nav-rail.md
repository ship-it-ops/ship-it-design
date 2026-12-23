---
'@ship-it-ui/ui': patch
---

`NavItem` can say what its count means, and `NavItem` and `NavSection` draw
themselves for a navigation rail collapsed to icons inside an application
shell.

- `NavItem` takes `badgeLabel`, the words a screen reader hears for the badge,
  such as "3 unread". The visible badge is then hidden from assistive
  technology and the item is named "Inbox, 3 unread". Without it, the badge is
  read as it is shown, as before.
- Inside an application shell whose rail is collapsed, a `NavItem` shows only
  its icon, or the first letter of a text label when it has none, keeps its
  label as its name, shows the label and its count in a tooltip on hover or
  focus, such as "Inbox, 3 unread", and draws its badge as a dot (none for `0`)
  while a screen reader still hears the count.
  A `NavSection` there draws a thin divider in place of its eyebrow, keeps its
  label for screen readers, renders no icon, `action` or toggle, drops its
  indent, and always shows its items, leaving its open state as it was for when
  the rail expands. In the phone drawer nothing collapses.
- `useNavRail()` returns `{ collapsed, inDrawer }`, so the brand, the account
  slot or an application's own rail rows can adapt to a collapsed rail, for
  example by showing a logo mark instead of the full logo. Outside an
  application shell both are `false`.

Outside an application shell, `NavItem` renders as before, and so does `NavSection`, apart from the
place of a collapsible section's `action`, which has a changeset of its own.
