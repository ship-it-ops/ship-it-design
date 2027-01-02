---
'@ship-it-ui/ui': patch
---

Behaviour change, right-to-left pages: `Timeline`, `ActivityTimeline`, `DatePicker`, `DateRangePicker`, `ListingCard` and `ListingDetail` are mirrored. A left-to-right page is unchanged.

In a `Timeline` and an `ActivityTimeline`, the rail and the markers are on the right, and the events are to their left. In an `ActivityTimeline`, the time of an event is at the left end of its row.

In a `DatePicker` and a `DateRangePicker`, the text of the trigger is aligned to the right, beside its icon. A `DateRangePicker` still writes `→` between its two dates: dates in Latin letters and digits read left to right on any page, so the arrow points from the first date to the second.

In a `ListingCard`, the verified badge and the `flag` are in the top right corner of the photo, and the favorite button and the photo counter are in the top left.

In a `ListingDetail`, the `flag` is in the top right corner of the photo and the photo counter is in the top left. The button that opens the photo viewer is in the top right corner of the photo, and in the bottom left in the `spec` variant. The close button is in the top left corner of the dialog. The dialog stays centred.
