---
'@ship-it-ui/ui': patch
---

A `Tab` takes `badge`: a small count or label shown after the tab's text, such
as the number of items behind it. It is part of the tab's accessible name, so a
tab reads "Open 12"; to announce more than the number, pass a node with its own
hidden text. `false` and `''` show no badge, so `badge={count > 0 && count}`
works, while `0` shows "0". It has no effect on a `Tab` with `asChild`.

`TabsList` takes `actions`: controls shown beside the tabs, such as a button.
They render outside the element with role `tablist`, which keeps `ref` and
`className`. In the `underline` variant the baseline runs under the actions
too; in a vertical layout they sit below the tabs. A `Tabs` that uses neither
prop renders as it did.
