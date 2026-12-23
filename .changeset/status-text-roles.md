---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/tokens': patch
---

Status-coloured words now read the status text roles (`text-ok-text`, `text-warn-text`, `text-err-text`) instead of the base roles. This covers field and inline-edit error messages, the required-field asterisk, `Badge`'s `ok`, `warn` and `err` variants, `StatCard` and `HealthScore` trend figures, a failed `FileChip`'s caption, destructive menu items in `DropdownMenu`, `ContextMenu` and `Menubar`, the `ok` and `warn` flags of `ListingCard` and `ListingDetail`, `ConfidenceIndicator`'s tier label and `EntityCard`'s stat values. With the default colours, success and warning text is slightly darker in the light theme.

The text roles have their own default values and do not follow the base roles: a config that overrides `ok`, `warn` or `err` for a theme should set `okText`, `warnText` or `errText` too, or those words keep the default colour. `shipit build-tokens` now warns when it does not.

Icons and dots are unchanged: the status icons in `Alert` and `Toast`, `StatusDot`'s dot and pulse ring, `EmptyState`'s icon plate, `ComparisonTable`'s yes and no icons and `ListingCard`'s favourite heart keep the base roles.

The built-in entity types' `toneClass` values changed accordingly: `deployment` is now `text-ok-text`, `incident` `text-err-text` and `ticket` `text-warn-text`.
