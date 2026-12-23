---
'@ship-it-ui/ui': patch
---

Adds `StatusRegion`, a visually hidden `role="status"` element that tells a screen reader about a
change without moving focus. Pass the words in `message`; an empty string announces nothing. The
region is empty when it mounts, in the server's HTML too, takes its message 100ms later, and then
shows each new message in the render that changes it, because a status region filled in the same
moment it is added to the page is often not announced. Keep it in the page and change `message`,
rather than mounting it when there is something to say. The same text twice in a row is announced
once; set an empty message between the two to say it again. It forwards a ref to its `span` and
passes other attributes, such as `className`, through. `clearAfter`, in milliseconds, removes a message that long
after it appears. `DataState` uses it.
