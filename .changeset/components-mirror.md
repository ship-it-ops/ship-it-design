---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `Avatar`, `AvatarGroup`, `SplitButton`, `Chip`, `Dialog`, `Field`, `Switch`, `BackLink` and the back button of `Topbar` are mirrored. A left-to-right page is unchanged.

The status dot of an `Avatar` sits at its bottom left. The avatars of an `AvatarGroup` overlap evenly: the first two used to stand apart, and the last one stuck out of the group.

The two segments of a `SplitButton` are square where they meet, with the divider between them, and round at the outer corners. It used to be the other way round.

A `Chip` has its larger padding at the start and its smaller one at the end, where the remove button is, as on a left-to-right page.

The close button of a `Dialog` is in the top left corner, and a long title stays clear of it on that side.

The asterisk of a required `Field` keeps its gap from the label. It used to touch it.

The thumb of a `Switch` rests at the right and moves left when it is turned on.

The default arrow of a `BackLink` and the back arrow of a touch `Topbar` point right, towards the side reading begins on. An `icon` you give a `BackLink` is drawn as you made it.
