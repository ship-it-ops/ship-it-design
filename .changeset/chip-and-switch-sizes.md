---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

Three density sizes are corrected:

- The touch `Chip` is 32px tall, as its documentation says. It rendered 40px.
  The `chipH` touch value (`--chip-h` under `data-density="touch"`) is now
  `32px`.
- The medium `Switch` track is 20px tall at comfortable density, leaving the
  16px thumb a 1px margin on every side. It rendered 22px. The `switchTrackHMd`
  comfortable value (`--switch-track-h-md`) is now `20px`.
- The touch medium `Switch` thumb travels 20px when checked, so it no longer
  overlaps the right edge of the track by 1px. The `switchTravelMd` touch value
  (`--switch-travel-md` under `data-density="touch"`) is now `20px`.
