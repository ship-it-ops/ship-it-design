---
type: decision
status: active
created: 2026-12-17
updated: 2026-12-17
summary: Seven changes to existing components were added during builds without being shown to the maintainer. On 2026-12-17 the maintainer kept them for the release ("Okay for now"). Do not revert one without asking; two change…
paths:
  [
    packages/ui/src/patterns/Sidebar/Sidebar.tsx,
    packages/ui/src/components/Select/Select.tsx,
    packages/ui/src/patterns/Combobox/Combobox.tsx,
    packages/ui/src/components/VisuallyHidden/*,
    packages/shipit/src/entity/types.ts,
    packages/tokens/src/color.ts,
  ]
---

# Seven behaviour changes made outside the approved lists stay in the release for now

## Context

The ten plans built on `next-release` each listed the changes an existing app
would see, and the maintainer approved those lists. An audit of the whole
branch on 2026-12-17 found seven changes to components that already existed
which were added while building, outside those lists. Each has a changeset;
none was recorded as shown to the maintainer.

## Decision

The maintainer, asked on 2026-12-17 whether to keep all seven: "Okay for now -
just make note of them". They stay in the release. This note is that record.

1. `NavSection`: a collapsible section's `action` sits outside the toggle
   button (`.changeset/nav-section-action.md`; the app-shell plan calls it
   "outside the plan's original scope").
2. `Select`: a form reset restores the value the control mounted with and calls
   `onValueChange`, and the hidden select no longer fires `change` when the
   value is set from code (`.changeset/radix-shared-focus-internals.md`).
3. `Combobox`: Escape closes only the list and is default-prevented everywhere,
   not only inside an overlay; ArrowUp on a closed list opens it on the last
   option (`.changeset/combobox-escape-in-overlay.md`,
   `.changeset/combobox-field-loading.md`).
4. `DatePicker` and `DateRangePicker`: the calendar popover has an accessible
   name (`.changeset/pickers-bind-to-field.md`).
5. `VisuallyHidden` is pinned to the corner of its containing block
   (`.changeset/visually-hidden-pinned.md`).
6. Entity-type glyph colours and `toneClass` values in `@ship-it-ui/shipit`
   changed when status-coloured text moved to the status text roles
   (`.changeset/status-text-roles.md`).
7. Light-theme `warnFg` went from near-black to white
   (`.changeset/role-tokens.md`). No component in the library uses it.

## Consequences

Six and seven change how something looks; the audit asked the maintainer to
look at those two in particular, and that look has not happened yet. After the
release each of the seven is behaviour consumers rely on, so changing one back
is a behaviour change again and needs its own changeset.

## Revisit Triggers

- The maintainer looks at the entity glyph colours or the light warning fill
  and wants either changed.
- A consumer reports one of the seven as a regression.
