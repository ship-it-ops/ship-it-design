---
type: scar
status: active
created: 2026-12-14
updated: 2026-12-14
summary: Reacting to "a link was followed" in a parent click handler (close a drawer or menu)? Router links call preventDefault, so never skip on defaultPrevented. Tell a disabled link by aria-disabled; React bubbles through por…
paths: [packages/ui/src/patterns/AppShell/*, packages/ui/src/components/LinkProvider/*]
---

# A router link has already prevented the click by the time a parent sees it

## What happened

`AppShell` closes its phone drawer when a link inside it is followed, with one click handler on the drawer's content. The plan (2026-12-13) first told that handler to return early "when the event's default was prevented", meaning to skip a disabled link, whose click the components cancel.

Every reviewer of the plan caught the fault. A router's link (Next.js, React Router, and this repository's own docs adapters) calls `preventDefault()` on a plain click so it can navigate on the client. React runs the link's handler before the parent's and passes the same event up. So the parent always sees a prevented click, and the drawer would never have closed in a real application.

The planned test's link stub recorded the address without preventing the default, so the test would have passed against the bug.

## What to do

- In a parent handler that reacts to a followed link, do not use `defaultPrevented` to mean "not followed".
- Tell a link that cannot act by `aria-disabled="true"`. `NavItem`, `SectionNav` and `MenuLinkItem` all set it on a disabled link.
- Skip a non-primary click, a click with a modifier key, and a link with a `target` other than `_self` or with `download`: the page stays where it is.
- Do not check that the link is inside the handler's element in the DOM. React passes clicks up through portals, so a link in a menu opened from the drawer reaches the handler, which is wanted.
- In tests, the stand-in for a router's link must behave like one: call the `onClick` it is given, return if the default is already prevented, otherwise call `preventDefault()` and record the address. `PreviewLink` in `apps/docs-site/examples/record-row/list.tsx` is the model.

The reverse case, a component that passes a click on to a control inside it, is [[a-clickable-container-marks-itself-interactive]].
