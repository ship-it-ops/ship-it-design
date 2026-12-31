---
'@ship-it-ui/ui': patch
---

Closing something that was opened from a sticky header no longer scrolls the page. Focus returned to the button in the header, and the browser scrolled towards the place the header has without `position: sticky`. This covers the phone drawer of `AppShell`, every dialog, drawer and sheet, `Popover`, `MoreFilters`, `DatePicker`, `DateRangePicker`, `DropdownMenu` and `Menubar`. A menu item, link or button that scrolls the page itself as it closes one of these now gets there; the return of focus used to send the page elsewhere. For a button that is not in a sticky box nothing changes: the page still scrolls to it when it is out of view.

Toasts can be reached with F8 from an open `Sheet`, as from the other modal overlays.
