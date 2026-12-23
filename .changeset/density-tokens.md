---
'@ship-it-ui/tokens': patch
---

Density tokens: every size that differs between comfortable and touch density
(control heights, padding, gaps, text sizes and radii; field, search, chip,
card, switch, checkbox and radio sizes) is now a token with a comfortable and
a touch value, exported as `density` and emitted as one variable each, such as
`--control-h-md`.

The value is picked by the nearest `data-density` attribute, on `<html>` or on
any element, so density can be set for a page or for one region:

- `data-density="comfortable"` gives the comfortable values. It is also the
  default where no attribute is set.
- `data-density="touch"` gives the touch values.
- `data-density="auto"` follows the main pointer: touch values on a device
  whose main pointer is coarse, comfortable values otherwise.

Each token can be overridden per density through a source variable:
`--density-comfortable-<name>` sets the comfortable value and
`--density-touch-<name>` the touch value, for example
`:root { --density-touch-control-h-md: 48px; }`. Set these rather than the
resolved variable (`--control-h-md`), which the density rules declare. A source
variable set on `:root` reaches every density scope below it.
