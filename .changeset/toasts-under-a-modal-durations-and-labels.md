---
'@ship-it-ui/ui': patch
---

Behaviour change: a toast that was showing when a dialog or drawer opened now takes clicks, and a click on it leaves the dialog open. Its action and dismiss buttons did nothing until the dialog closed.

`ToastProvider` takes `durations`, how long a toast of each variant stays when it gives no `duration` of its own, and `label`, `viewportLabel` and `dismissLabel`, which replace the text it gives to screen readers.

Behaviour change: a toast with `duration: 0` now stays until it is dismissed. It used to close after 5 seconds.
