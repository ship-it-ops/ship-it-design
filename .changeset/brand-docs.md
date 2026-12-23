---
'@ship-it-ui/ui': patch
---

New documentation for brand theming and routing: the `primary`, `onPrimary`,
`info`, `infoFg` and `infoText` roles, the `radius`, `shadow` and heading-font
config keys, `shipit build-tokens --check`, theme scopes and their portal
limit, and `LinkProvider`. Every visible default change in this release, in
one place:

- Accent-coloured text is one step stronger in both themes.
- A primary `Button` or `IconButton` shifts toward its text colour on hover
  instead of brightening.
- In the light theme, the success button's text is black.
- Small and large buttons and icon buttons are 1px rounder.
- Dim text (`textDim`) is slightly lighter in the dark theme.
- Touch-density variants render the text colour, font size and corner radius
  their source declares.
- Pagination items, segmented-control items and the inline-edit field are 1px
  rounder.
- GraphEditor's default "Add node" button gains a visible focus ring.
- For consumers who regenerate their override file with `shipit build-tokens`:
  dark colours no longer apply to the light theme, the accent tints follow an
  overridden accent, and a shadow of `none` is written as `0 0 #0000`.
