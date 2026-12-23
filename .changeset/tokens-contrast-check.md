---
'@ship-it-ui/tokens': patch
---

`shipit build-tokens --check` measures the contrast of both themes, built from
the defaults and your `ship-it.config`: every text role on `bg`, `panel` and
`panel-2`, accent text on its tinted plates, text on each solid fill, and the
primary fill, focus ring and status colours against each surface (4.5:1 for
text, 3:1 for the rest). It prints each failing pair, each pair whose colour it
cannot read (such as `lab()`), and a summary, and exits 1 when any pair fails
or cannot be read. `--allow-unverified` lets the unreadable pairs pass. The
check runs even when there is no config file or the config writes no CSS, and
after each rebuild under `--watch`.

`build-tokens` now rejects an argument it does not recognise, printing the
usage and exiting 1, where it used to ignore it.
