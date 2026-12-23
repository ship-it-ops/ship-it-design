---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

`data-theme="dark"` or `data-theme="light"` on any element now themes that
subtree, not only on `<html>`. A dark panel inside a light page, or a light
card inside a dark one, gets the matching colours, shadows, text colour and
`color-scheme`. Content rendered in a portal (dialogs, popovers, toasts) is
outside the scope and takes the root theme.

A config's dark colours no longer leak into the light theme. Before, a colour
set under `color.dark` also applied to `<html data-theme="light">`. An app that
is light-only and set a colour under `color.dark` must now set it under
`color.light`.

The generated override file now writes dark values under
`:root:not([data-theme='light'])` and `[data-theme='dark']`, so it outranks a
hand-written `:root` rule that sets the same token.

Because the override file is committed, after upgrading run
`shipit build-tokens` and commit the regenerated file: theme scopes and the
light-theme fix depend on its new selectors.
