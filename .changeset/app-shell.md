---
'@ship-it-ui/ui': patch
---

Adds `AppShell`, an application's frame, and its `AppShellLabels` type. Pass the navigation
(`NavSection`s and `NavItem`s) as `nav` and the page as `children`. The shell renders a skip link to
its `<main>`, a navigation rail from `md` up, and below `md` a bar with a menu button that opens the
navigation in a drawer. `brand` shows at the top of the rail, in the bar and in the drawer, and
`account` at the foot of the rail and in the drawer. `railTheme="dark"` draws the rail, the bar and
the drawer dark.

The rail collapses to icons with the button at its foot (`collapsible={false}` hides it), and its
items then name themselves in a tooltip. `collapsed`, `defaultCollapsed` and `onCollapsedChange`
let the app store the state where it likes; an app rendered on a server reads it on the server, for
example from a cookie, and passes `collapsed`. `navOpen`, `defaultNavOpen` and `onNavOpenChange`
control the drawer, which closes when a link in it is followed in the same tab, including a
`MenuLinkItem` in an account menu opened from it, and returns focus to the menu button. `navLabel`
names the navigation landmark (default "Primary"), `mainId` sets the id of `<main>` (default
`main-content`), and `labels` replaces any of the shell's words. `useNavRail()` lets the brand and
the account slot adapt to a collapsed rail.
