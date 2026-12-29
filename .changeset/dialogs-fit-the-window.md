---
'@ship-it-ui/ui': patch
---

Behaviour change: a `Dialog`, `AlertDialog` or `WizardDialog` taller than the window is now capped at the window's height less 40px, and what is between its title and its footer scrolls. In a `WizardDialog` that is the description, the progress list and the step, and each step opens at its top, unless it focuses a field or scrolls as it mounts. The title and footer stay in view.

Behaviour change: in `Dialog`, `AlertDialog` and `WizardDialog`, something in the content that is positioned to overhang it, such as a badge on a corner, is now cut off at the edge of the scrolling element.

Behaviour change: in `Dialog`, `AlertDialog`, `WizardDialog`, `Drawer` and `FormDrawer`, an absolutely positioned element in the content that has no positioned parent of its own is now placed from the scrolling element, where it used to be placed from the panel. It scrolls with the content, so focus on a visually hidden control brings it into view.

Behaviour change: in `Dialog`, `AlertDialog` and `WizardDialog`, the outer margins of the first and last element of the content no longer collapse with the space around them, so content with such margins takes more height.

Behaviour change: in `Dialog` and `AlertDialog`, a child that renders nothing (a component that returns `null`) counts as content, and now adds the space a body would have.

The hidden native input that a `SegmentedControl`, `Switch`, `Checkbox` or `Radio` has in a form now stays within the control. It used to stick out to its left, which in a right-to-left page could make the element around it scroll sideways into empty space.

Otherwise a dialog that fits the window looks as before.
