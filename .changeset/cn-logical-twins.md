---
'@ship-it-ui/ui': patch
---

`cn()` now treats a left/right class (`ml-4`), its start/end twin (`ms-4`) and the class for both sides (`mx-4`) as the same slot, so the later one wins. This covers margins, padding, insets, border widths and colours, rounded corners, and scroll margins and padding.

Behaviour change: a both-sides class passed in `className` (`px-2`, `mx-0`, `inset-x-0`, `border-x-0`) now replaces a component's start/end class, and a start/end class passed in (`ms-2`) replaces a component's left/right one; in both cases the two used to stay and the component's won. A left/right class passed in (`pl-4`) replaces a component's start/end class too: on a left-to-right page it already won, and the difference shows on a right-to-left page, where the component's class used to stay on the other side. It shows today where a component's classes are already logical, such as the radio item of a menu and the rows of a sortable list.
