---
'@ship-it-ui/ui': patch
---

A collapsible `NavSection` can carry an `action`, such as a "+" button, that
works on its own: the action is no longer a button inside the section's toggle
button, which is invalid HTML.

Changes in behaviour:

- In a collapsible `NavSection`, `action` is rendered beside the toggle button,
  not inside it. React no longer warns about a `<button>` inside a `<button>`,
  a server-rendered page no longer fails to hydrate because of it, and the
  toggle is named by the section's label alone, without the action's text.
- A click on the action, or Enter on it, no longer opens or closes the section;
  only the action's own handler runs.
- The chevron now comes before the action: the eyebrow reads icon, label,
  chevron, action.
