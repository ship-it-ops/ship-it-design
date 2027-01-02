---
'@ship-it-ui/ui': patch
---

`cn()` now treats a left/right class (`ml-4`), its start/end twin (`ms-4`) and the class for both sides (`mx-4`) as the same slot, so the later one wins. This covers margins, padding, insets, border widths and colours, rounded corners, and scroll margins and padding.

Behaviour change: a left/right or both-sides class passed in `className` (`pl-4`, `px-2`, `mx-0`, `inset-x-0`, `border-x-0`) now replaces a component's start/end class, where both used to stay and the component's won; and a start/end class replaces a component's left/right one. It shows today where a component's classes are already logical, such as the radio item of a menu and the rows of a sortable list.
