---
'@ship-it-ui/ui': patch
---

Behaviour change: at touch density the box of `Combobox` and the triggers of `DatePicker` and `DateRangePicker` are now at least 52px high, with 15px text, and the options of a `Combobox` are at least 44px high. At comfortable density they look as before.

`Combobox`, `DatePicker`, `DateRangePicker` and `SearchInput` take `size`: `'sm'`, `'md'` or `'lg'`. It gives them the height, side padding, text size and corners of a `Select` or an `Input` of the same `size`, so that they line up in a row. Without it `SearchInput` is unchanged.

`Combobox` takes `className`, which goes on its outermost element, beside `width`.

Behaviour change: `SearchInput` no longer passes the native `size` attribute, a number of characters, to its input. Use `width` to set how wide it is.
