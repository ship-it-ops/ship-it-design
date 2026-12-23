---
type: plan
status: completed
approval: approved
created: 2026-12-13
updated: 2026-12-14
summary: AppShell (skip link, a dark rail that collapses to icons, a mobile drawer, an account slot, the main landmark); SectionNav, tab-styled links sharing Tabs' styles; MenuLinkItem; NavItem counts, disabled links and forced-colours focus
author: claude-fable-5-2
tags: [ui, navigation, layout, a11y, docs]
importance: core
plan_format: 2
base: next-release@801dcb3
---

# Plan: an application shell, section navigation, link menu items and a skip link

## Summary

An application built on `@ship-it-ui/ui` has to assemble its own frame today: a skip link, a navigation rail that collapses to icons, a drawer for the same navigation on a phone, an account slot and the `<main>` landmark. A settings area also needs rows and columns of links to its sections, and the package has only `Tabs`, which switch panels and are not links. This plan adds:

- `AppShell`, which assembles that frame from the existing `NavSection` and `NavItem`;
- `SectionNav`, links drawn exactly like `Tabs` through styles the two share;
- `MenuLinkItem`, so an account menu can hold router links;
- `SkipLink`, which the shell and the docs site use.

It also teaches `NavItem` and `NavSection` to draw themselves in a collapsed rail, gives `NavItem` counts that a screen reader reads with meaning, and fixes two `NavItem` faults: a disabled link that still navigates, and a focus ring that vanishes in Windows High Contrast.

## Context

A branded consumer is to be rebuilt on these packages ([branded-consumer-support-handoff](../status/branded-consumer-support-handoff.md)). The last part of the hand-off's item 6 is "the app shell with section navigation". The audit asks for:

- an assembled shell (two uses, plus an account menu): a skip link, a rail that collapses to icons and that the app remembers, counts read aloud, an account slot, router links, and a drawer on mobile;
- section navigation (three uses): a settings layout with a row of groups across the top and a column of pages at the side.

Earlier plans deferred section navigation, a `<main>` landmark and a skip link to this work ([page-states-links-and-page-header](page-states-links-and-page-header.md)).

The design was challenged by an independent agent, which compiled its classes and ran probes in jsdom. It recommended splitting the shell into a plan of its own, because it carries more risk:

- a collapsed-rail context;
- a theme on `Drawer`;
- a full-page docs demo;
- a screen-reader check.

The first version of this plan did that. The maintainer chose at approval to fold the shell back in: "Fold the shell into this plan". The shell's tasks (T8 to T12) are new in this version and have their own full review.

## Success criteria

- SC-1: a page can show its sections as a row or a column of links that look like `Tabs`. The current link is marked for the eye and for a screen reader (`aria-current`). A column can fold into a row that scrolls sideways below a chosen width, and the current link scrolls into view in a row that overflows. (from the audit's settings layout; the look and the fold are inferred, to be confirmed at approval)
- SC-2: a menu item can be a link that an application's router handles, opened by Enter or a click, closing the menu. (inferred from the audit's account menu; to be confirmed at approval)
- SC-3: a page can offer a skip link that is hidden until it has keyboard focus and moves focus to the page's main content without adding a history entry; the docs site uses it. (from the audit; inferred details)
- SC-4: a disabled `NavItem` link does not navigate, and `NavItem` shows its focus in forced colours. (found during discovery; inferred)
- SC-7: an application can assemble its frame from `AppShell`. The frame has:
  - a skip link to the `<main>` landmark;
  - a rail that may be dark in a light page, that collapses to icons (with each item's name still heard and shown in a tooltip), and whose collapsed state the application controls;
  - counts that a screen reader reads with their meaning;
  - an account slot;
  - below `md`, a bar with a menu button that opens the same navigation in a drawer that closes when a link is followed.

  (from the audit; the details are inferred, to be confirmed at approval)

- SC-5: no public export, prop or prop value is removed or renamed; `Tabs` renders exactly the same classes and attributes as before, and its tests pass unedited; `NavItem`, `NavSection` and `Drawer` render as before outside a collapsed `AppShell` and without the new props; other existing components change only as listed under "Visible changes". (inferred)
- SC-6: every addition has a test that fails without it; each new component has a docs page with examples, a props table and a navigation entry; the docs' z-index table matches the tokens; the full suite, typecheck, lint, build and format check are green. (inferred)

### Visible changes

What an application that changes nothing will see or hear differently:

| #   | Change                                                                                                                                                                                                                                                                                                | Requirement     |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| V-1 | A disabled `NavItem` that has an `href` no longer navigates when clicked or activated with Enter; before, only the pointer was blocked, by `pointer-events-none`. The caller's own `onClick` is not called while it is disabled.                                                                      | FR-4            |
| V-2 | A focused `NavItem` shows a system-colour outline inside its edge in forced-colours mode (Windows High Contrast), where before it showed nothing; elsewhere it looks the same. `NavBar`'s vertical and drawer items are `NavItem`s, so they gain it too.                                              | FR-4            |
| V-3 | On the docs site only: a skip link is the first thing Tab reaches, and the page's `<main>` has the id `main-content`; the docs shell moves from the root layout to the pages' layouts, which changes nothing visible.                                                                                 | FR-7            |
| V-4 | Added during the build, outside the plan's original scope: in a collapsible `NavSection`, `action` is rendered beside the toggle button, not inside it. A click on the action no longer opens or closes the section, the chevron comes before the action, and the toggle is named by the label alone. | (fix `df41249`) |

## Non-goals

- Remembering the rail's state. The application stores it (the docs show a cookie, read on the server, so the first paint is right); `AppShell` takes `collapsed` and reports changes.
- Matching routes inside the package. The page says which item or section is current, as `NavBar` and `TabBar` do.
- A `header` slot in `AppShell`. The page's own header starts its content, so a phone does not show two bars.
- Building the shell on `NavBar`. Its groups keep their own state, its labels are fixed, and its drawer leaves out its actions.
- Closing the drawer when the window widens past `md` while it is open (as `NavBar` today).
- A `pill` look for `SectionNav`. `Tabs` keeps its own.
- An `AccountMenu` component. The docs show one composed from `DropdownMenu`, a `Button` and `MenuLinkItem`.
- Link items in `ContextMenu` and the menubar.
- `badgeLabel` on `NavBar`'s items, and focus in forced colours for `Button`, `NavBar`'s horizontal links and other existing controls (the maintainer chose to leave `Button` as it is).
- Density tokens for navigation rows, and right-to-left scrolling.

## Constraints

- The repository is public. Nothing in tracked files, commit messages, changesets or pull requests names a private consumer; say "a branded consumer".
- Every changeset is `patch` while packages are at 0.0.x ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)). A change in behaviour is stated in the changeset body.
- No agent signature in commit messages ([no-signature-in-commits](../instructions/no-signature-in-commits.md)).
- Tasks commit locally on `next-release`. Nothing is pushed until the maintainer gives the go-ahead for this batch; no pull request is opened until the maintainer says the branch is ready.
- Every link goes through `Anchor` ([link-provider-over-aschild](../decisions/link-provider-over-aschild.md)); navigation components take their items as data.
- A layout that changes at a breakpoint the caller picks uses a data attribute and the `tabs-vertical:` custom variant, so CSS draws the first paint ([layout-that-changes-at-a-breakpoint](../patterns/layout-that-changes-at-a-breakpoint.md)); no component calls `matchMedia` for a caller who did not opt in ([jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md)).
- A scrolling element does not clip a focus ring ([a-scroller-clips-what-overhangs-it](../scars/a-scroller-clips-what-overhangs-it.md)); `scrollIntoView` is not used to scroll a strip, because it can scroll the window too.
- A default label comes from the docs voice guide where it has a line ([new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md)); the maintainer chose capitalised defaults for the skip link's and the shell's labels at approval (OQ-1).
- A dark region is a theme scope (`data-theme` on an element), and portalled content gets the scope passed to it ([nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md)); no inverse tokens.
- No hook reads `window`, `document` or storage while rendering ([hydration-theme-mismatch](../scars/hydration-theme-mismatch.md)); controlled and uncontrolled state goes through `useControllableState`.
- No new dependency and no change to any `package.json` or to the lockfile.
- Task agents never run `git stash` ([git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md)), read `apps/docs-site/.generated/` only after regenerating it, and check the built docs site for broken examples ([docs-page-styles-and-broken-examples-pass-the-build](../scars/docs-page-styles-and-broken-examples-pass-the-build.md)).

## Facts and assumptions

Checked in this session on `next-release@801dcb3`. The planner opened each line cited or ran the command quoted.

- F-1: `Tabs` keeps its styles in module-private constants, and marks the selected tab only through Radix's `data-state="active"`. Evidence: `packages/ui/src/patterns/Tabs/Tabs.tsx:52`, `packages/ui/src/patterns/Tabs/Tabs.tsx:61`, `packages/ui/src/patterns/Tabs/Tabs.tsx:70`.
- F-2: a folded `Tabs` strip scrolls in a padded wrapper, and a tab's badge is a separate word in its name. Evidence: `packages/ui/src/patterns/Tabs/Tabs.tsx:116`, `packages/ui/src/patterns/Tabs/Tabs.tsx:240`, `packages/ui/src/patterns/Tabs/Tabs.tsx:298`.
- F-3: the `tabs-vertical:` custom variant matches an element's own `data-tabs-layout` attribute, at every width for `vertical` and from a breakpoint up for `vertical-sm`, `vertical-md` and `vertical-lg`. Evidence: `packages/ui/src/styles/globals.base.css:245`.
- F-4: `NavItem` blocks a disabled link only with `pointer-events-none`, so Enter still follows it; the caller's props are spread after its own; its focus ring is `outline-none` with a shadow ring. Evidence: `packages/ui/src/patterns/Sidebar/Sidebar.tsx:87`, `packages/ui/src/patterns/Sidebar/Sidebar.tsx:91`, `packages/ui/src/patterns/Sidebar/Sidebar.tsx:103`.
- F-5: `NavBar` cancels a disabled item's click with `preventDefault`, the precedent for a link that cannot act. Evidence: `packages/ui/src/patterns/NavBar/NavBar.tsx:292`.
- F-6: `MenuItem` is a Radix menu item wrapping an icon span with a `text-[12px]` literal, the label and a trailing hint; the file renders no link. The font-size guard allows that literal once and counts every occurrence. Evidence: `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx:79`, `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx:91`, `packages/ui/src/styles/font-size-literals.test.ts:36`, `packages/ui/src/styles/font-size-literals.test.ts:89`.
- F-7: Radix's menu item clicks its element on Enter or Space and closes the menu when the item is selected, but does nothing for a disabled item beyond skipping the selection, so a disabled link item still navigates on a click. Evidence: `node_modules/@radix-ui/react-menu/dist/index.mjs:414`, `node_modules/@radix-ui/react-menu/dist/index.mjs:449`.
- F-8: `Anchor` renders a plain `<a>` for an address that starts with `#`, so a skip link adds a history entry, and under a hash router its target becomes the route. Evidence: `packages/ui/src/components/LinkProvider/LinkProvider.tsx:91`, `packages/ui/src/components/LinkProvider/LinkProvider.tsx:101`.
- F-9: every element that takes keyboard focus gets a 2px outline from a global rule, so a `<main>` given focus by a skip link would be outlined. Evidence: `packages/ui/src/styles/globals.base.css:304`.
- F-10: a `z-` class must compile to a layer utility; the layers run from `z-dropdown` (1000) to `z-tooltip` (1600). Evidence: `packages/ui/src/styles/globals.test.ts:64`, `packages/ui/src/styles/globals.base.css:207`, `packages/tokens/src/z-index.ts:1`.
- F-11: the docs' layout page lists z-index values of 30 to 70, which match no token — ran: `grep -n "| 30\|| 70" "apps/docs-site/app/(docs)/foundations/layout/page.mdx"` → the rows "Sticky banner / topbar | 30" and "Toast viewport | 70".
- F-12: the docs site's own shell renders `<main>` with no id and no skip link. Evidence: `apps/docs-site/components/shell/AppShell.tsx:23`.
- F-13: none of the names this plan adds exists — ran: `grep -rln "SectionNav\|SkipLink\|MenuLinkItem" packages apps` over `.ts`, `.tsx` and `.mdx` files outside `node_modules` → no file.
- F-14: the docs voice guide's casing table says interface chrome is all lowercase, with the example "skip setup →" — ran: `grep -n "skip setup" "apps/docs-site/app/(docs)/foundations/voice-and-content/page.mdx"` → line 19, "UI chrome, kbd, counters | all-lowercase".
- F-15: the design challenge compiled the proposed classes against the real stylesheet with Tailwind 4.3.3 — ran: its probe `compile.mjs` → `focus:not-sr-only` gives `position: static; padding: 0; margin: 0` with a higher specificity than `fixed` and padding utilities (so a skip link built with it loses its place and padding when focused), while `not-focus:sr-only` compiles to `.not-focus\:sr-only:not(:focus)`; `aria-[current=page]:`, `focus-visible:outline-hidden` and `start-3` compile.
- F-16: the design challenge rendered a `MenuItem` as a Radix item `asChild` around an `Anchor` in jsdom — ran: its probe → Enter navigated once and closed the menu; with `disabled` a click still navigated once.
- F-17: baseline — ran: `pnpm test:force` on `732c70a` → 18 of 18 tasks, 2,576 tests, with `pnpm typecheck:force` 19 of 19, `pnpm lint` 19 of 19 and a forced `pnpm build` 10 of 10; since then only `@ship-it-ui/ui` and the docs changed, and `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` on `65fa0cd` → passes with 1,929 tests.
- F-18: the package index lists the patterns alphabetically around where `AppShell`, `SectionNav` and `SkipLink` go. Evidence: `packages/ui/src/index.ts:65`, `packages/ui/src/index.ts:104`, `packages/ui/src/index.ts:105`.
- F-19: `Sidebar` is an unlabelled `<aside>` with no `<nav>`, and the branded fixture wraps it in another `<aside data-theme="dark">`, nesting two complementary landmarks. Evidence: `packages/ui/src/patterns/Sidebar/Sidebar.tsx:31`, `apps/branded-fixture/app.tsx:32`.
- F-20: `NavItem` always shows its label and renders its badge as plain text inside the link's name; `NavSection`'s collapsible eyebrow is a button with `aria-expanded`, its body unmounted when closed. Evidence: `packages/ui/src/patterns/Sidebar/Sidebar.tsx:73`, `packages/ui/src/patterns/Sidebar/Sidebar.tsx:74`, `packages/ui/src/patterns/Sidebar/Sidebar.tsx:191`, `packages/ui/src/patterns/Sidebar/Sidebar.tsx:224`.
- F-21: `TabBar` already reads a count with meaning: the visible badge is hidden and a visually hidden ", 3 unread" follows the label. Evidence: `packages/ui/src/patterns/TabBar/TabBar.tsx:137`, `packages/ui/src/patterns/TabBar/TabBar.tsx:156`.
- F-22: `NavBar`'s vertical rail is an `<aside aria-label="Primary navigation">` holding a `<nav aria-label="Sidebar navigation">`, both labels fixed, and its mobile drawer's open state is internal. Evidence: `packages/ui/src/patterns/NavBar/NavBar.tsx:102`, `packages/ui/src/patterns/NavBar/NavBar.tsx:235`, `packages/ui/src/patterns/NavBar/NavBar.tsx:245`.
- F-23: `Drawer` passes its props to the Radix root, not to the portalled content, so nothing can theme the content; without a `title` it names itself "Drawer". Evidence: `packages/ui/src/components/Dialog/Drawer.tsx:216`, `packages/ui/src/components/Dialog/Drawer.tsx:243`.
- F-24: the tooltip parts are exported, and Radix's trigger adds the content as the trigger's description while open. Evidence: `packages/ui/src/components/Tooltip/Tooltip.tsx:26`, `node_modules/@radix-ui/react-tooltip/dist/index.mjs:187`.
- F-25: `useControllableState` takes `value`, `defaultValue` and `onChange`. Evidence: `packages/ui/src/hooks/useControllableState.ts:26`.
- F-26: the icon set has `menu` and `panelLeft`. Evidence: `packages/icons/src/icon-manifest.ts:45`, `packages/icons/src/icon-manifest.ts:266`.
- F-27: the docs site wraps every page, its home page included, in its own shell from the root layout, and the docs pages' group layout adds only the article; a base path comes from the environment. Evidence: `apps/docs-site/app/layout.tsx:42`, `apps/docs-site/next.config.mjs:14` — and ran: `cat "apps/docs-site/app/(docs)/layout.tsx"` → a layout that returns `<DocsArticle>{children}</DocsArticle>`.
- F-28: the design challenge probed the shell's pieces in jsdom — ran: its probes → a `Drawer` titled by a logo with no text fails axe (`aria-dialog-name`, `empty-heading`); two `nav` landmarks both named "Primary", one in a closed and then an open drawer, pass axe; a focused item wrapped in a tooltip is named by its label and described by the tooltip text.

Assumptions:

- A-1: a row of links that looks like `Tabs` is right for section navigation, and links (not a tablist) are right because each section is its own page — if wrong: `SectionNav` would need to become a tabs variant with panels — settled by: the maintainer at approval.
- A-2: a page says which section is current by id (`value`), and decides it from its own route — if wrong: a matching helper is needed in the package — settled by: the maintainer at approval; `NavBar` and `TabBar` already work this way.
- A-3: `aria-current="page"` fits a link to the page being shown, and `aria-current="true"` fits a link to the group the current page belongs to (the settings layout's top row) — if wrong: screen-reader users hear the wrong kind of "current" — settled by: the maintainer's screen-reader check.
- A-4: moving focus to the target and not changing the address is the right skip-link behaviour under a client router — if wrong: the skip link adds a history entry as a plain hash link does — settled by: the maintainer at approval.
- A-5: in a collapsed rail, an item shows its icon (or its first letter when it has none), its name stays in the link for screen readers, and a tooltip shows it to the eye. The tooltip makes screen readers hear the name a second time, as a description — if wrong: collapsed items are announced badly — settled by: the maintainer's screen-reader check.
- A-6: the application keeps the rail's collapsed state and the drawer's open state where it likes, and `AppShell` only takes and reports them — if wrong: the shell needs persistence of its own — settled by: the maintainer at approval (the audit says the rail and nav-group state stay in the application's stores).
- A-7: on a phone, the account slot belongs in the drawer, not in the bar, so it is rendered once per layout — if wrong: an account menu is hard to reach on a phone — settled by: the maintainer at approval.

## Approach

**Chosen.** Share `Tabs`' look with a new link component, and fix the small gaps the shell will need, before the shell.

- **Shared styles, unchanged `Tabs`.** `Tabs`' class constants move to an internal module beside it, `patterns/Tabs/tab-styles.tsx`, which `Tabs` imports and the package does not export. `SectionNav` imports the same constants. The current link carries `data-state="active"`, the attribute the shared classes already style, so no class string changes and `Tabs` renders exactly what it rendered.
- **`SectionNav` is a `nav` of links, given as data.** Items are `{ id, label, href, badge?, disabled? }`, `value` names the current one, and `label` names the landmark. A row scrolls sideways in a padded wrapper when it overflows, and on mount and when `value` changes the current link is scrolled into view by setting the wrapper's `scrollLeft`. A column (`orientation="vertical"`) uses the `tabs-vertical:` variant and folds below `collapseBelow`, by CSS alone: there are no arrow keys to inform.
- **`MenuLinkItem`** is a Radix menu item rendered `asChild` around an `Anchor`, so Radix's keyboard handling clicks the link and the app's router handles it. It shares one private helper with `MenuItem` for the icon, label and hint, so the icon's literal stays in one place. A disabled link item cancels its click.
- **`SkipLink`** is an `Anchor` to `#main-content` that is visually hidden until focused (`not-focus:sr-only`, with its position, padding and look always on). A plain click or Enter focuses the target itself and prevents the default, so the address does not change; it gives the target `tabIndex="-1"` for that moment if it cannot take focus and removes it when focus leaves.
- **`NavItem`** cancels a disabled link's click and takes `focus-visible:outline-hidden`.
- **The docs site** puts a `SkipLink` first in its shell and gives its `<main>` the id and `focus:outline-none`; the layout page's z-index table lists the layer tokens.
- **A collapsed rail is a context the navigation reads.** An internal context says whether the rail is collapsed and whether the navigation is in the drawer.
  - `NavItem` and `NavSection` read it. A collapsed `NavItem` shows its icon (or its first letter), keeps its name in the link, and shows the name in a tooltip. A collapsed `NavSection` hides its eyebrow visually and drops its toggle and action.
  - A public hook, `useNavRail()`, lets the brand, the account slot and an application's own rows adapt too.
  - Outside a collapsed `AppShell` nothing changes.
- **Counts with meaning.** `NavItem` takes `badgeLabel`, the words a screen reader hears for the badge ("3 unread"), as `TabBar` does with a fixed word. In a collapsed rail the badge becomes a dot and the words stay.
- **`AppShell` composes, it does not take items as data.** `nav` takes `NavSection` and `NavItem` children, so the application keeps its groups' state in its own stores.
  - **The skip link and `<main>`:** the shell renders `SkipLink` first and `<main id="main-content">` around the page.
  - **The rail:** the rail is itself the labelled `<nav>` (not an `<aside>`), holding the brand, the navigation, the account slot and a single collapse button whose label names the action, so all of them are inside a landmark. It is painted `bg-panel` under the `railTheme` scope, and is 240px wide, or 56px collapsed.
  - **Below `md`:** a sticky bar, the page's `<header>`, with a menu button opens a `Drawer` holding the same navigation and the account slot. The drawer takes the rail's theme, is titled with text, and closes when a link inside is followed.
  - **Layout:** both layouts are in the page and plain `md:` classes choose between them, so the first paint is right with no media query in script.
- **`Drawer` takes `theme`**, written as `data-theme` on its portalled content.
- **The docs show the shell in a frame.** A page-level component cannot be previewed inline: it would nest a second `<main>`, and its `md:` would follow the window, not the frame.
  - The docs shell moves from the root layout to the pages' layouts.
  - A route outside them renders the shell full page, and the `AppShell` page shows it in two iframes: one 1024px wide that scrolls inside the docs column, which is narrower than `md`, and one phone-sized.
  - The branded fixture adopts `AppShell`, so CI type-checks the shell as a consumer uses it.

**Build order.**

1. A scaffold task creates the three new folders and their index lines.
2. Beside it run the tasks that share no file with it or each other: the style move, the `NavItem` fix, the menu item and the `Drawer` theme.
3. Then:
   - the skip link waits for the scaffold;
   - `SectionNav` waits for the scaffold and the style move;
   - the collapsed-rail work waits for the `NavItem` fix, since both edit `Sidebar.tsx`;
   - a docs task waits for the skip link, the section nav and the menu item.
4. `AppShell` waits for the scaffold, the skip link, the rail work, the `Drawer` theme and the menu item, which one of its tests uses.
5. Last, the docs demo and the branded fixture wait for `AppShell`.

**Alternatives considered.**

| Approach                                                                                    | Meets the criteria  | Effort | Main risk                                                                                     | Reversible | Builds on             |
| ------------------------------------------------------------------------------------------- | ------------------- | ------ | --------------------------------------------------------------------------------------------- | ---------- | --------------------- |
| **`SectionNav` sharing `Tabs`' styles; current link marked `data-state="active"` (chosen)** | All                 | M      | The shared constants drift if `Tabs` changes; one module keeps them together                  | Yes        | `Tabs`                |
| Add `aria-[current=page]:` classes beside `Tabs`' `data-[state=active]:` ones               | SC-1, SC-5 weakened | M      | Every `Tab` in every app carries new classes; styling tied to one `aria-current` value        | Yes        | `Tabs`                |
| A tabs variant (`Tabs` with links)                                                          | SC-1 wrongly        | M      | A tablist of links tells a screen reader panels follow, and arrow keys would not follow links | No         | `Tabs`                |
| Copy `Tabs`' class strings into `SectionNav`                                                | SC-1                | S      | Two copies drift apart                                                                        | Yes        | Nothing               |
| `href` on `MenuItem` instead of a new `MenuLinkItem`                                        | SC-2                | S      | `MenuItem`'s ref becomes a div or an anchor, which can break a caller's typed ref             | No         | `MenuItem`            |
| Skip link with `focus:not-sr-only`                                                          | SC-3 broken         | S      | Loses its position and padding when focused (F-15)                                            | Yes        | Nothing               |
| The shell as its own later plan (the first version of this plan)                            | All, later          | M+L    | Two approvals and reviews                                                                     | Yes        | All of the above      |
| `AppShell` on `NavBar`'s vertical mode                                                      | SC-7 in part        | M      | `NavBar`'s groups keep their own state and its labels are fixed                               | Yes        | `NavBar`              |
| `AppShell` taking items as data                                                             | SC-7                | L      | Groups' open state and an app's own rows need new props                                       | No         | `NavBar`'s data model |
| A collapsed rail drawn by CSS alone (`group-data-[collapsed]:`)                             | SC-7 in part        | M      | No tooltip, no first-letter fallback, and an app cannot read the state                        | Yes        | Nothing               |

Deciding factors:

- **Section links:** SC-5 asks for `Tabs` to render exactly as before. Marking the current link with the attribute the shared classes already style is the only option that adds a link look without adding a class to `Tabs`.
- **The shell:** A-6 keeps the navigation's state in the application. Composing the existing `NavSection` and `NavItem`, with a context for the collapsed rail, is the only option that lets the application keep it without new props.
- **One plan:** the maintainer chose it.

**Premortem.** If this shipped and failed, the likeliest reasons:

1. **Moving `Tabs`' constants changes a class string.** Handled: the move is a cut and paste with nothing else changed. `Tabs.test.tsx` passes unedited, and the task agent compares the classes `Tabs` renders in every configuration before and after the move.
2. **The collapsed rail loses names, or the two copies of the navigation clash.** Handled: a collapsed item keeps its name in the link, and tests read each item's accessible name collapsed. Two `nav`s with the same name pass axe (F-28), and the docs say the navigation renders twice, so it must hold no fixed ids. A screen-reader check is on the maintainer's list.
3. **`SectionNav`'s list markup breaks the shared underline or the fold.** The shared classes assume tabs are direct children of a flex list, and `SectionNav` uses list items. Handled: each list item is a flex item, every element with a `tabs-vertical:` class carries `data-tabs-layout`, and the Final check looks at the row, the column and the fold in a browser.

## Risks and rollback

| Risk                                                                                   | Likelihood | Impact                                                          | Mitigation                                                                                                  | How we'd notice     |
| -------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------- |
| The style move changes what `Tabs` renders                                             | Low        | Every app's tabs change                                         | A pure move; `Tabs.test.tsx` unedited; rendered classes compared before and after                           | Tests; T2's report  |
| `SectionNav`'s underline or fold draws wrong with list items                           | Medium     | A misaligned or clipped row                                     | Flex list items; `data-tabs-layout` on each styled element; browser check                                   | Final check         |
| The current link is not scrolled into view, or the window scrolls                      | Medium     | The current section is hidden on a phone                        | `scrollLeft` on the wrapper only, never `scrollIntoView`; a test of the call                                | Tests; Final check  |
| `MenuLinkItem` adds a second font-size literal                                         | Low        | The guard fails                                                 | One shared private helper renders the icon span                                                             | Guard test          |
| The skip link's target keeps a `tabIndex` or an outline                                | Low        | A click on the page focuses `<main>`, or a ring around the page | `tabIndex` removed on blur; `focus:outline-none` on the docs' `<main>`                                      | Tests; Final check  |
| A caller relied on clicking a disabled `NavItem` link                                  | Low        | A link that did nothing visibly still ran the caller's handler  | Listed as V-1 and in the changeset                                                                          | Changeset           |
| A collapsed item has no visible mark or no name                                        | Medium     | A rail of blank buttons, or unnamed links                       | First-letter fallback; name kept in the link; tests of the accessible names collapsed                       | Tests; Final check  |
| The navigation rendered twice holds duplicate ids, or its uncontrolled groups disagree | Medium     | Broken `aria-*` references; groups open in one copy only        | Docs say so; examples control their groups                                                                  | Review; Final check |
| The drawer opens light under a dark rail, or stays open after a link                   | Medium     | A jarring or stuck drawer on phones                             | `Drawer` `theme`; a delegated close on link clicks; tests                                                   | Tests; Final check  |
| Moving the docs shell between layouts breaks a docs page                               | Medium     | A page without navigation, or a doubled shell                   | The build's route list, the "Unknown example" count, and the browser check on the home page and a docs page | Build; Final check  |

**Rollback:** every task is one commit. Revert T12 and T11, then T10, then T8 and T9, then T7, then T6, then T2, T3, T4 and T5 in any order, then T1. Nothing here migrates data or changes a dependency.

## Specification

### Requirements

- FR-1 (SC-5): `Tabs`' class constants live in an internal module, `packages/ui/src/patterns/Tabs/tab-styles.tsx`, which `Tabs` imports; `Tabs` renders the same classes and attributes as before.
- FR-2 (SC-1): `SectionNav` renders a `nav` named by `label`, holding a list of links from `items`, drawn with the shared underline styles; the item whose `id` is `value` carries `data-state="active"` and `aria-current` (`"page"` by default, or the value of `ariaCurrent`).
- FR-3 (SC-1): `SectionNav` with `orientation="vertical"` draws a column, and with `collapseBelow` folds to a row below that breakpoint, by CSS alone; a row that overflows scrolls sideways in a padded wrapper, and the current link is scrolled into view in it on mount, when `value` changes and when the items' ids change.
- FR-4 (SC-4): a disabled `NavItem` link keeps its `href`, takes `aria-disabled="true"` and cancels its click without calling the caller's `onClick`; `NavItem` takes `focus-visible:outline-hidden focus-visible:-outline-offset-2`.
- FR-9 (SC-1): a disabled `SectionNav` link keeps its `href`, takes `aria-disabled="true"` and cancels its click, from the mouse and from Enter.
- FR-10 (SC-7): `NavItem` takes `badgeLabel`; when given, the visible badge is hidden from assistive technology and a visually hidden ", {badgeLabel}" follows the label.
- FR-11 (SC-7): an internal context tells `NavItem` and `NavSection` whether the rail is collapsed and whether they are in the drawer, and `useNavRail()` returns it. A collapsed `NavItem` shows its icon, or the first letter of a text label when it has none, keeps its name in the link, shows the name in a tooltip, and shows a badge as a dot while keeping the badge's words. A collapsed `NavSection` hides its eyebrow visually, renders no toggle and no action, keeps its body open and drops its indent.
- FR-12 (SC-7): `Drawer` takes `theme?: 'light' | 'dark'`, written as `data-theme` on its content, and `onCloseAutoFocus`, passed to its content, so a drawer opened by a button of the caller's own can return focus to it.
- FR-13 (SC-7): `AppShell` renders, in order, a `SkipLink` to its `<main>`, a bar shown below `md` with a menu button and the brand, a rail shown from `md` up, a `Drawer` for the navigation below `md`, and `<main>` around the page. Its collapsed state and the drawer's open state are controllable; its labels can be replaced.
- FR-14 (SC-6, SC-7): the docs show `AppShell` full page in a route of its own, framed twice on its docs page (1024px wide, and phone-sized), with a link to open it full page, and with the docs shell moved from the root layout to the pages' layouts, the home page and a not-found page.
- FR-15 (SC-7): the branded fixture uses `AppShell`.
- FR-5 (SC-2): `MenuLinkItem` renders a menu item that is a link through `Anchor`, with the same icon, label and trailing hint as `MenuItem`; Enter and a click follow it and close the menu; a disabled one does not navigate.
- FR-6 (SC-3): `SkipLink` renders an `Anchor` to `#main-content` (or `href`) that is visually hidden until focused and fixed at the top start of the window when shown; a plain primary click or Enter moves focus to the target without changing the address.
- FR-7 (SC-3, SC-6): the docs site's shell renders a `SkipLink` first and its `<main>` has the id `main-content` and no focus outline; the layout page's z-index table lists the layer tokens; the docs have pages, examples, props tables and navigation entries for `SectionNav`, `SkipLink` and `MenuLinkItem`.
- FR-8 (SC-5): the two new folders and their lines in the package index exist before the components do.

### Acceptance criteria

- AC-1 (FR-1): `packages/ui/src/patterns/Tabs/Tabs.test.tsx` passes unedited; `git diff 801dcb3 --stat -- packages/ui/src/patterns/Tabs/Tabs.test.tsx` prints nothing; a new test in `packages/ui/src/patterns/Tabs/tab-styles.test.ts` shows the underline trigger classes contain `data-[state=active]:border-accent` and the foldable scroller classes contain `overflow-x-auto`.
- AC-2 (FR-2): `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` shows a `navigation` landmark named by `label`; one link per item, through the provider's link component for an internal address; `aria-current="page"` and `data-state="active"` on the current link only; `aria-current="true"` with `ariaCurrent="true"`; no `aria-current` when `value` matches no item; the badge as a separate word in the link's name; and no accessibility violation.
- AC-3 (FR-3): the same file shows `data-tabs-layout="vertical"` and `"vertical-md"` on every element that carries a `tabs-vertical:` class for `orientation="vertical"` with and without `collapseBelow="md"`, no `data-tabs-layout` for a row; the scroller classes on the wrapper; and the wrapper's `scrollLeft` set when the current link lies outside it (with its sizes stubbed), never `scrollIntoView` called.
- AC-4 (FR-4): `packages/ui/src/patterns/Sidebar/Sidebar.test.tsx` shows a disabled `NavItem` link with `aria-disabled="true"` whose click and Enter do not navigate and do not call the caller's `onClick`, while an enabled link's click calls it; and `NavItem` with `focus-visible:outline-hidden` and `focus-visible:-outline-offset-2`.
- AC-9 (FR-9): `SectionNav.test.tsx` shows a disabled link with `aria-disabled="true"` whose click does not reach the router's link component and whose Enter leaves the click's default prevented.
- AC-10 (FR-10): `Sidebar.test.tsx` shows a `NavItem` with `badge={3} badgeLabel="3 unread"` whose accessible name is exactly "Inbox, 3 unread" and whose visible badge is `aria-hidden`; without `badgeLabel` the name is unchanged from today ("Inbox3" in jsdom).
- AC-11 (FR-11): `Sidebar.test.tsx`, rendering inside the internal provider with `collapsed`, shows:
  - a `NavItem` named by its label whose label element is visually hidden;
  - a first-letter mark for an item with a text label and no icon;
  - a tooltip with the label after hover or focus;
  - a badge drawn as an `aria-hidden` dot while the name keeps the count;
  - a `NavSection` stored as closed (`open={false}`) with no toggle and no action, its items shown, its eyebrow text still in the document, and `onOpenChange` not called;
  - an item with an element label and no icon, named by its label with no mark; `badge={0}` with no dot and its words kept;
  - `useNavRail()` returning `{ collapsed: true, inDrawer: false }`;
  - outside the provider, `NavItem` and `NavSection` render as before (the existing tests unedited).
- AC-12 (FR-12): `packages/ui/src/components/Dialog/Drawer.test.tsx` shows `theme="dark"` as `data-theme="dark"` on the dialog element, and no attribute without it; and a drawer opened from a separate button, given an `onCloseAutoFocus` that prevents the default and focuses that button, leaves focus on the button after Escape.
- AC-13 (FR-13): `packages/ui/src/patterns/AppShell/AppShell.test.tsx` shows:
  - **Structure:** the skip link first and moving focus to `<main id="main-content">` (or `mainId`); one `navigation` landmark named "Primary" (or `navLabel`) with the drawer closed, holding the brand, the account slot and the collapse button; one `banner`, the phone bar; the rail's `data-theme` from `railTheme`; no `complementary` landmark; `brand` and `account` rendered when given and absent when not.
  - **Collapse:** the collapse button named by its action, with no `aria-expanded`, staying focused when pressed, switching the rail between 240px and 56px and calling `onCollapsedChange`; `collapsed` controlling it.
  - **Mobile:** the menu button with `aria-expanded` and `aria-haspopup="dialog"` opening a dialog named by the drawer's title, holding the navigation and the account slot, with the rail's theme. Following a link inside closes it, with a link stub that prevents the click's default as a router does, and so does following a `MenuLinkItem` in an account menu opened from the drawer; a disabled link and a modified click do not; Escape closes it and returns focus to the menu button.
  - **Props:** `labels` rename the skip link, the collapse and expand button, the menu button and the dialog; `defaultCollapsed` and `defaultNavOpen` set the starting states; a child calling `useNavRail()` reads `collapsed: true` in a collapsed rail and `inDrawer: true` in the drawer.
  - **Accessibility:** no violation in a whole-page scan with the drawer closed (the `region` rule on), and with it open.
- AC-14 (FR-14): the built docs site holds `/patterns/app-shell` and the demo route. The `AppShell` page has two `iframe`s with titles whose `src` is the demo route, one of them 1024 wide, and a link to the demo. The home page, a docs page and the 404 page still render the docs shell (its sidebar's `aside`, once, and `id="main-content"`), and the demo route does not. `grep -c 'app-shell' apps/docs-site/content/navigation.ts` prints 1.
- AC-15 (FR-15): the branded fixture type-checks and its tests pass with `AppShell` in `apps/branded-fixture/app.tsx`, which holds no `<aside>` and no `<main>` of its own.
- AC-5 (FR-5): `packages/ui/src/components/DropdownMenu/DropdownMenu.test.tsx` shows a `MenuLinkItem` with role `menuitem` that is a link with its `href`, rendered through the provider's link component; Enter on it clicks the link once and closes the menu; a disabled one does not navigate on click; its icon and hint are hidden from its name as `MenuItem`'s are; and `packages/ui/src/styles/font-size-literals.test.ts` passes unedited.
- AC-6 (FR-6): `packages/ui/src/patterns/SkipLink/SkipLink.test.tsx` shows a link named by its default label with `href="#main-content"`; a click focuses an element with that id and does not change `location.hash`; a target without a `tabIndex` gets `-1` while focused and loses it on blur; a modified click is left alone; and a test that compiles the link's classes against the real stylesheet shows `not-focus:sr-only` under `:not(:focus)` and `fixed` outside it.
- AC-7 (FR-7): the built docs site holds the routes `/patterns/section-nav` and `/patterns/skip-link`; no page holds "Unknown example"; the same seven pages hold "No props metadata"; `grep -c 'section-nav\|skip-link' apps/docs-site/content/navigation.ts` prints 2; `grep -c 'main-content' apps/docs-site/components/shell/AppShell.tsx` prints 1 or more; the layout page's z-index table names all nine layer classes and holds none of the old values 30 to 70; the dropdown-menu page shows the account-menu example (it is one of the seven pages without props metadata, so that count cannot see it).
- AC-8 (FR-8): after the first task (three empty modules) `pnpm exec turbo run build typecheck lint --filter=@ship-it-ui/ui` passes; at the end `pnpm test:force`, `pnpm typecheck:force`, `pnpm lint`, `pnpm build` and `pnpm format:check` pass, `pnpm changeset status` lists patch bumps only, and `git diff 801dcb3..HEAD -U0 -- '*.test.ts' '*.test.tsx' | grep '^-[^-]'` prints only import lines.

### Non-functional targets

- No new package and no dependency change.
- Accessibility: every new component passes axe in each state its tests render (WCAG 2.2 AA). `SectionNav` is one `nav` landmark with a name; each link is one Tab stop.
- Server rendering: no component reads the DOM or the window while rendering; `SectionNav` scrolls only in an effect, and `SkipLink` reads the target only in its click handler.

### Interfaces and data shapes

All in `@ship-it-ui/ui`. Each new component sets a `displayName`, forwards its ref and merges `className` with `cn`.

| Component                                  | Props it declares                                                                                                                                                                                                                                                                                                                                                                                              | Root and ref                            |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `SectionNav` (`patterns/SectionNav`)       | `label: string` (required); `items: SectionNavItem[]` (required); `value?: string`; `ariaCurrent?: 'page' \| 'true'` (default `'page'`); `orientation?: 'horizontal' \| 'vertical'` (default `'horizontal'`); `collapseBelow?: 'sm' \| 'md' \| 'lg'`                                                                                                                                                           | `nav`; ref to it                        |
| `SectionNavItem` (type)                    | `id: string`; `label: ReactNode`; `href: string`; `badge?: ReactNode`; `disabled?: boolean`                                                                                                                                                                                                                                                                                                                    | —                                       |
| `MenuLinkItem` (`components/DropdownMenu`) | `href: string` (required); `icon?`; `trailing?`; `destructive?`; `disabled?`; `textValue?`; `onSelect?`; other anchor attributes                                                                                                                                                                                                                                                                               | Radix item as an `a`; ref to the anchor |
| `SkipLink` (`patterns/SkipLink`)           | `href?: string` (default `'#main-content'`); `children?: ReactNode` (default "Skip to content"); anchor attributes                                                                                                                                                                                                                                                                                             | `a`; ref to it                          |
| `AppShell` (`patterns/AppShell`)           | `nav: ReactNode` (required); `brand?`; `account?`; `navLabel?: string` (default `'Primary'`); `railTheme?: 'light' \| 'dark'`; `collapsed?`, `defaultCollapsed?` (default `false`), `onCollapsedChange?`; `collapsible?: boolean` (default `true`); `navOpen?`, `defaultNavOpen?`, `onNavOpenChange?`; `mainId?: string` (default `'main-content'`); `labels?: Partial<AppShellLabels>`; `children` (the page) | `div`; ref to it                        |
| `AppShellLabels` (type)                    | `skipLink`, `collapse`, `expand`, `openNav`, `navTitle`: strings, with the defaults "Skip to content", "Collapse sidebar", "Expand sidebar", "Open navigation", "Navigation"                                                                                                                                                                                                                                   | —                                       |
| `useNavRail()` (`patterns/Sidebar`)        | returns `{ collapsed: boolean; inDrawer: boolean }`; `{ false, false }` outside an `AppShell`                                                                                                                                                                                                                                                                                                                  | —                                       |
| `NavItem` (changed)                        | new: `badgeLabel?: string`                                                                                                                                                                                                                                                                                                                                                                                     | unchanged                               |
| `Drawer` (changed)                         | new: `theme?: 'light' \| 'dark'`; `onCloseAutoFocus?: (event: Event) => void`                                                                                                                                                                                                                                                                                                                                  | unchanged                               |

Changed: a disabled `NavItem` link cancels its click. Internal: `packages/ui/src/patterns/Sidebar/rail-context.tsx` holds the provider `AppShell` uses; only `useNavRail` and its type are exported. Internal: `packages/ui/src/patterns/Tabs/tab-styles.tsx` exports the constants and the `TabsBreakpoint` type to `Tabs` and `SectionNav`; the package index does not export it.

### Edge cases

| Case                                                                                     | Expected behaviour                                                                                   | Covered by        |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------- |
| `value` names no item, or is not given                                                   | No link is current; no `aria-current`                                                                | AC-2              |
| An item with an external `href`                                                          | A plain link, as `Anchor` renders it                                                                 | T6                |
| A badge of `0`; a badge of `false` or `''`                                               | `0` is shown; `false` and `''` show nothing, as `Tab` does                                           | T6                |
| A row wider than its container                                                           | Scrolls sideways; focus rings are not clipped; the current link is scrolled into view                | AC-3, Final check |
| A vertical `SectionNav` without `collapseBelow`                                          | A column at every width                                                                              | AC-3              |
| A disabled link pressed with Enter                                                       | Nothing happens; focus stays                                                                         | AC-4, AC-9        |
| A right-to-left page with an overflowing row                                             | Out of scope: the current link is not scrolled into view (`scrollLeft` runs negative there)          | N/A               |
| A `MenuLinkItem` with a modified click (new tab)                                         | The browser's own behaviour; the menu closes as for any item                                         | T5                |
| A `SkipLink` whose target does not exist, or whose `href` is malformed                   | Nothing happens: no error, and the address does not change                                           | AC-6              |
| A `SkipLink` target that is focusable already                                            | Focused as it is; its `tabIndex` untouched                                                           | AC-6              |
| A `SkipLink` click with a modifier key                                                   | Left to the browser                                                                                  | AC-6              |
| A collapsed `NavItem` with no icon and a label that is an element                        | No first letter; the name stays in the link and the tooltip; the docs say to give rail items an icon | AC-11             |
| `badge={0}` in a collapsed rail                                                          | No dot; the badge's words stay                                                                       | AC-11             |
| A collapsible `NavSection` the application stored as closed, while the rail is collapsed | Shown open while collapsed (a product choice, in the docs); its stored state is untouched            | AC-11             |
| The drawer open while the window widens past `md`                                        | Stays open beside the rail, as `NavBar`'s does; documented                                           | Non-goals         |
| A link followed inside the drawer with a modifier key, or a disabled link                | The drawer stays open                                                                                | AC-13             |
| A brand that is only a logo                                                              | The drawer is titled by `labels.navTitle`, not the brand                                             | AC-13             |
| An `AppShell` with no `account` or no `brand`                                            | Their places are not rendered                                                                        | AC-13             |
| The rail's state restored on the server                                                  | The docs show a cookie read on the server passed as `collapsed`; never storage read while rendering  | T11               |
| Empty, malformed, concurrent, permission-denied and retried input                        | Out of scope: these components render what they are given and hold no data                           | N/A               |

## Verification

- **Setup:** Node 24 (`.nvmrc`) and pnpm 9.12.0; `pnpm install --frozen-lockfile`.
- **Commands:** build `pnpm build` · test `pnpm test` (one package: `pnpm exec turbo run test --filter=<name>`) · typecheck `pnpm typecheck` · lint `pnpm lint` · format `pnpm format:check` — defined in `package.json` and `turbo.json`, run by `.github/workflows/ci.yml`
- **Baseline:** F-17.
- **Final check:**
  - The criteria and their checks: SC-1 by AC-2 and AC-3; SC-2 by AC-5; SC-3 by AC-6 and AC-7; SC-4 by AC-4; SC-1 also by AC-9; SC-5 and SC-6 by AC-1, AC-7, AC-8 and AC-14; SC-7 by AC-10 to AC-15.
  - The executing session builds the docs site, serves `apps/docs-site/out` (`python3 -m http.server 4173 --bind 127.0.0.1`) and checks in a browser:
    - `/patterns/section-nav/`:
      - the row's underline sits on the list's border and moves to the current link;
      - the column draws its indicator at its inline end and folds to a row below `md`;
      - in a window about 600px wide (the docs sidebar is always shown, so the nav sits about 330px from the page's edge), `section-nav/default` with Billing current: the row scrolls sideways with focus rings whole, and Billing is in view when the page loads;
      - in the column and the folded column above `md`, every link's indicator lines up on the list's end border;
      - the settings example shows a row of groups over a column of pages;
    - `/components/dropdown-menu/`: the account menu's link items open with Enter and close the menu;
    - any docs page: nothing shows at the top start before the first Tab; the first Tab shows the skip link there; Enter moves focus to the page's content with no ring around it and no change of address;
    - `/patterns/tabs/`: looks exactly as before.
    - `/demo/app-shell/`, in a desktop-width window (and the 1024px frame on `/patterns/app-shell/` shows the same rail):
      - the rail is dark beside a light page;
      - the collapse button keeps focus, changes its name, and the rail shows icons with tooltips and dots for counts;
      - the brand adapts;
      - Tab from the top shows the skip link, and Enter puts focus in `<main>` with no ring around it.
    - `/patterns/app-shell/`, in the phone frame: the bar's menu button opens a dark drawer with the navigation and the account menu; following a link closes it; Escape closes it and focus returns to the menu button.
    - The docs home page, any docs page and `/404.html` opened directly: still in the docs shell, with its sidebar. (The local Python server answers an unknown address with its own error page, not with `404.html`; a static host serves it.)
  - Still for the maintainer: how a screen reader announces `SectionNav`'s current link (`"page"` and `"true"`), the skip link, a collapsed rail item (its name, then the same words as a description), a count read with its words, and the drawer; CI on the pull request.
  - Before any push: `git log -p origin/next-release..HEAD | grep -i -c -f .private/private-names.txt` → prints 0.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root.
- Tests need built packages. `pnpm exec turbo run test --filter=<name>` builds them first. Before running `vitest` directly in a fresh checkout, run `pnpm exec turbo run build --filter=<package>^...` (for example `--filter=@ship-it-ui/ui^...`).
- This repository is public. Do not name any consumer or product outside this repository in code, comments, tests, docs, changesets or commit messages. Say "a branded consumer".
- Commit messages follow the existing style, `type(scope): summary` (for example `feat(ui): ...`, `fix(ui): ...`, `docs: ...`), and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- A task that changes what a published package offers adds its own new file under `.changeset/`, named in its card, listing each changed package as `patch`. Never `minor` or `major`. The text says what a consumer can now do.
- No new dependency, and no change to any `package.json` or to the lockfile. A package imports only what its own `package.json` declares. `@ship-it-ui/icons` is already declared by `@ship-it-ui/ui`; import `IconGlyph` from it.
- Remove or rename no export, prop or prop value. Every new prop is optional unless the card says otherwise. Give each new prop a JSDoc comment: the docs site builds its props tables from them, and shows only props declared in this repository.
- Components: `'use client';` on the first line of a file that uses a hook, a context or an event handler; `forwardRef` on every new component that renders one element a ref can point at; a `displayName`; `className` merged with `cn` from `packages/ui/src/utils/cn.ts`; semantic token classes only (no hex or `oklch()` literals in class names). A prop name that collides with an HTML attribute (`title`) is removed from the extended type with `Omit` first.
- A new folder holds `<Name>.tsx`, `<Name>.test.tsx` and `index.ts`. The `index.ts` already exists, empty, and is already exported from `packages/ui/src/index.ts`: replace its content with `export * from './<Name>';` and do not edit `packages/ui/src/index.ts`.
- Text sizes are type-scale utilities (`text-eyebrow` 10px, `text-caption` 11px, `text-body-sm` 12px, `text-body` 13px, `text-title-sm` 14px, `text-title` 16px, `text-h4` 18px, `text-h3` 22px, `text-h2` 28px), never a pixel size such as `text-[12px]`. Size a glyph with `IconGlyph`'s `size` prop, not with a font-size class. Words in a status colour use the `-text` role (`text-err-text`, `text-accent-text`); borders and rings use the base role (`border-err`). Do not add a radius literal: use `rounded-xs`, `rounded-md`, `rounded-base` or a neighbour's class. Guard tests fail on each of these, and no task in this plan edits their allow-lists. The font-size guard counts every occurrence of an allowed literal, so a second `text-[12px]` in `DropdownMenu.tsx` fails it.
- Never infer a pixel size from a class name: the numeric spacing steps 5, 6 and 8 are 22, 28 and 40px here. Steps 1 to 4 are 4, 8, 12 and 16px. For any other fixed size use a bracket value such as `gap-[24px]`.
- A colour class goes on the element that wraps an `IconGlyph`, or on the button that holds it.
- Every link is rendered with `Anchor` from `packages/ui/src/components/LinkProvider`. A raw `<a` fails a guard test.
- Do not write `role="list"` on a `ul`: the lint rejects it as redundant. A `z-` class must be one of the layer utilities (`z-sticky`, `z-overlay`, `z-modal`, `z-popover`, `z-toast`, `z-tooltip`); an arbitrary `z-[...]` fails the layer guard.
- A default label has a prop to replace it. The maintainer chose capitalised defaults ("Skip to content", "Collapse sidebar"); use the wording in your card exactly.
- A visible title is rendered with `Heading` from `packages/ui/src/utils/Heading.tsx` and its level comes from a `titleAs` prop of type `HeadingLevel`.
- Tests use React Testing Library and `userEvent` (not `fireEvent`), and `vitest-axe` (`import { axe } from 'vitest-axe'`, then `expect(await axe(container)).toHaveNoViolations()`). Write the new tests first, run them against the unchanged code, and record in your report that they fail (a test for a new module fails on its import, and that is enough for that step). Then implement. Failing on an import does not show that a test can fail once the module exists: write each test of a prop so that it would fail if the prop were ignored, by asserting something the prop changes and that its absence does not. Restore console spies in `afterEach(() => vi.restoreAllMocks())`.
- Assert what an element is called with `toHaveAccessibleName` or `getByRole(role, { name })`. A test that something is absent must be paired with one that shows it present under the other condition, so that it can fail.
- Never run `git stash`: its stack is shared with the maintainer's checkout and with every other worktree. To set a change aside, write it to a patch file outside the repository (`git diff -- <files> > "$TMPDIR/<task>.patch"`, `git checkout -- <files>`, and later `git apply`).
- A docs example is a file under `apps/docs-site/examples/<name>/` that default-exports a component named `Example` and imports from `@ship-it-ui/ui`; a page shows it with `<LivePreview example="<name>/<file>" />` and a props table with `<PropsTable component="<DisplayName>" />`, and ends with `<EditOnGithub source="<the page's path>" />`. Copy the shape of `apps/docs-site/app/(docs)/patterns/breadcrumbs/page.mdx`. An example imports only components that exist at your task's start commit or that your own task builds. The registry and the props tables (`apps/docs-site/.generated/`) are generated by the docs build; run `pnpm --filter docs-site run generate` before reading them, since a cached build does not refresh them. Do not edit `apps/docs-site/content/navigation.ts` unless your card lists it: a page without a navigation entry still builds and is reachable by its address. An example is shown in a pane that is a centred flex row about 550px wide: give an example's root `w-full` when it should fill the pane, since a centred item otherwise shrinks to its content. A page with a mistyped example name or component name still builds and shows "Unknown example" or "No props metadata" in its place, so after the docs build run the two `grep` checks in your card's Verify: no built page may hold the first, and exactly seven existing pages hold the second.
- Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it; do not edit it. If your card tells you to keep every existing test unedited and one of them pins a behaviour the card changes, stop and report that test.
- Do not edit `docs/agent/MANIFEST.md`, anything under `.private/`, or files outside your card. Never run `git add -A` or `git add .`.
- A button that must stay focusable while it cannot act is given `aria-disabled="true"`, a click handler that does nothing, and the classes `aria-disabled:cursor-not-allowed aria-disabled:opacity-40`, as the retry button in `packages/ui/src/patterns/ErrorState/ErrorState.tsx` is. It is not given the native `disabled` attribute, which drops keyboard focus.
- While a portalled menu, popover or listbox is open, check it for accessibility with `expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()`, as `packages/ui/src/components/Select/Select.test.tsx` does near line 202: the popup is rendered at the end of `body`, outside any landmark, and landmarks are the page's job.
- Failing on an import does not show that a test can fail once the module exists. For each behaviour you add, break the code for one run after it passes, see the test fail, restore the code, and list in your report what you broke.
- A link that cannot act keeps its `href`, takes `aria-disabled="true"`, and cancels its own click with `event.preventDefault()`, composed with any `onClick` the caller passed (call the caller's handler only when the link can act). Links have no native `disabled`.
- A control with `outline-none` and a `focus-visible:ring-*` focus ring also takes `focus-visible:outline-hidden`, so it shows focus in forced colours ([a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md)). Plain `outline-hidden` without the prefix draws a permanent outline there.

### T1 — Empty modules for the new components

- **Depends on:** none
- **Covers:** FR-8, AC-8
- **Files:** `packages/ui/src/index.ts` (modify), `packages/ui/src/patterns/AppShell/index.ts` (new), `packages/ui/src/patterns/SectionNav/index.ts` (new), `packages/ui/src/patterns/SkipLink/index.ts` (new)
- **Do:** Three component folders are about to be filled by tasks that run side by side, and each needs a line in the package's one index file. So that those tasks never edit that shared file, add the lines now, pointing at modules that are still empty. Create each of the three `index.ts` files with the single line `export {};` and a one-line comment above it saying the component is added by a later commit. Add `export * from './patterns/AppShell';`, `export * from './patterns/SectionNav';` and `export * from './patterns/SkipLink';` to `packages/ui/src/index.ts` under `// Components — patterns`, where alphabetical order puts them: `AppShell` after `Alert` and before `Banner`, `SectionNav` after `RecordRow` and before `Sidebar`, `SkipLink` after `Sidebar` and before `Sparkline`. Move no existing line and change nothing else. No changeset: the package offers nothing new yet.
- **Verify:** `pnpm exec turbo run build typecheck lint --filter=@ship-it-ui/ui` → all pass; `grep -c "patterns/AppShell'\|patterns/SectionNav'\|patterns/SkipLink'" packages/ui/src/index.ts` → prints 3; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T2 — Tabs' styles move to a module SectionNav can share

- **Depends on:** none
- **Covers:** FR-1, AC-1
- **Files:** `packages/ui/src/patterns/Tabs/Tabs.tsx` (modify), `packages/ui/src/patterns/Tabs/tab-styles.tsx` (new), `packages/ui/src/patterns/Tabs/tab-styles.test.ts` (new)
- **Do:** A later task builds `SectionNav`, a row of links drawn exactly like `Tabs`. So the two never drift apart, move `Tabs`' class constants into one internal module that both import. This is a pure move: `Tabs` must render exactly the same classes and attributes afterwards, and `packages/ui/src/patterns/Tabs/Tabs.test.tsx` must pass without a single edit. Read `packages/ui/src/patterns/Tabs/Tabs.tsx` first. Create `packages/ui/src/patterns/Tabs/tab-styles.tsx` and move into it, unchanged and with their comments:
  - the types `TabsVariant`, `TabsBreakpoint` and `TabsLayout`, and the helper `isFoldable`;
  - `tabsListStyles` and `tabsTriggerStyles`;
  - `verticalRootClasses`, `verticalListClasses`, `verticalTabClasses` and `verticalPanelClasses`;
  - `foldableScrollerClasses`, `foldableListClasses` and `foldableTabClasses`;
  - the `actionsRow…`, `actionsClasses` and `actionsScrollerClasses` constants.

  Export each from the new module, and import them in `Tabs.tsx`. Leave `breakpointQuery`, the context and the components in `Tabs.tsx`. The new file starts with a comment saying it is internal: it is shared by `Tabs` and `SectionNav` and is not exported from the package. It is a `.tsx` file although it holds no JSX, because some style guard tests scan only `.tsx` files: `radius-literals.test.ts`, `globals.test.ts` (layers, focus rings, accent borders), `action-fill.test.ts` and `no-raw-anchor.test.ts`. Say so in that comment, naming them, so nobody renames the file to `.ts`. Do not add it to `packages/ui/src/patterns/Tabs/index.ts`. `TabsVariantProps`, which `Tabs.tsx` exports, stays exported from `Tabs.tsx` (it can import the `cva` it is built from).

  **Before you move anything**, render each configuration and write down the `className` and `data-tabs-layout` of the root, the list, the scroller wrapper, a tab and a panel. Use a throwaway test file you delete afterwards and do not commit. The configurations are: underline and pill, horizontal and vertical, vertical with `collapseBelow="md"`, and with `actions` and a `badge`. After the move, run the same file again and confirm every string is identical; say so in your report.

  Add `packages/ui/src/patterns/Tabs/tab-styles.test.ts`, a plain `.ts` test that imports the module and checks:
  - the underline trigger classes contain `data-[state=active]:border-accent`;
  - the foldable scroller classes contain `overflow-x-auto` and `p-[3px]`;
  - `isFoldable('vertical-md')` is true, and `isFoldable('vertical')` and `isFoldable(undefined)` are false.

  No changeset: nothing public changes.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `Tabs.test.tsx` and `tab-styles.test.ts`; `git diff 801dcb3 --stat -- packages/ui/src/patterns/Tabs/Tabs.test.tsx packages/ui/src/patterns/Tabs/index.ts` → prints nothing; `comm -23 <(git diff 801dcb3 -U0 -- packages/ui/src/patterns/Tabs/Tabs.tsx | grep '^-[^-]' | cut -c2- | sort -u) <(sed 's/^export //' packages/ui/src/patterns/Tabs/tab-styles.tsx | sort -u)` → prints nothing but import lines (every line taken out of `Tabs.tsx` is in the new module, at most with `export ` added); `grep -c "tab-styles" packages/ui/src/index.ts packages/ui/src/patterns/Tabs/index.ts` → prints 0 for each; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T3 — SkipLink

- **Depends on:** T1
- **Covers:** FR-6, AC-6
- **Files:** `packages/ui/src/patterns/SkipLink/SkipLink.tsx` (new), `packages/ui/src/patterns/SkipLink/SkipLink.test.tsx` (new), `packages/ui/src/patterns/SkipLink/index.ts` (modify), `packages/ui/src/styles/skip-link.test.ts` (new), `apps/docs-site/app/(docs)/patterns/skip-link/page.mdx` (new), `apps/docs-site/examples/skip-link/default.tsx` (new), `.changeset/skip-link.md` (new)
- **Do:** A keyboard user must Tab through every navigation link before reaching a page's content unless the page offers a skip link: the first focusable thing on the page, hidden until it has focus, that moves focus to the main content. Add `SkipLink` in `packages/ui/src/patterns/SkipLink/SkipLink.tsx`: a `forwardRef<HTMLAnchorElement, SkipLinkProps>` with `'use client';`. `SkipLinkProps` extends `AnchorHTMLAttributes<HTMLAnchorElement>` and declares, with JSDoc:
  - `href?: string`, default `'#main-content'`: the target, an id on the page's main content (an application shell gives its `<main>` that id);
  - `children?: ReactNode`, default `'Skip to content'`: the link's text.

  It renders `Anchor` (`packages/ui/src/components/LinkProvider`). For an address that starts with `#`, `Anchor` renders a plain link (`LinkProvider.tsx` near line 91).

  **The look.** The link is visually hidden until it has focus, and when focused it sits fixed at the top start of the window above everything. Use exactly these classes, merged with `className`: `not-focus:sr-only fixed start-3 top-3 z-tooltip rounded-md border border-border bg-panel px-3 py-2 text-body-sm font-medium text-text shadow outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden`. Do not use `sr-only` with `focus:not-sr-only`: compiled against this stylesheet, `focus:not-sr-only` sets `position: static` and `padding: 0` with a higher specificity than `fixed` and the padding, so the focused link would drop into the page's flow with no padding. With `not-focus:sr-only`, the hiding applies only while the link is not focused, and everything else always applies. The `z-tooltip` layer keeps it above a sticky header.

  **The behaviour.** A plain hash link adds an entry to the browser's history, and under a router that uses the hash it would change the route. So handle the click yourself:
  1. Call the caller's `onClick` first. Then return, leaving the browser's default, when the event's default was prevented, when it is not a primary-button click, or when a modifier key is held.
  2. Return too when `href` does not start with `#`. Otherwise prevent the default, even when no element has that id: a hash link would change the route under a router that uses the hash. Read the id with `decodeURIComponent` of the part after `#`, inside `try`, falling back to the raw part when it is malformed.
  3. When no element has that id, stop there. If the target has no `tabindex` attribute, set it to `-1`, and remove it on the target's next `blur`, so a later click on empty page space does not focus the content.
  4. Call `target.focus()`. Focusing scrolls the target into view.

  Enter on a link fires a click, so the keyboard takes the same path. Say in the JSDoc that:
  - the target should not show a focus ring of its own (`focus:outline-none` on a `<main>`), because the global focus outline would otherwise draw around the whole content;
  - the link belongs first in the page, before any navigation.

  **Tests first**, in `SkipLink.test.tsx`:
  - a link named exactly "Skip to content" with `href="#main-content"`;
  - `children` and `href` replace them;
  - with an element `<main id="main-content">` in the document, `userEvent.click` on the link moves focus to it, `location.hash` stays as it was, and the element has `tabindex="-1"` while focused and none after focus moves to another element;
  - an element that already has `tabIndex={0}` keeps it;
  - with no element of that id, nothing throws and `location.hash` is unchanged; an `href` of `#%E0%A4%A` (malformed) does not throw;
  - pressing Enter on the focused link moves focus to the target as a click does;
  - a click with `ctrlKey` held does not move focus (call the handler through `fireEvent.click(link, { ctrlKey: true })` if `userEvent` cannot express it, and say why in a comment);
  - the caller's `onClick` is called, and calling `preventDefault` in it leaves focus where it was;
  - the ref points at the link;
  - no accessibility violation.

  **Compile test.** Add `packages/ui/src/styles/skip-link.test.ts`, a node-environment test built like `packages/ui/src/styles/tabs-variant.test.ts` (read it: it compiles `globals.base.css` with `@tailwindcss/node` and reads the rules). It takes the classes `SkipLink` really renders, from `renderToStaticMarkup(createElement(SkipLink))` (`react-dom/server`, already a dev dependency), not from a copied list or an exported constant, and compiles them with a fresh `compile()` (a compiler keeps the classes of earlier builds). It shows:
  - `not-focus:sr-only` produces a rule whose selector contains `:not(:focus)` and whose declarations include `position: absolute`;
  - `fixed`, `start-3`, `top-3` and `z-tooltip` each produce a rule with no `:focus` in its selector;
  - no rule whose selector still contains `:focus` once `:not(:focus)` is removed declares `position` or `padding` (this is what `focus:not-sr-only` would do).

  Break each fix for one run (put `focus:not-sr-only` back; drop the `tabindex` removal; let a modified click through) and see a test fail.

  **Docs.** Add `apps/docs-site/app/(docs)/patterns/skip-link/page.mdx`, titled "SkipLink". It needs an example, `skip-link/default`: a `SkipLink` with `href="#skip-link-demo"` and, below it, a bordered box with `id="skip-link-demo"` and `tabIndex={-1}`, with a sentence telling the reader to Tab to the link. The root is `w-full`. Write short sections in plain words on:
  - what a skip link is for;
  - where it goes (first in the page);
  - what the target needs (the id, and no ring of its own);
  - why it moves focus instead of changing the address;
  - that the focused link shows at the top start of the window, not inside the example.

  Add the props table. Changeset for `@ship-it-ui/ui`: `SkipLink`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `SkipLink.test.tsx` and `skip-link.test.ts`; `pnpm exec turbo run build --filter=docs-site` → succeeds and lists `/patterns/skip-link`; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l` → prints 7; `pnpm --filter docs-site run generate && node -e "const d=require('./apps/docs-site/.generated/docgen.json');process.exit(d.SkipLink?0:1)"` → exits 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — A disabled NavItem link does not navigate, and shows focus in forced colours

- **Depends on:** none
- **Covers:** FR-4, AC-4
- **Files:** `packages/ui/src/patterns/Sidebar/Sidebar.tsx` (modify), `packages/ui/src/patterns/Sidebar/Sidebar.test.tsx` (modify), `.changeset/nav-item-disabled-link.md` (new)
- **Do:** `NavItem` (`packages/ui/src/patterns/Sidebar/Sidebar.tsx`) has two faults.
  - **A disabled link still navigates.** With `href` and `disabled`, it sets `aria-disabled` and `pointer-events-none`, which stops the mouse but not Enter. The caller's props are spread after its own, so nothing cancels the click.
  - **Its focus ring vanishes in forced colours.** The ring is `outline-none` plus a shadow ring, and forced colours drop box-shadows.

  Fix both, and change nothing else.
  1. In the link branch, destructure `onClick` from the anchor props. Pass the link an `onClick` that, when `disabled`, calls `event.preventDefault()` and returns without calling the caller's handler, and otherwise calls the caller's handler. Put it after the spread so it is the one used. Keep `aria-disabled` and the classes as they are. The button branch uses the native `disabled` and needs nothing.
  2. Add `focus-visible:outline-hidden focus-visible:-outline-offset-2` beside the ring in the shared class list. The outline is drawn inside the item, because `NavBar`'s vertical rail, which renders `NavItem`, scrolls in an element with no padding and would clip an outline drawn outside it.

  **Tests first**, in `Sidebar.test.tsx`:
  - a disabled `NavItem` with `href="/x"` and an `onClick` spy, inside a `LinkProvider` whose stub link records clicks: a click does not reach the stub's navigation, and the spy is not called. The stub calls the `onClick` it is given first and returns when the click's default is prevented, as a router's link does; alternatively, record click events with a `document` listener and assert `defaultPrevented`, as `NavBar.test.tsx` does in "marks a disabled href item with aria-disabled and prevents its click" (a spy on `HTMLAnchorElement.prototype.click` cannot see a `userEvent` click);
  - pressing Enter on it does the same;
  - the same item without `disabled` calls the spy once;
  - a `NavItem` has `focus-visible:outline-hidden` and `focus-visible:-outline-offset-2`.

  Break each fix for one run and see a test fail. Do not edit any existing test.

  Changeset for `@ship-it-ui/ui`, under "Changes in behaviour":
  - a disabled `NavItem` link no longer navigates or calls its `onClick`;
  - a focused `NavItem`, including `NavBar`'s vertical and drawer items, shows an outline in forced-colours mode.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `Sidebar.test.tsx` and `NavBar.test.tsx`; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T5 — MenuLinkItem: a menu item that is a router link

- **Depends on:** none
- **Covers:** FR-5, AC-5
- **Files:** `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.test.tsx` (modify), `packages/ui/src/components/DropdownMenu/index.ts` (modify), `apps/docs-site/app/(docs)/components/dropdown-menu/page.mdx` (modify), `apps/docs-site/examples/dropdown-menu/account-menu.tsx` (new), `.changeset/menu-link-item.md` (new)
- **Do:** An account menu holds links ("Profile", "Settings") as well as actions ("Sign out"). Today a menu item cannot be a link the app's router handles.

  Add `MenuLinkItem` to `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx`, beside `MenuItem`. Read `MenuItem` first. It renders a Radix menu item holding an icon span (`aria-hidden`, with a `text-[12px]` literal), the label in a span, and a trailing hint whose id becomes the item's description; it also derives `textValue` from its label with the file's `labelText`.

  **Shared parts.** Extract the icon span, label span and trailing span into one private function in the file, for example `itemParts({ icon, trailing, trailingId, children })`, used by both components. The font-size guard counts every occurrence of `text-[12px]` in this file and allows one, so the literal must stay in exactly one place. `MenuItem` must render exactly what it rendered before.

  **The component.** `MenuLinkItem` is a `forwardRef<HTMLAnchorElement, MenuLinkItemProps>`. `MenuLinkItemProps` extends `Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onSelect'>` and declares, with JSDoc:
  - `href: string` (required);
  - `icon?`, `trailing?` and `destructive?`, as `MenuItem`'s;
  - `disabled?: boolean`, `textValue?: string` and `onSelect?: (event: Event) => void`, passed to the Radix item. The JSDoc of `disabled` says the app's link component must not navigate when the click's default is prevented, as router links do not.

  It renders `<RadixMenu.Item asChild disabled={disabled} textValue={textValue ?? labelText(children)} onSelect={onSelect} className={cn(itemBase, destructive ? 'text-err-text' : 'text-text', className)} aria-describedby={…as MenuItem…}>`. Take `className` out of the anchor props and give it only to the Radix item, so `cn` merges it: Radix's Slot would otherwise join the two class lists, and a caller's `px-4` would not replace `px-[10px]`. Inside goes `<Anchor ref={ref} href={href} {...anchorProps} onClick={…}>{itemParts(…)}</Anchor>`, with `Anchor` from `../LinkProvider`. Radix clicks the item's element on Enter or Space and closes the menu after a selection, so the link is followed and the menu closes.

  **Disabled.** Radix does not stop a click on a disabled item: it only skips the selection. So the anchor's `onClick` calls `event.preventDefault()` and returns when `disabled`, and otherwise calls the caller's `onClick`. Export `MenuLinkItem` and `type MenuLinkItemProps` from `packages/ui/src/components/DropdownMenu/index.ts`.

  **Tests first**, in `DropdownMenu.test.tsx`. Open the menu by clicking its trigger, as the existing tests do; the menu is portalled.
  - A `MenuLinkItem href="/profile"` inside a `LinkProvider` whose stub link records clicks has role `menuitem`, is a link element with that `href`, and is rendered by the stub.
  - Focusing it and pressing Enter records one navigation and closes the menu (the `menu` role is gone).
  - A click does the same.
  - With `disabled`, a click records no navigation.
  - A click with `ctrlKey` held is not prevented (the browser may open a new tab) and the menu closes.
  - A caller's `className="px-4"` replaces `px-[10px]` on the item.
  - With an `icon` and `trailing="⌘P"`, its accessible name is the label alone and its description is the hint.
  - A `MenuItem` still renders as before (the existing tests).
  - No accessibility violation with the menu open (see the conventions for a portalled popup).

  Break the disabled guard for one run and see its test fail.

  **Docs.** Add `apps/docs-site/examples/dropdown-menu/account-menu.tsx`, an account menu:
  - the trigger is a `Button` (`variant="ghost"`) holding an `Avatar` (`size="sm"`), a name, and a `▾` in an `aria-hidden` span;
  - items are `MenuLinkItem`s "Profile" and "Settings" with internal `href`s, inside a `LinkProvider` whose component returns early when the click's default is prevented (as a router's link does), and otherwise records the address and does not navigate (copy the preview link setup from `apps/docs-site/examples/record-row/list.tsx`);
  - then a `MenuSeparator`, then a `MenuItem` "Sign out".

  Add a section "Links in a menu" to `apps/docs-site/app/(docs)/components/dropdown-menu/page.mdx`, before "Props", with `<LivePreview example="dropdown-menu/account-menu" />`. It explains in plain words:
  - that `MenuLinkItem` renders through the app's `LinkProvider`;
  - that Enter follows it and the menu closes;
  - that a menu opened from a dark region takes the document's theme, because it is portalled, so pass `data-theme` to `DropdownMenuContent` to match.

  Add `<PropsTable component="MenuLinkItem" />` under Props. Changeset for `@ship-it-ui/ui`: `MenuLinkItem`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `DropdownMenu.test.tsx` and `font-size-literals.test.ts`; `grep -c "text-\[12px\]" packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` → prints 1; `grep -c "dropdown-menu/account-menu" "apps/docs-site/app/(docs)/components/dropdown-menu/page.mdx"` → prints 1; `grep -c 'PropsTable component="MenuLinkItem"' "apps/docs-site/app/(docs)/components/dropdown-menu/page.mdx"` → prints 1; `pnpm --filter docs-site run generate && node -e "const d=require('./apps/docs-site/.generated/docgen.json');process.exit(d.MenuLinkItem?0:1)"` → exits 0; `pnpm exec turbo run build --filter=docs-site` → succeeds; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T6 — SectionNav

- **Depends on:** T1, T2
- **Covers:** FR-2, FR-3, FR-9, AC-2, AC-3, AC-9
- **Files:** `packages/ui/src/patterns/SectionNav/SectionNav.tsx` (new), `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` (new), `packages/ui/src/patterns/SectionNav/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/section-nav/page.mdx` (new), `apps/docs-site/examples/section-nav/default.tsx` (new), `apps/docs-site/examples/section-nav/vertical.tsx` (new), `apps/docs-site/examples/section-nav/settings-layout.tsx` (new), `.changeset/section-nav.md` (new)
- **Do:** Add `SectionNav`: a row, or a column, of links to the sections of an area such as settings, drawn exactly like underline `Tabs`, with the current one marked. Links, not tabs, because each section is its own page.

  Read `packages/ui/src/patterns/Tabs/tab-styles.tsx` and `Tabs.tsx` first, then `packages/ui/src/patterns/NavBar/NavBar.tsx`, which takes its items as data and marks the current one by id.

  **Props.** `SectionNav` is a `forwardRef<HTMLElement, SectionNavProps>` with `'use client';`. `SectionNavProps` extends `Omit<HTMLAttributes<HTMLElement>, 'children'>` and declares, with JSDoc:
  - `label: string` (required): the navigation landmark's name, for example "Settings";
  - `items: SectionNavItem[]` (required);
  - `value?: string`: the `id` of the current item. The page decides it from its own route; the package matches no routes.
  - `ariaCurrent?: 'page' | 'true'`, default `'page'`: use `'true'` for a row whose links lead to groups of pages, where the current link marks the group the page is in, not the page itself;
  - `orientation?: 'horizontal' | 'vertical'`, default `'horizontal'`;
  - `collapseBelow?: TabsBreakpoint`: vertical only; the column folds to a row below that breakpoint.

  `SectionNavItem` is exported as a type: `id: string`, `label: ReactNode`, `href: string`, `badge?: ReactNode`, `disabled?: boolean`, each with JSDoc; the JSDoc of `disabled` says the app's link component must not navigate when the click's default is prevented.

  **Structure.** Compute `layout` as `Tabs` does: `undefined` for a row, `'vertical'`, or `vertical-${collapseBelow}`. The root is `<nav aria-label={label}>` with `cn('flex min-w-0 flex-col', layout && verticalRootClasses, className)` and `data-tabs-layout={layout}`: a column, as `Tabs`' root is, so in a row the scroller and the list stretch across the full width and the underline runs under all of it. Inside it:
  1. **A scroller `div`** with `cn(foldableScrollerClasses, 'relative')` and `data-tabs-layout={layout}`, and a ref, for every layout but an unfolding column (`layout === 'vertical'`). A row always scrolls sideways when it overflows, and a folded column folds into such a row.
  2. **Inside the scroller, a `ul`** with:
     - `tabsListStyles({ variant: 'underline' })`;
     - `layout && verticalListClasses.underline`;
     - `foldableListClasses.underline` (the list spans its links, so the underline runs under all of them);
     - `m-0 list-none p-0`;
     - and `data-tabs-layout={layout}`.
  3. **One `li` per item**, keyed by `item.id`, with `flex tabs-vertical:flex-col` and `data-tabs-layout={layout}`, so each link is laid out as `Tabs` lays out a tab: in a column the `li` stacks its link and stretches it across the list, so every link's indicator lands on the list's end border.
  4. **Each link** is an `Anchor` with:
     - `tabsTriggerStyles({ variant: 'underline' })`, `layout && verticalTabClasses.underline`, `foldableTabClasses` and `data-tabs-layout={layout}`;
     - `focus-visible:outline-hidden focus-visible:-outline-offset-2` (the inset outline fits inside the scroller's 3px padding);
     - `aria-disabled:cursor-not-allowed aria-disabled:opacity-40`.

     The current link (`item.id === value`) has `data-state="active"`, which the shared trigger classes already style, and `aria-current={ariaCurrent}`. Other links have neither.

     A `disabled` item keeps its `href` and has `aria-disabled="true"` and an `onClick` that calls `event.preventDefault()`.

     A badge follows the label as `Tab` renders it: a space, then `<span className="bg-panel-2 text-text-muted text-eyebrow ms-[6px] rounded-full px-[6px] py-px font-mono">`. It is hidden for `false`, `''`, `null` and `undefined`, and `0` is shown.

  Every element that carries a `tabs-vertical:` class must carry `data-tabs-layout`, because the variant matches the element's own attribute. Do not call `matchMedia`: there are no arrow keys to inform, so CSS does all the work.

  **Scrolling the current link into view.** In a `useEffect` whose dependencies are `value` and a string of the items' ids (`items.map((item) => item.id).join('\n')`, so a new array with the same items does not snap the strip back), when the scroller exists and its `scrollWidth` exceeds its `clientWidth`, find the current link inside the scroller (`[aria-current]`). The scroller is `relative`, so it is the link's `offsetParent` and the link's `offsetLeft` is measured from it; without that, `offsetLeft` would be measured from the page and include everything to the left of the nav. If the link's box (`offsetLeft` and `offsetWidth`) lies outside the visible part (`scrollLeft` to `scrollLeft + clientWidth`), set `scroller.scrollLeft` so the link is centred, clamped to `0` and `scrollWidth - clientWidth`. Do not use `scrollIntoView`: it can scroll the window too. This is the only DOM read, and it happens in an effect. Right-to-left pages are out of scope for this scroll (their `scrollLeft` runs from 0 to negative); say so in a comment.

  **Tests first** in `SectionNav.test.tsx`, inside a `LinkProvider` whose stub link returns early when the click's default is prevented and otherwise records the click, where needed:
  - a `navigation` landmark named by `label`;
  - one link per item, in order, each through the stub for an internal `href`, and a plain link for `https://example.com`;
  - the item matching `value` has `aria-current="page"` and `data-state="active"`, and no other link has either;
  - with `ariaCurrent="true"`, the current link has `aria-current="true"`;
  - with a `value` that matches nothing, and with none, no link has `aria-current`;
  - a link with `badge={3}` is named "Billing 3", a badge of `0` is shown, and badges of `false` and `''` render no badge element;
  - a disabled link has `aria-disabled="true"`, and a click on it does not reach the stub's navigation;
  - for a row, no element has `data-tabs-layout`, and the scroller has `overflow-x-auto` and `relative`;
  - for `orientation="vertical"` and for `collapseBelow="md"`, every element in the container whose `className` contains `tabs-vertical:` has `data-tabs-layout` equal to `"vertical"` or `"vertical-md"`; there is no scroller for `"vertical"` and there is one for `"vertical-md"`; each `li` has `tabs-vertical:flex-col`;
  - scrolling: stub the sizes so the mount effect sees them — on `HTMLElement.prototype` (restored after the test), or on the elements followed by a rerender with a new `value`. Use a scroller `scrollWidth` of 600, `clientWidth` of 200 and `scrollLeft` of 0, and a current link with `offsetLeft` 450 and `offsetWidth` 80. Then `scrollLeft` is set to a value that puts the link in view, and `HTMLElement.prototype.scrollIntoView` (spied) was not called. When the link is already in view, `scrollLeft` is not changed. Rerendering with a new `items` array of the same items, after setting `scrollLeft` back to 0, leaves it at 0;
  - a disabled link: Enter on it leaves the click's default prevented, and `userEvent.tab()` reaches each link once, in order;
  - the ref points at the `nav`, and `className` is merged;
  - no accessibility violation for a row with a badge and a disabled item, and for a column.

  Break each behaviour for one run and see a test fail.

  **Docs.** Add `apps/docs-site/app/(docs)/patterns/section-nav/page.mdx`, titled "SectionNav", with three examples whose roots are `w-full`. Each passes `value` from state, changed by a `LinkProvider` component that returns early when the click's default is prevented (as a router's link does), and otherwise records the address and does not navigate (adapt the setup in `apps/docs-site/examples/record-row/list.tsx`, which does not check that).
  - `section-nav/default`: a row of five sections ("General", "Members", "Billing" with `badge={2}`, "Integrations", "Danger zone"), with "Billing" current at first.
  - `section-nav/vertical`: the same as a column with `collapseBelow="md"`, beside a short panel of text for the current section; the nav and the panel sit in `flex flex-col gap-4 md:flex-row`, so they stack below the same width at which the column folds.
  - `section-nav/settings-layout`: a row of three groups ("Workspace", "Integrations", "Account") with `ariaCurrent="true"` and the label "Settings groups", over a column of the current group's pages with `orientation="vertical"`, `collapseBelow="md"` and the label "Workspace settings", beside a panel, stacked below `md` the same way.

  Write sections in plain words on:
  - links or tabs: use `Tabs` when the panels are on the same page, `SectionNav` when each section is its own address;
  - marking the current section: `value`, decided by the page from its route;
  - `ariaCurrent` for a row of groups;
  - the column and `collapseBelow`, and that the page's layout around the nav must stack below the same width;
  - a long row: it scrolls, and the current link is brought into view.

  Add the props table for `SectionNav`. Changeset for `@ship-it-ui/ui`: `SectionNav`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `SectionNav.test.tsx` and `Tabs.test.tsx`; `pnpm exec turbo run build --filter=docs-site` → succeeds and lists `/patterns/section-nav`; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l` → prints 7; `pnpm --filter docs-site run generate && node -e "const d=require('./apps/docs-site/.generated/docgen.json');process.exit(d.SectionNav?0:1)"` → exits 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T7 — The docs site gets a skip link, a true z-index table and the navigation entries

- **Depends on:** T3, T5, T6
- **Covers:** FR-7, AC-7
- **Files:** `apps/docs-site/components/shell/AppShell.tsx` (modify), `apps/docs-site/app/(docs)/foundations/layout/page.mdx` (modify), `apps/docs-site/content/navigation.ts` (modify)
- **Do:** Three changes to the docs site.

  **1. A skip link in the docs site's own shell.** The shell (`apps/docs-site/components/shell/AppShell.tsx`) puts a top bar and a sidebar of about two hundred links before the page's `<main>`, which has no id. Add `<SkipLink />` from `@ship-it-ui/ui` as the first child of the shell's root `div`, before the top bar. Give the `<main>` `id="main-content"` and add `focus:outline-none` to its classes, so the skip link's focus does not draw the global outline around the whole page. Change nothing else in the shell.

  **2. The z-index table on `apps/docs-site/app/(docs)/foundations/layout/page.mdx`** lists values from 30 to 70 that match nothing in the tokens (`packages/tokens/src/z-index.ts`), which run from `base` (0) to `tooltip` (1600). Read the token file and `@utility z-*` in `packages/ui/src/styles/globals.base.css`, and replace the table with one row per layer:
  - its utility class;
  - its value;
  - what uses it, taken from the code: `grep -rn "z-dropdown\|z-sticky\|z-overlay\|z-modal\|z-popover\|z-toast\|z-tooltip" packages/ui/src --include=*.tsx`.

  Keep the sentence before the table true, and add one saying to use a layer class, never a number.

  **3. Navigation entries.** In `apps/docs-site/content/navigation.ts`, under Patterns, add to the group "Navigation", in alphabetical order:
  - `{ title: 'SectionNav', slug: 'patterns/section-nav' }`;
  - `{ title: 'SkipLink', slug: 'patterns/skip-link' }`.

  Check first that both page files exist; if one is missing, stop and report it. Move no existing entry.

  No changeset: only the docs site changes.

- **Verify:** `pnpm exec turbo run build lint typecheck --filter=docs-site` → passes; `grep -c "section-nav\|skip-link" apps/docs-site/content/navigation.ts` → prints 2; `grep -c "main-content" apps/docs-site/components/shell/AppShell.tsx` → prints 1 or more; `for c in z-base z-raised z-dropdown z-sticky z-overlay z-modal z-popover z-toast z-tooltip; do grep -c "$c" "apps/docs-site/app/(docs)/foundations/layout/page.mdx"; done` → prints 1 or more for each; `grep -cE '\|\s*(30|40|50|51|60|70)\s*\|' "apps/docs-site/app/(docs)/foundations/layout/page.mdx"` → prints 0; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l` → prints 7; `pnpm format:check` → passes
- **Kind:** docs · **Size:** S · **Reversibility:** safe

### T8 — NavItem and NavSection in a collapsed rail, and counts with meaning

- **Depends on:** T4
- **Covers:** FR-10, FR-11, AC-10, AC-11
- **Files:** `packages/ui/src/patterns/Sidebar/Sidebar.tsx` (modify), `packages/ui/src/patterns/Sidebar/rail-context.tsx` (new), `packages/ui/src/patterns/Sidebar/Sidebar.test.tsx` (modify), `packages/ui/src/patterns/Sidebar/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/sidebar/page.mdx` (modify), `.changeset/nav-rail.md` (new)
- **Do:** An application shell (a later task) shows its navigation in a rail that can collapse to icons, and in a drawer on a phone. `NavItem` and `NavSection` (`packages/ui/src/patterns/Sidebar/Sidebar.tsx`) must draw themselves for a collapsed rail. `NavItem` also needs a way to say what its count means. Read `Sidebar.tsx`, `packages/ui/src/patterns/TabBar/TabBar.tsx` (its badge, near line 137), `packages/ui/src/components/Tooltip/Tooltip.tsx` and `packages/ui/src/components/VisuallyHidden` first. Outside an application shell, both components must render exactly as before: the existing tests in `Sidebar.test.tsx` must pass unedited.

  **1. The rail context.** Create `packages/ui/src/patterns/Sidebar/rail-context.tsx` with `'use client';`:
  - `export interface NavRailState { collapsed: boolean; inDrawer: boolean }`;
  - a context whose default is `null`;
  - `export function NavRailProvider({ value, children })`: internal, used by the application shell. Its JSDoc says so; it is not exported from the package;
  - `export function useNavRailContext(): NavRailState | null`: internal, returns `null` outside a provider;
  - `export function useNavRail(): NavRailState`: public. It returns the context, or `{ collapsed: false, inDrawer: false }` outside a provider. Its JSDoc says it lets the brand, the account slot or an application's own rail rows adapt to a collapsed rail (for example, show a logo mark instead of the full logo).

  Add `export { useNavRail, type NavRailState } from './rail-context';` to `packages/ui/src/patterns/Sidebar/index.ts`, and nothing else from that file.

  **2. Counts with meaning.** Add `badgeLabel?: string` to `NavItem`'s props, with JSDoc: the words a screen reader hears for the badge, such as "3 unread". Without it, the badge is read as it is shown. When it is given and a badge is shown:
  - the visible badge span gets `aria-hidden="true"`;
  - after the label comes `<VisuallyHidden>, {badgeLabel}</VisuallyHidden>`, so the name reads "Inbox, 3 unread". This is `TabBar`'s pattern without its fixed English word.

  **3. A collapsed `NavItem`.** Read `useNavRailContext()`; the item is collapsed when it returns a value whose `collapsed` is true.
  - The label is rendered inside `VisuallyHidden`, so it stays the link's or button's name.
  - The mark is the icon as before. With no icon and a label that is a string, it is the label's first letter, upper-cased, in an `aria-hidden` span with the icon slot's classes and `text-body-sm font-medium`. With no icon and a label that is not a string, there is no mark; the JSDoc says to give rail items an icon.
  - The item centres its mark: add `justify-center` and `relative`.
  - A shown badge becomes an `aria-hidden` dot at the mark's top end: `absolute top-[4px] end-[4px] size-[6px] rounded-full bg-accent`. A badge of `0` gets no dot. Its words stay as visually hidden text: `, {badgeLabel}`, or `, {badge}` without it.

  **4. The tooltip.** When the context is present (inside the shell, which supplies the `TooltipProvider`), wrap the item in `<Tooltip open={collapsed && tipOpen} onOpenChange={setTipOpen}><TooltipTrigger asChild>{item}</TooltipTrigger><TooltipContent side="right">{label}</TooltipContent></Tooltip>`, with `const [tipOpen, setTipOpen] = useState(false)`. The tooltip is controlled in both states: switching between `open={undefined}` and `open={false}` would make Radix warn on every toggle of the rail. Keep the wrapper whether or not the rail is collapsed, so toggling the rail does not remount the links. `NavItem` calls `useState` and `useNavRailContext` on every render, before any branch. Outside the context, render no tooltip: Radix's tooltip needs its provider. Radix adds the tooltip's text to the item's description while it is open. Say so in a comment: the name is then heard twice by a screen reader, which the maintainer's check will judge.

  **5. A collapsed `NavSection`.**
  - The eyebrow's label stays in the document, inside `VisuallyHidden`.
  - Its icon, its `action` and its collapsible toggle are not rendered at all (not hidden), so no invisible control can take focus.
  - Its body is always shown, whatever `open` says, and its stored state is left untouched. This is a product choice; say so in the JSDoc.
  - The indent and its left border are dropped.
  - A thin `aria-hidden` divider (`mx-2 border-t border-border`) separates it from the section above.

  **6. Inside the drawer** the shell passes `collapsed: false`, so nothing collapses there.

  **Tests first**, in `Sidebar.test.tsx`. Render inside `NavRailProvider` and `TooltipProvider` where the context is needed. Do not edit any existing test. Cover:
  - **Badge words:** `NavItem` with `badge={3} badgeLabel="3 unread"` and label "Inbox" has the accessible name exactly "Inbox, 3 unread", and its visible badge is `aria-hidden`.
  - **Collapsed item:** the item keeps its name; its label element is visually hidden; an item with no icon and label "Billing" shows "B" in an `aria-hidden` mark.
  - **Collapsed badge:** a badge shows an `aria-hidden` dot and the name still ends with the count; `badge={0}` shows no dot and the name still ends with ", 0".
  - **Collapsed item with an element label:** an item with no icon and `label={<b>Billing</b>}` is named "Billing" and shows no first-letter mark.
  - **Unchanged outside the shell:** outside the provider, a `NavItem` with `badge={3}` and no `badgeLabel` has the accessible name it has today (read it from the unchanged code first and assert that exact string; in jsdom it is "Inbox3", with no space).
  - **Tooltip:** hovering or focusing a collapsed item shows a tooltip with its label; the item's `href` still works through a `LinkProvider` stub.
  - **Collapsed section:** a `NavSection` rendered with `collapsible open={false} onOpenChange={spy}` and an `action` button, inside a collapsed provider, renders no toggle and no action, shows its items although it is stored as closed, keeps its eyebrow text in the document, and does not call the spy. Rerendered with `collapsed: false`, its items are hidden again and its toggle is back.
  - **The hook:** `useNavRail()` read in a small test component gives `{ collapsed: true, inDrawer: false }` inside the provider and both `false` outside.
  - **Expanded inside the shell:** with `collapsed: false`, the item renders its visible label, and no tooltip opens on hover.
  - **Accessibility:** no violation for a collapsed rail of three items, one with a badge.

  Break each behaviour for one run and see a test fail.

  **Docs.** On `apps/docs-site/app/(docs)/patterns/sidebar/page.mdx`, add:
  - a section "Counts" on `badgeLabel`;
  - a section "In a collapsed rail", saying that inside `AppShell` items collapse to icons with tooltips, and that `useNavRail()` lets custom rows adapt.

  Changeset for `@ship-it-ui/ui`: `badgeLabel`, `useNavRail`, and the collapsed drawing inside an application shell.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `Sidebar.test.tsx` and `NavBar.test.tsx`; `git diff 801dcb3 -U0 -- packages/ui/src/patterns/Sidebar/Sidebar.test.tsx | grep '^-[^-]' | grep -v '^-import'` → prints nothing (no existing test line removed); `grep -c "NavRailProvider\|useNavRailContext" packages/ui/src/patterns/Sidebar/index.ts packages/ui/src/index.ts` → prints 0 for each; `pnpm exec turbo run build --filter=docs-site` → succeeds; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T9 — Drawer takes a theme

- **Depends on:** none
- **Covers:** FR-12, AC-12
- **Files:** `packages/ui/src/components/Dialog/Drawer.tsx` (modify), `packages/ui/src/components/Dialog/Drawer.test.tsx` (modify), `apps/docs-site/app/(docs)/components/dialog/page.mdx` (modify), `.changeset/drawer-theme.md` (new)
- **Do:** A drawer is rendered in a portal at the end of `body`, so it takes the document's theme. An application shell with a dark rail needs its phone drawer, which holds the same navigation, to be dark too. A dark region is a theme scope, `data-theme` on an element (decision `nested-theme-scopes-over-inverse-tokens`), and `Drawer` passes its props to the Radix root, so nothing reaches the content today.

  **1. Theme.** Add `theme?: 'light' | 'dark'` to `DrawerProps`. Its JSDoc says it sets the theme of the drawer's content, for a drawer opened from a region with its own theme; without it, the drawer takes the document's theme. Write it as `data-theme={theme}` on `RadixDialog.Content` (near line 216). The content already paints `bg-panel`, so it takes the scope's surface. Take `theme` out of the props that reach the root. The overlay stays in the document's theme.

  **2. Focus on close.** When a Radix dialog closes it returns focus to its own trigger. `Drawer` renders no trigger: the caller opens it through `open`. So after Escape, focus falls to the page body unless the caller can say where it goes. Add `onCloseAutoFocus?: (event: Event) => void` to `DrawerProps`, passed to `RadixDialog.Content`. Its JSDoc says: called when the drawer has closed and focus is about to move; call `event.preventDefault()` and focus the button that opened the drawer. Take it out of the props that reach the root too. Change nothing else.

  **Tests first**, in `Drawer.test.tsx`:
  - a small harness with a button that opens the drawer through state, a ref on that button, and `onCloseAutoFocus={(event) => { event.preventDefault(); buttonRef.current?.focus(); }}`: after opening and pressing Escape, the button has focus; without the prop, it does not (focus is on the body);
  - open a drawer with `theme="dark"` (through its trigger or `defaultOpen`) and the dialog element has `data-theme="dark"`; without `theme` it has no `data-theme`; no accessibility violation while open, scanned on `document.body` as the existing tests do.

  On `apps/docs-site/app/(docs)/components/dialog/page.mdx`, add one sentence near the Drawer example about `theme`. Changeset for `@ship-it-ui/ui`: `Drawer` takes `theme` and `onCloseAutoFocus`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `Drawer.test.tsx`; `pnpm exec turbo run build --filter=docs-site` → succeeds; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T10 — AppShell

- **Depends on:** T1, T3, T5, T8, T9
- **Covers:** FR-13, AC-13
- **Files:** `packages/ui/src/patterns/AppShell/AppShell.tsx` (new), `packages/ui/src/patterns/AppShell/AppShell.test.tsx` (new), `packages/ui/src/patterns/AppShell/index.ts` (modify), `.changeset/app-shell.md` (new)
- **Do:** Add `AppShell`, an application's frame: a skip link, a navigation rail that can be dark and can collapse to icons, an account slot, a bar and a drawer for the navigation on a phone, and the `<main>` landmark around the page. Its docs page is a later task.

  Read these first:
  - `packages/ui/src/patterns/SkipLink/SkipLink.tsx`;
  - `packages/ui/src/patterns/Sidebar/rail-context.tsx` and `Sidebar.tsx` (how `NavItem` and `NavSection` collapse, and why the shell must supply a `TooltipProvider`);
  - `packages/ui/src/components/Dialog/Drawer.tsx` (its `theme` and `title`);
  - `packages/ui/src/hooks/useControllableState.ts`;
  - `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx`, for `MenuLinkItem`, which one of this task's tests puts in the account slot;
  - `packages/ui/src/patterns/NavBar/NavBar.tsx`, which does a simpler version of the mobile part.

  **Props.** `AppShell` is a `forwardRef<HTMLDivElement, AppShellProps>` with `'use client';`. `AppShellProps` extends `Omit<HTMLAttributes<HTMLDivElement>, 'children'>` and declares, each with JSDoc:
  - `nav: ReactNode` (required): `NavSection` and `NavItem`s. It is rendered twice, in the rail and in the drawer, so it must hold no fixed ids, and a `NavSection`'s open state should be controlled so both copies agree;
  - `brand?: ReactNode`: rendered at the top of the rail, in the phone bar and in the drawer;
  - `account?: ReactNode`: rendered at the foot of the rail and in the drawer;
  - `navLabel?: string`, default `'Primary'`: the navigation landmark's name;
  - `railTheme?: 'light' | 'dark'`: the theme of the rail, the phone bar and the drawer;
  - `collapsed?: boolean`, `defaultCollapsed?: boolean` (default `false`) and `onCollapsedChange?: (collapsed: boolean) => void`. The application stores the state where it likes. Say in the JSDoc: an application rendered on a server restores it without a flash by reading it on the server, for example from a cookie, and passing `collapsed`; it must not read storage while rendering, because the server's HTML would not match. An application rendered only in the browser can read its stored value before its first render (in its store's initialiser) and pass `collapsed` or `defaultCollapsed`;
  - `collapsible?: boolean`, default `true`: shows the collapse button;
  - `navOpen?: boolean`, `defaultNavOpen?: boolean` (default `false`) and `onNavOpenChange?: (open: boolean) => void`: the phone drawer;
  - `mainId?: string`, default `'main-content'`;
  - `labels?: Partial<AppShellLabels>`, with `AppShellLabels` exported as a type: `skipLink`, `collapse`, `expand`, `openNav` and `navTitle`, defaulting to "Skip to content", "Collapse sidebar", "Expand sidebar", "Open navigation" and "Navigation";
  - `children`: the page.

  Use `useControllableState` for both states.

  **Structure, in this order,** inside a root `div` with `cn('flex min-h-svh flex-col md:flex-row', className)` and the caller's props:
  1. `<SkipLink href={`#${mainId}`}>{labels.skipLink}</SkipLink>`.
  2. A `TooltipProvider` (`delayDuration={300}`) around everything below, which the collapsed items' tooltips need.
  3. **The phone bar.**
     - A `<header>` with `data-theme={railTheme}` and the classes `bg-panel border-border text-text z-sticky sticky top-0 flex h-[52px] items-center gap-3 border-b px-3 md:hidden`. It is a `header`, the page's banner, so the brand in it is inside a landmark; the page's own header sits inside `<main>` and is not a second banner.
     - First a menu button: `type="button"`, `aria-label={labels.openNav}`, `aria-expanded={navOpen}`, `aria-haspopup="dialog"`, opening the drawer. It holds `<IconGlyph name="menu" size={20} />` and has the classes `text-text-muted hover:text-text inline-grid h-[36px] w-[36px] place-items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden`.
     - Then the brand, in `min-w-0 flex-1`.
  4. **The rail.**
     - A `<nav aria-label={navLabel}>` with:
       - `data-theme={railTheme}`;
       - `data-collapsed={collapsed || undefined}`;
       - the classes `bg-panel border-border text-text sticky top-0 hidden h-svh shrink-0 flex-col border-e md:flex`;
       - and `w-[56px]` when collapsed, `w-[240px]` otherwise.
     - Inside `NavRailProvider value={{ collapsed, inDrawer: false }}`:
       - the brand, when given, in a `div` with `px-[14px] pt-[14px] pb-2`;
       - a `div` with `flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-[10px]` holding `nav`. The padding leaves room for the items' focus rings, which a scrolling element would otherwise clip;
       - the account slot, when given, in a `div` with `border-border border-t p-[10px]`;
       - when `collapsible`, one collapse button. It has `type="button"`, `aria-label` set to `labels.expand` when collapsed and `labels.collapse` otherwise, and holds `<IconGlyph name="panelLeft" size={16} />`, with the same focus classes as the menu button. It sits in a `p-[10px]` row at the rail's foot.

       The rail itself is the navigation landmark, so the brand, the account slot and the collapse button are all inside it. Left outside any landmark, they would fail a whole-page accessibility scan (axe's `region` rule), which is the scan that applies to a component that is the whole page.

       The collapse button is the same element in both states, so it keeps focus when pressed. Give it no `aria-expanded`: the navigation is still read in full when the rail is narrow, so "collapsed" would mislead a screen-reader user.

  5. **The drawer.**
     - `<Drawer open={navOpen} onOpenChange={setNavOpen} side="left" title={labels.navTitle} theme={railTheme} width={280} onCloseAutoFocus={…}>`.
     - **Focus on close.** Keep a ref on the menu button. `onCloseAutoFocus` calls `event.preventDefault()` and focuses it. Without this, Radix would look for a trigger of its own, find none, and leave focus on the page body. Do not focus the button inside `onOpenChange`: the drawer's focus trap is still active then and would pull focus back.
     - It is titled with text, not the brand: a drawer titled by a logo alone is an unnamed dialog.
     - Inside `NavRailProvider value={{ collapsed: false, inDrawer: true }}` goes a `div` (`flex flex-col gap-3`) holding the brand, `<nav aria-label={navLabel}>` with `nav`, and the account slot.
     - **Closing on navigation.** The `div` has an `onClick` that closes the drawer when a link was followed.
       - It returns early when the click is not a primary-button click, or when a modifier key is held.
       - Otherwise, when `(event.target as Element).closest('a[href]')` is a link without `aria-disabled="true"`, it calls `setNavOpen(false)`.
       - Do not return early when the event's default was prevented. A router's link prevents the default on a plain click to navigate on the client, and React runs the link's handler before this one, so the event always arrives prevented. A disabled link is told apart by `aria-disabled`, which `NavItem` and `MenuLinkItem` both set.
       - Do not check that the link is inside the `div` in the DOM. React passes clicks up through portals, so a `MenuLinkItem` in an account menu opened from the drawer reaches this handler too, and following it should close the drawer. Say both points in a comment.
  6. **The page.** `<main id={mainId} className="min-w-0 flex-1 scroll-mt-[52px] focus:outline-none md:scroll-mt-0">{children}</main>`. `scroll-mt` keeps the skip link's target clear of the phone bar, and `focus:outline-none` keeps the global outline off the whole page when the skip link focuses it.

  Both layouts are in the page, and `md:` classes choose between them, so CSS draws the first paint and no media query runs in script. Say in the JSDoc:
  - a drawer left open while the window widens past `md` stays open beside the rail;
  - a menu opened from a dark rail is portalled and needs `data-theme` on its content;
  - `useNavRail()` lets the brand and the account slot adapt to a collapsed rail.

  **Tests first**, in `AppShell.test.tsx`, inside a `LinkProvider` whose stub link behaves as a router's link does: it calls the `onClick` it is given, returns when the default is prevented, and otherwise calls `event.preventDefault()` and records the address (copy `PreviewLink` from `apps/docs-site/examples/record-row/list.tsx`, adding the early return). A stub that does not prevent the default cannot show whether the drawer closes for a real router:
  - **Skip link:** the first link in the document is the skip link, and clicking it focuses `<main id="main-content">`.
  - **Landmarks:**
    - `getAllByRole('navigation')` holds one element named "Primary" while the drawer is closed, and it contains the brand, the account slot and the collapse button;
    - the phone bar is the one `banner`;
    - `navLabel` renames it;
    - there is no `complementary` landmark;
    - `main` holds the page.
  - **Rail theme:** the rail has `data-theme="dark"` with `railTheme="dark"`.
  - **Collapse:**
    - the collapse button is named "Collapse sidebar" and has no `aria-expanded` attribute;
    - pressing it with the keyboard keeps focus on the same element, renames it "Expand sidebar", gives the rail `w-[56px]` and `data-collapsed`, and calls `onCollapsedChange(true)`;
    - with `collapsed` given, the button only calls the handler;
    - with `collapsible={false}` there is no button.
  - **Collapsed items:** after collapsing, a `NavItem` with an icon is still named by its label, its label element is visually hidden, and focusing it shows a tooltip with the label.
  - **Labels:** custom `labels` give the skip link, the collapse and expand button, the menu button and the dialog their new names.
  - **`mainId`:** `mainId="app-main"` gives `<main id="app-main">` and a skip link with `href="#app-main"`.
  - **Slots:** `brand` and `account` appear in the rail and in the open drawer when given; with neither, their wrappers are not rendered.
  - **Starting states:** `defaultCollapsed` starts the rail at `w-[56px]`; `defaultNavOpen` starts with the dialog open.
  - **The hook:** a small child that calls `useNavRail()`, placed in `brand`, reports `collapsed: true` in a collapsed rail and `inDrawer: true` in the drawer.
  - **Drawer:**
    - the menu button has `aria-expanded="false"` and `aria-haspopup="dialog"`;
    - pressing it opens a dialog named "Navigation" with `data-theme="dark"` that holds a second `navigation` named "Primary" and the account slot;
    - the menu button now has `aria-expanded="true"`;
    - clicking a `NavItem` link inside closes the drawer, and the stub recorded the address;
    - with an `account` slot holding a `DropdownMenu` with a `MenuLinkItem`, opening that menu from the drawer and following the item closes the drawer;
    - a disabled `NavItem` link or a ctrl-click does not;
    - Escape closes it and focus returns to the menu button;
    - `navOpen` and `onNavOpenChange` work as a controlled pair.
  - **Accessibility:** with the drawer closed, no violation in a scan of `document.body` with every rule on, the `region` rule included, using a text brand and an account slot that is plain text: the shell is the whole page, so the page-level rule applies. With the drawer open, no violation in a scan of `document.body` with only the `region` rule off.
  - **The rest:** the ref points at the root, and `className` is merged.

  Break each behaviour for one run and see a test fail.

  Changeset for `@ship-it-ui/ui`: `AppShell` and `AppShellLabels`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `AppShell.test.tsx`, `Sidebar.test.tsx` and `Drawer.test.tsx`; `pnpm format:check` → passes
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T11 — The docs show the shell full page, in two frames

- **Depends on:** T5, T6, T7, T10
- **Covers:** FR-14, AC-14
- **Files:** `apps/docs-site/app/layout.tsx` (modify), `apps/docs-site/app/(docs)/layout.tsx` (modify), `apps/docs-site/app/page.tsx` (modify), `apps/docs-site/app/not-found.tsx` (new), `apps/docs-site/app/demo/app-shell/page.tsx` (new), `apps/docs-site/components/demo/AppShellDemo.tsx` (new), `apps/docs-site/components/docs/DemoFrame.tsx` (new), `apps/docs-site/app/(docs)/patterns/app-shell/page.mdx` (new), `apps/docs-site/content/navigation.ts` (modify)
- **Do:** `AppShell` is a whole page, so it cannot be previewed inside a docs page as the other components are:
  - it would nest a second `<main>` inside the docs site's own;
  - two examples would share the id `main-content`;
  - its skip link would appear in the window's corner;
  - its `md:` layout would follow the window, never showing the phone layout.

  Show it on a page of its own instead, framed twice on its docs page.

  **1. Move the docs shell out of the root layout.**
  - `apps/docs-site/app/layout.tsx` wraps every page in the docs site's shell (`<AppShell>` from `@/components/shell/AppShell`, near line 42). Keep the root layout's `html`, `head`, theme script, `body` and `ToastProvider`, and remove the shell from it.
  - Wrap the docs pages' group layout (`apps/docs-site/app/(docs)/layout.tsx`, which returns `<DocsArticle>{children}</DocsArticle>`) in that shell instead.
  - Wrap the home page's content (`apps/docs-site/app/page.tsx`) in the same shell, so it looks as before.
  - Add `apps/docs-site/app/not-found.tsx`. There is none today, so the 404 page is Next's default, drawn inside the root layout, and it would lose the docs shell with this move. Give it a short message ("This page does not exist.") and a `TextLink` home, wrapped in the docs shell. The link's address is `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`: the docs site sets up no link provider, so a plain `/` would leave the site when it is deployed under a base path.
  - Check with `ls apps/docs-site/app` that no other route lives outside `(docs)`; if one does, wrap it too and say so.

  The docs shell's own name collides with the package's `AppShell`. Import the package's as `AppShell as ShipAppShell` wherever both meet.

  **2. A full-page demo.** Create `apps/docs-site/components/demo/AppShellDemo.tsx` (`'use client'`), a small application built only from this package:
  - **Frame:** a light page (`data-theme="light"` and `bg-bg text-text` on a wrapper) with `AppShell` and `railTheme="dark"`.
  - **Brand:** a short text logo with a glyph. A small component reads `useNavRail()` and shows only the glyph, with a visually hidden name, when collapsed.
  - **Navigation:** two `NavSection`s of `NavItem`s with `IconGlyph` icons and internal `href`s, one current from state. One item has `badge={3}` and `badgeLabel="3 unread"`, and one has no icon. The `NavSection`s' open state is controlled.
  - **Account:** a `DropdownMenu` whose trigger is a `Button` holding an `Avatar` and a name (only the avatar when collapsed, with the name visually hidden). Its content has `data-theme="dark"`, and its items are `MenuLinkItem`s "Profile" and "Settings" and a `MenuItem` "Sign out".
  - **Page:** a `PageContainer` with a `PageHeader` titled from the current item, and, on the settings item, a `SectionNav` row of groups.
  - **Links:** a `LinkProvider` component that calls the `onClick` it is given, returns when the default is prevented, and otherwise sets the current item from the address without navigating.
  - **Collapse:** held in state, with a comment saying a real application restores it from a cookie read on the server.

  Create `apps/docs-site/app/demo/app-shell/page.tsx`, which renders only `<AppShellDemo />`. It sits outside `(docs)`, so it has no docs shell. Give it a `metadata` title "AppShell demo".

  **3. The frames.** Create `apps/docs-site/components/docs/DemoFrame.tsx`, an `iframe` whose `src` is `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demo/app-shell/` (the site uses `trailingSlash: true` and a base path from the environment, `apps/docs-site/next.config.mjs`). It takes a required `title`, a required `width` in pixels, written as the `iframe`'s `width` attribute, and a `height` (default 560), with `loading="lazy"` and the classes `border-border rounded-base block border`. It wraps the `iframe` in a `div` with `overflow-x-auto`, and does not cap the `iframe`'s width: the docs' text column is about 600px wide, narrower than `md` (768px), and inside an `iframe` the `md:` classes follow the frame's own width. A frame that shrank to the column would show the phone layout and never the rail.

  **4. The docs page.** Create `apps/docs-site/app/(docs)/patterns/app-shell/page.mdx`, titled "AppShell". It has:
  - a short introduction;
  - a section "Try it" with two frames: "AppShell demo, wide", `width={1024}`, which shows the rail and scrolls sideways inside the column (the rail is at its start, so it shows on load); and "AppShell demo, phone", `width={375}`, which shows the bar and the drawer. Under them, a `TextLink` to `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demo/app-shell/` reading "Open the demo full page";
  - sections in plain words on:
    - what it assembles;
    - the skip link and `<main>`, with `PageContainer` going inside;
    - keeping the rail's state: for an application rendered on a server, a short code block that reads a cookie on the server and writes it in `onCollapsedChange`, and the warning against reading storage while rendering there; for one rendered only in the browser, a sentence and a short example that reads its stored value before the first render;
    - the navigation rendering twice: no fixed ids, and controlled sections;
    - adapting the brand and account slot with `useNavRail()`;
    - a dark rail and menus opened from it (pass `data-theme` to their content);
    - the drawer staying open if the window widens;
  - `<PropsTable component="AppShell" />`.

  **5. Navigation.** In `apps/docs-site/content/navigation.ts`, add `{ title: 'AppShell', slug: 'patterns/app-shell' }` to the Patterns group "Layout", in alphabetical order. Move no other entry.

  There is no unit test for the docs site; the checks are the build and the built HTML.

- **Verify:** `pnpm exec turbo run build lint typecheck --filter=docs-site` → passes, and the build lists `/patterns/app-shell` and `/demo/app-shell`; `grep -o "<iframe" apps/docs-site/out/patterns/app-shell/index.html | wc -l` → prints 2; `grep -o 'width="1024"' apps/docs-site/out/patterns/app-shell/index.html | wc -l` → prints 1 or more; `for f in index.html patterns/tabs/index.html 404.html; do grep -o '<aside' apps/docs-site/out/$f | wc -l; done` → prints 1 for each (the docs sidebar is there once: not missing, not doubled; each built page is one line, so count matches, not lines); `for f in index.html patterns/tabs/index.html 404.html; do grep -o 'id="main-content"' apps/docs-site/out/$f | wc -l; done` → prints 1 for each; `grep -o '<aside' apps/docs-site/out/demo/app-shell/index.html | wc -l` → prints 0 (the demo is outside the docs shell); `grep -o 'id="main-content"' apps/docs-site/out/demo/app-shell/index.html | wc -l` → prints 1; `grep -c "app-shell" apps/docs-site/content/navigation.ts` → prints 1; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l` → prints 7; `pnpm --filter docs-site run generate && node -e "const d=require('./apps/docs-site/.generated/docgen.json');process.exit(d.AppShell?0:1)"` → exits 0; `pnpm format:check` → passes
- **Kind:** docs · **Size:** M · **Reversibility:** safe

### T12 — The branded fixture uses AppShell

- **Depends on:** T10
- **Covers:** FR-15, AC-15
- **Files:** `apps/branded-fixture/app.tsx` (modify)
- **Do:** `apps/branded-fixture` is the repository's stand-in for a branded consumer. CI type-checks it against the built package, and its tests compile its stylesheet against the package's output. Its page (`apps/branded-fixture/app.tsx`) builds a dark sidebar by hand. It wraps `Sidebar`, itself an `<aside>`, in another `<aside data-theme="dark">`, nesting two complementary landmarks.

  Rebuild that page on `AppShell` from `@ship-it-ui/ui`:
  - `railTheme="dark"`;
  - a short text `brand`;
  - `nav` holding a `NavSection` with the two `NavItem` links it has today ("Overview", current, and "Settings");
  - the existing `<main>` content passed as children, without its own `<main>` element (the shell renders it). Keep its classes on a `div`.

  Keep the outer `data-theme="light"` page, the `LinkProvider` and its `AppLink`, and every other component it renders, and change nothing else in the fixture.

- **Verify:** `pnpm exec turbo run typecheck test lint --filter=branded-fixture` → all pass; `grep -c "AppShell" apps/branded-fixture/app.tsx` → prints 1 or more; `grep -c "<aside" apps/branded-fixture/app.tsx` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Empty modules for the new components"]
  T2["T2: Tabs' styles move to a module SectionNav can share"]
  T3["T3: SkipLink"]
  T4["T4: A disabled NavItem link does not navigate, and shows focus in forced colours"]
  T5["T5: MenuLinkItem: a menu item that is a router link"]
  T6["T6: SectionNav"]
  T7["T7: The docs site gets a skip link, a true z-index table and the navigation entries"]
  T8["T8: NavItem and NavSection in a collapsed rail, and counts with meaning"]
  T9["T9: Drawer takes a theme"]
  T10["T10: AppShell"]
  T11["T11: The docs show the shell full page, in two frames"]
  T12["T12: The branded fixture uses AppShell"]
  T1 --> T3
  T1 --> T6
  T2 --> T6
  T3 --> T7
  T5 --> T7
  T6 --> T7
  T4 --> T8
  T1 --> T10
  T3 --> T10
  T5 --> T10
  T8 --> T10
  T9 --> T10
  T5 --> T11
  T6 --> T11
  T7 --> T11
  T10 --> T11
  T10 --> T12
```

- Wave 1: T1, T2, T4, T5, T9 (can run in parallel)
- Wave 2: T3, T6, T8 (can run in parallel)
- Wave 3: T7, T10 (can run in parallel)
- Wave 4: T11, T12 (can run in parallel)
- Critical path: T1 → T3 → T7 → T11

T1 comes first because the skip link, the section nav and the shell need their folders' lines in the package index, which no later task may edit. The style move (T2), the `NavItem` fix (T4), the menu link item (T5) and the `Drawer` theme (T9) share no file with T1 or each other and run beside it; with five ready, the executor runs four and the fifth waits. The skip link (T3) waits for the scaffold, `SectionNav` (T6) for the scaffold and the style move, and the collapsed rail (T8) for the `NavItem` fix, since both edit `Sidebar.tsx` and its test. The docs-site task (T7) waits for the skip link, the section nav and the menu link item; `AppShell` (T10) for the scaffold, the skip link, the rail, the drawer and the menu link item, which one of its tests uses. Last, the docs demo (T11) needs the shell, the docs-site task (both edit `navigation.ts`) and the components its demo shows, and the branded fixture (T12) needs the shell.

## Open questions

- OQ-1 (answered 2026-12-14): the casing of the new default labels: the skip link's, and the shell's. The voice guide's casing table makes interface chrome all lowercase (F-14); the usual wording is capitalised. The maintainer chose "Capitalised (Recommended)": "Skip to content", "Collapse sidebar", "Expand sidebar", "Open navigation", "Navigation", as written in T3 and T10.
- OQ-2 (answered 2026-12-13): split the shell into a later plan, as the design challenge recommended? The maintainer chose "Fold the shell into this plan"; T8 to T12 are the shell.
- OQ-3 (non-blocking): should `SectionNav` take a `pill` look like `Tabs`? Owner: a follow-on — default if unanswered: no, until a use appears.
- OQ-4 (non-blocking): should link items come to `ContextMenu` and the menubar? Owner: a follow-on — default if unanswered: no.
- OQ-6 (non-blocking): should the shell close its drawer when the window widens past `md`? Owner: a follow-on — default if unanswered: no; it needs a media query in script, which the shell avoids.
- OQ-7 (non-blocking): should `SectionNav` items take `badgeLabel`, as `NavItem` does, so a count is read with its meaning? Today a badge is read as a bare number ("Billing 2"). Owner: a follow-on — default if unanswered: no; a caller can pass a badge node with its own hidden words, as `Tab` documents.
- OQ-5 (non-blocking): `NavBar`'s horizontal links still lose their focus ring in forced colours, and its disabled links are focusable though its docs say keyboard navigation passes over them. Owner: a follow-on — default if unanswered: left as they are, like `Button`.

## Audit

**Design challenge, 2026-12-13.** One independent agent was given the first design, which put the shell and section navigation in one plan, and asked for the strongest case against it. It compiled the proposed classes against the real stylesheet and ran six probes in jsdom. It changed the plan in these ways:

- **The split:** the shell is the next plan.
- **The skip link:** classes that work when focused (F-15); a layer class; focus moved by script so the address does not change; and the target's ring removed in the docs site.
- **`SectionNav`:** marks its current link with the attribute `Tabs`' classes already style, so `Tabs` is untouched, and offers `ariaCurrent="true"` for a row of groups; its list items are flex items, and every styled element carries the layout attribute.
- **`MenuLinkItem`:** a new component rather than `href` on `MenuItem`, with a guard against a disabled link item navigating (F-16).
- **`NavItem`'s disabled-link fix:** composes with the caller's handler.
- **The docs' z-index table:** fixed.
- **Cut:** `badgeLabel` on `NavBar` items, and a pill look.

**The shell folded in, 2026-12-13.** At the first approval the maintainer approved building and pushing, asked what the skip link is for, and chose to fold the shell into this plan. The plan was revised: T1 gained the shell's folder, and T8 to T12, the requirements FR-10 to FR-14, SC-7 and the shell's facts, assumptions, risks and checks are new. The first seven tasks are as reviewed below. The revised plan has its own full review, recorded after this. The linter rates T10 size L: it is one component, and splitting it would have a second agent rewrite the first one's file, so it is kept whole and its card is written to be followed step by step.

**Full review of the combined plan, 2026-12-13.** Five reviewers again, concentrating on the shell, then a second agent on each finding rated blocker or major. Fourteen findings after merging: five confirmed as major, three confirmed as minor and six minor; none against the approach. Every one was applied.

- **Major, applied — the drawer never closed for a real router.** Its close handler stopped when the click's default was prevented, and a router's link always prevents it. The handler now tells a disabled link by `aria-disabled` and relies on React's bubbling, so a link in a portalled account menu closes the drawer too. The test's link stub prevents the default as a router does.
- **Major, applied — focus was lost when the drawer closed.** Radix returns focus to its own trigger, and `Drawer` has none. `Drawer` now passes `onCloseAutoFocus` (T9), and the shell focuses its menu button (T10).
- **Major, applied — the brand, account slot and collapse button sat outside every landmark**, which fails a whole-page scan (shown with axe). The rail itself is now the `nav`, the phone bar is a `header`, and the shell's test scans the whole page with the `region` rule on.
- **Major, applied — the "wide" docs frame could never show the rail.** The docs column is about 600px, narrower than `md`. The wide frame is now a fixed 1024px that scrolls inside the column, with a link to the full-page demo, and the Final check looks at the rail on the demo route.
- **Major, applied — T11's check looked for a sidebar item on the home page**, where the docs sidebar shows none. It now counts the sidebar's `aside` (exactly one, so a doubled shell fails too) on the home page, a docs page and the 404 page.
- **Applied, smaller:**
  - a `not-found` page keeps the docs shell on the 404 page;
  - the tooltip stays controlled, so Radix does not warn on each toggle;
  - tests were added for a section stored as closed, an element label, `badge={0}`, and every `AppShell` prop;
  - the fixture has its own criterion (AC-15);
  - the criterion for badge words (AC-10) states the name `NavItem` really has today;
  - the docs cover applications rendered only in the browser;
  - T9 builds the docs.

**Recheck of the combined plan, 2026-12-14.** One reviewer read the revised plan against each of the fourteen findings: all resolved. It found four small new points, all applied: T10 waits for T5, whose `MenuLinkItem` one of its tests uses; the Final check opens `/404.html` directly, because the local server does not serve it for a wrong address; the not-found page's home link carries the base path; and the Approach now describes the rail as T10 builds it.

**Full review of the first version, 2026-12-13.** Five reviewers (executor, grounding, adversary, scope, tests), then a second agent on each finding rated blocker or major. They raised many findings, merged to sixteen: two confirmed as major, two confirmed as minor and twelve minor; none against the approach. Every one was applied.

- **Major, applied:** the current-link scroll measured `offsetLeft` from the page, not from the scroller. On a page with anything to the left of the nav it would scroll the current link out of sight (shown in headless Chrome). The scroller is now `relative`, so it is the links' `offsetParent`. The test stubs sizes so the mount effect sees them, and the Final check looks at an overflowing row at desktop width. Right-to-left pages are out of scope for this scroll.
- **Major, applied:** the structure as written did not lay out like `Tabs` (shown in headless Chrome):
  - in a column each link was only as wide as its label, so the indicator floated beside the text;
  - in a row the underline stopped after the last link.

  The root is now a column like `Tabs`' root, each list item is `flex tabs-vertical:flex-col`, and a test checks the layout attribute on every element that carries a `tabs-vertical:` class.

- **Applied:**
  - The scroll effect depends on the items' ids, not on the array, so a re-render does not snap the strip back.
  - The skip link's compile test reads the classes `SkipLink` renders and rejects any focus-only position or padding.
  - `tab-styles` is a `.tsx` file, so the style guards still scan the moved classes, and T2's check proves every moved line arrived unchanged.
  - `FR-4` is split, so each task covers its own disabled link.
  - `NavItem`'s outline is drawn inside the item (`NavBar`'s rail scrolls with no padding), and V-2 says `NavBar`'s vertical items gain it.
  - `MenuLinkItem` merges a caller's `className` on the item.
  - The skip link never falls back to a hash navigation and survives a malformed id.
  - The example link adapters respect a prevented click, and the `disabled` JSDoc says router links must.
  - The column examples stack below the fold width.
  - The z-index check proves the old values are gone.
  - The dropdown page's example and props table are checked.
  - The edge cases have tests: Enter on a disabled link, one Tab stop per link, and a modified click on a menu link.

**Recheck of the first version, 2026-12-13.** One reviewer read the revised plan against each earlier finding: 15 of 16 resolved, and the last (the menu link's props table) is now checked in T5's Verify. It found four small new problems and one in the Final check, all applied: the section-nav overflow check now names a window width and a current section that test the scroll fix; T2's comment names the guards that scan only `.tsx` files; T3's and T5's checks catch a mistyped props table; T7 waits for T5; and T4's test method can see a `userEvent` click.

Not covered by the review: how a screen reader announces the current link and the skip link (the maintainer's check), and CI, which first sees this work on the pull request.

## Status

2026-12-14, built: 12 of 12 tasks done on `next-release` (commits `16cb255` to `76caa9f`, then this record), and pushed on the go-ahead the maintainer gave at approval, together with the two earlier local commits `65fa0cd` and `801dcb3`. No pull request is open.

Still to be shown, and by whom:

- **Screen readers:** no test can hear one. The maintainer listens to:
  - the skip link, in the demo and on the docs site;
  - a collapsed rail item: its name, then the same words again as the tooltip's description (A-5);
  - a count read with its words ("Inbox, 3 unread");
  - the phone drawer: its name, its navigation, and focus returning to the menu button;
  - `SectionNav`'s current link, as `"page"` and as `"true"` (A-3).
- **CI:** it runs on pull requests and on `main`, so it first sees this work on the pull request from `next-release`.

Tasks and their commits (each `Verify` was run by the executor on the branch before the task counted): T1 `cf7e750` · T2 `01aa0ed` · T4 `564700b` · T5 `5c818f5` · T9 `dd2f432` · T3 `52ecb94` · T8 `9dbd521` · T6 `2760d12` · T7 `364feac` · T10 `277922d` · T11 `6aec35b` · T12 `79ece1a`. Fix commits after the review: `a2d954e`, `bad80bb`, `534f7bc`, `df41249`, and `76caa9f` after the review of the fixes.

Checks:

- **On `79ece1a`, all twelve tasks:**
  - `pnpm test:force` 18 of 18 tasks, 2,749 tests (`@ship-it-ui/ui` went from 1,929 to 2,066);
  - `pnpm typecheck:force` 19 of 19, `pnpm lint` 19 of 19, a forced `pnpm build` 10 of 10, `pnpm format:check` passes;
  - `pnpm changeset status` lists patch bumps only;
  - the test-diff check of AC-8 prints only import lines;
  - `Tabs.test.tsx` is unchanged since `801dcb3`, and every line taken out of `Tabs.tsx` is in `tab-styles.tsx`.
- **On `df41249`, after the fixes** (then `76caa9f` changed four files; the ui tests, 2,100, with typecheck and lint, the docs build, lint and typecheck, and the format check were run again and pass):
  - `pnpm test:force` 18 of 18 tasks, 2,782 tests (`@ship-it-ui/ui` 2,099);
  - the forced typecheck, lint, the forced build and the format check pass;
  - no page of the built docs holds "Unknown example", the same seven hold "No props metadata", and React's button-in-button warning is gone from the test run.

In a browser, on the built docs site:

- **The shell on a wide window (`/demo/app-shell/`):**
  - the rail is dark beside a light page, with one navigation landmark;
  - the skip link is a 1px box until focused, then shows at the top start with its padding; Enter moves focus to `<main>` with no outline and no change of address;
  - the collapse button keeps focus, changes its name, and the rail goes from 240px to 56px;
  - collapsed items keep their names, show tooltips (with the count's words after the fix) and a dot for a count.
- **The shell on a phone (the 375px frame on `/patterns/app-shell/`):**
  - the bar shows and the rail does not;
  - the menu button opens a dark drawer named "Navigation" holding the navigation and the account menu;
  - following a link closes it, and Escape closes it and returns focus to the menu button.
- **`SectionNav`:** the row's underline spans the row; the column's links all end on the list's edge. In a row narrowed to 240px, with the nav 611px from the page's edge, choosing a far section scrolls it into view and the window does not move.
- **Elsewhere:** the account menu's link items follow with Enter and close the menu; the 404 page is in the docs frame; the z-index table lists the nine layers.

The executor's browser would not resize its window, so it saw the phone layout only in the docs frame. The accessibility reviewer tested real widths from 1280px to 320px in headless Chromium.

Reviews:

- **First round:** three independent reviewers read the whole change.
  - Code and fit: nothing blocking; five findings.
  - Tests: 191 mutations, 165 caught. Four gaps blocked: a collapsed item's icon, a plain section's eyebrow in a collapsed rail, the classes that switch bar and rail at `md`, and drawer links followed with Meta, Shift or Alt.
  - Accessibility and docs, in headless Chromium with axe, keyboard and forced colours: nothing blocking; four findings to fix and five smaller ones.
- **Fix round:** four commits fixed all of these.
- **Review of the fixes:** one reviewer read the four fix commits, broke the code behind each new test (about 40 breaks, all caught), and checked the side effects in headless Chromium: nothing blocks. Its four small points were fixed by the executor in `76caa9f` and verified by the executor only: the collapsible toggle's click area and focus ring had shrunk to the text line and reach into the row's padding again (checked in a browser: 203 by 25px, the label unmoved); a changeset sentence; and two sentences on the `AppShell` page.

Deviations from the cards, and what the build added:

- The run worked directly on `next-release`, which it did not create, as the maintainer chose at approval. The shell was folded into this plan at the maintainer's choice (OQ-2).
- **An older fault fixed in its own commit (`df41249`).** A collapsible `NavSection` rendered its `action` inside its toggle button: invalid HTML, and a click on the action also toggled the section. The action now sits beside the toggle. This is a visible change outside the plan's list: the chevron comes before the action, and the toggle is named by the label alone. It has its own changeset.
- **Fixes after the review:**
  - `AppShell`'s tooltip provider no longer wraps `<main>`, where it replaced the application's own tooltip delay.
  - A link with a `target` other than `_self`, or with `download`, leaves the drawer open.
  - A collapsed item's tooltip shows its count's words; an empty badge (`false` or `''`) draws no dot; the dot shows in forced colours.
  - An expanded rail item no longer runs Radix's tooltip "open" path ([[radix-overlays-opened-without-their-own-trigger]]).
  - The docs' server example no longer shows a bracketed `'use client'`; the demo frames are focusable named regions; the page says how to keep focus clear of the phone bar.
- **Choices by the task agents:**
  - T10: the collapse button is 32px, since a 56px rail leaves 35px inside its padding.
  - T8: `NavItem` resets a stale tooltip state while rendering; a reviewer judged it safe, and a test covers the case that needs it.
  - T11: the demo uses placeholder names, and its "Sign out" shows a toast.

Corrections to the plan that the run revealed:

- **The plan's reviews caught three faults that tests could not have:** the skip link's classes ([[focus-not-sr-only-unpositions-a-fixed-element]]), the scroll measured from the page ([[offsetleft-is-measured-from-the-offsetparent]]), and the drawer that would never have closed for a router's link ([[a-router-link-has-already-prevented-the-click]]).
- **A wide frame on a docs page cannot be full width:** the docs column is narrower than `md` ([[a-page-level-component-is-documented-in-a-framed-demo-route]]).
- **A real browser never shows the navigation, the banner and `<main>` together:** the rail's `nav` is hidden below `md` and the bar's `header` above it. The jsdom tests count all three only because CSS is not applied there.

Left open, none blocking:

- A collapsed item's name is heard twice while its tooltip is open (A-5); Radix ties a tooltip to its trigger as a description.
- The phone bar can cover a focused element unless the application sets `scroll-padding-top`; the shell cannot set it, and the docs say how.
- A drawer left open while the window widens covers the rail, and closing it then leaves focus on the page (OQ-6).
- `SectionNav`'s counts are read as bare numbers, while `NavItem` takes `badgeLabel` (OQ-7).
- Most class strings in `tab-styles.tsx` are pinned by no test (8 of 14 changed strings survived); a drift in `Tabs`' base look would go unseen, as before the move.
- Forced colours, all older than this change: menu items show no focus, `NavItem`'s current page and the current `Tabs` or `SectionNav` link are told apart by weight alone, and `NavSection`'s toggle had no outline (the toggle now has one).
- The non-blocking open questions of this plan, OQ-3 to OQ-7.

Approval: 2026-12-14, approved by the maintainer, who was shown the combined plan once and chose: "Approve, build and push (Recommended)" (build on `next-release`, one commit per task, push when the final checks pass, with the two earlier local commits `65fa0cd` and `801dcb3`; no pull request), and capitalised default labels (OQ-1). The maintainer had chosen on 2026-12-13 to fold the shell into this plan (OQ-2). Approval accepts A-6 and A-7 as written.

## Related

- [branded-consumer-support-handoff](../status/branded-consumer-support-handoff.md): the hand-off this plan takes the last part of item 6 from
- [filters-and-record-displays](filters-and-record-displays.md) and [page-states-links-and-page-header](page-states-links-and-page-header.md): the plans before it
- [link-provider-over-aschild](../decisions/link-provider-over-aschild.md): why links go through `Anchor` and navigation items are data
- [layout-that-changes-at-a-breakpoint](../patterns/layout-that-changes-at-a-breakpoint.md) and [jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md): how the column folds without a media query in script
- [a-scroller-clips-what-overhangs-it](../scars/a-scroller-clips-what-overhangs-it.md) and [a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md): focus rings in a scrolling row and in forced colours
- [new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md): the rule behind OQ-1
- [nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md): why a menu opened from a dark region needs `data-theme` on its content
- [hydration-theme-mismatch](../scars/hydration-theme-mismatch.md): why the shell never reads storage while rendering
- [a-clickable-container-marks-itself-interactive](../patterns/a-clickable-container-marks-itself-interactive.md): how a container passes clicks on, which the drawer's close-on-navigation follows in spirit
- [focus-not-sr-only-unpositions-a-fixed-element](../scars/focus-not-sr-only-unpositions-a-fixed-element.md), [offsetleft-is-measured-from-the-offsetparent](../scars/offsetleft-is-measured-from-the-offsetparent.md), [a-router-link-has-already-prevented-the-click](../scars/a-router-link-has-already-prevented-the-click.md), [radix-overlays-opened-without-their-own-trigger](../scars/radix-overlays-opened-without-their-own-trigger.md) and [a-page-level-component-is-documented-in-a-framed-demo-route](../patterns/a-page-level-component-is-documented-in-a-framed-demo-route.md): what the plan's reviews and the build taught
- [git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md) and [docs-page-styles-and-broken-examples-pass-the-build](../scars/docs-page-styles-and-broken-examples-pass-the-build.md): rules for the task agents
