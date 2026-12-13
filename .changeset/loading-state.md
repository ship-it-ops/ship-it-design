---
'@ship-it-ui/ui': patch
---

Adds `LoadingState`, what a region shows while its data is on the way: a spinner
and a label (default `'Reading your world.'`) announced as one `role="status"`
region. `layout="block"` (the default) centres them in the area it is given;
`layout="inline"` puts them in a row beside text or in a table cell. `size` sets
the spinner and the label together, `hideLabel` keeps the label for assistive
technology only, and `delayed` keeps the state invisible for its first 400ms so a
fetch that returns at once does not flash a spinner. A component that keeps its
own status region mounted passes `announce={false}` so the loading state is not a
second region.

`Spinner` takes `decorative`. When it is true the spinner has no role and no
label and is hidden from assistive technology, for a spinner inside something
that already says it is loading. A spinner without it is unchanged.
