---
'@ship-it-ui/ui': patch
---

Behaviour change: `NavItem` and `NavBar` draw no badge for `false` and `''`, where they used to draw an empty pill, and `NavItem` no longer reads out its `badgeLabel` for them. So `badge={count > 0 && count}` shows no badge for a count of zero. A badge of `0` still shows "0".

Behaviour change: the icon slot of a `NavItem`, and of a group in a vertical `NavBar`, is at least 14px wide and grows with its icon, where it used to be 14px wide whatever the icon. A larger icon no longer runs into the label, and moves the label along by its extra width. Use one icon size in a list so that the labels line up.

The scrolling list of a vertical `NavBar` is now positioned, so a visually hidden label inside it cannot widen the page.
