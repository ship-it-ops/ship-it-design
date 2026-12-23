---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

The type scale gains four steps, so a 12, 14 or 16px label no longer needs a
pixel size written into its class:

| Step    | Size | Variable               | Utility         | Config key                    |
| ------- | ---- | ---------------------- | --------------- | ----------------------------- |
| caption | 11px | `--font-size-caption`  | `text-caption`  | `typography.fontSize.caption` |
| bodySm  | 12px | `--font-size-body-sm`  | `text-body-sm`  | `typography.fontSize.bodySm`  |
| titleSm | 14px | `--font-size-title-sm` | `text-title-sm` | `typography.fontSize.titleSm` |
| title   | 16px | `--font-size-title`    | `text-title`    | `typography.fontSize.title`   |

`caption` is the same size as `mono` but is meant for small text in the UI
font, so the two can be tuned apart. Each utility sets only the font size, not
a line height, and `cn()` treats it as a font size, so a later one replaces an
earlier one and a text colour beside it is kept. Each can be overridden in
`ship-it.config.ts`.
