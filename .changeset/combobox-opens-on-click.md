---
'@ship-it-ui/ui': patch
---

Behaviour change: a click on a Combobox's box opens its list when it is closed, for example after a pick or Escape. The click also selects the shown label, so typing replaces it. A click inside a highlighted part of the label selects all of it.

Behaviour change: with a selection shown, a Combobox's list opens on every option, with the selected one highlighted and scrolled into view. The highlighted option stays in view as the arrow keys move it.

Behaviour change: Enter with a Combobox's list open and nothing to choose no longer submits an enclosing form.
