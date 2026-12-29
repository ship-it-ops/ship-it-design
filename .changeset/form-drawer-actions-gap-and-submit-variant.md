---
'@ship-it-ui/ui': patch
---

`FormDrawer` takes `actions`, controls in its header between the title and the close button; `bodyClassName`, the classes of the element around its fields; and `submitVariant`, the variant of its submit button, such as `destructive` for a form that deletes.

Behaviour change: the direct children of a `FormDrawer` are now 16px apart, where they used to touch. A form already wrapped in one element is unchanged, and `bodyClassName="space-y-0"` removes the space.
