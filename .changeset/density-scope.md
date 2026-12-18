---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
---

Density is now a scope. `data-density="touch"` on any element sizes the
controls inside it for touch; `data-density="auto"` follows the main pointer,
giving touch sizes on a device whose main pointer is coarse.

- The `density` prop now sets that scope on the component's element, so it also
  applies to the density-aware controls inside the component.
  `density="comfortable"` opts one component out of a touch scope around it.
- Select triggers, `NumberInput`, `Radio` and `Pagination`'s page buttons now
  follow the scope.
- The exported `buttonStyles`, `iconButtonStyles` and `cardStyles` still accept
  `density`, but no longer change their classes for it. A caller that uses them
  directly sets `data-density` on its element instead.
- The keyboard hints in `SearchInput` and `AskBar` are hidden when the main
  pointer is coarse.
- `PhoneInput` stays at comfortable size inside a touch scope.
- `Topbar` no longer defaults `density` to `'comfortable'`: with no prop it
  follows the scope around it. Its touch layout, the 56px page header, still
  applies only with `density="touch"`.
- A radius or type token overridden in CSS on a region reaches these controls
  only when that region also carries `data-density`.
