---
'@ship-it-ui/ui': patch
---

The new `LabelsProvider` sets the default words of the components under it in one place, for an app with its own voice or in another language. Its `labels` prop takes any of thirteen words: the loading, loaded and empty texts, the title, reference word and retry button of an error, the names of close and dismiss buttons, the note on a link that opens in a new tab, and the four words of a table's sort select. A component's own prop still wins over the provider, and a word you do not set stays as it is.

Put the provider in the root layout, outside `ToastProvider`, so that toasts take its words too. It works in a server component.

The names of the direction button of `DataTableSortSelect`, "Sort ascending" and "Sort descending", can now be changed, through the provider.
