---
'@ship-it-ui/ui': patch
---

New `LinkProvider`, `useLinkComponent` and `Anchor` let an app with a
client-side router navigate without a full page reload. Wrap the app in
`<LinkProvider component={YourLink}>`, where `YourLink` forwards its ref to the
`<a>` it renders and spreads the props it does not use. `Anchor` then renders
your link component for internal links opened in the same tab, and a plain
`<a>` for external URLs, `mailto:` and `tel:` links, hash links, `//host` links,
`target="_blank"`, `download`, or when no provider is present. Values a browser
would read as external (such as `/\host`) are never routed. `isInternalHref` is
exported for the same check, and `normaliseHref` for the step it starts with:
the address as a browser's URL parser reads it (tabs and newlines removed,
leading and trailing control characters and spaces trimmed, backslashes read
as forward slashes). No existing component changes yet.
