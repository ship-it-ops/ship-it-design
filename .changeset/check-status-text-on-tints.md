---
'@ship-it-ui/tokens': patch
---

`shipit build-tokens --check` now also reports status and accent text on the tints that badges, banners and listing cards draw. It prints a line starting with `~` for each pair below 4.5:1, and a `tints:` summary before the `contrast:` line. These lines do not change its exit code.

The new flag `--strict-tints`, used with `--check`, makes them count: the command then exits with 1 when text on a tint is below 4.5:1, or when a colour cannot be read and `--allow-unverified` is not given.
