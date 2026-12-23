---
type: scar
status: active
created: 2026-12-12
updated: 2026-12-12
summary: A Select or menu inside an open Dialog or Drawer that hangs or overflows the stack means two copies of @radix-ui/react-focus-scope or react-dismissable-layer are installed; keep every Radix package on releases that shar…
paths: [packages/ui/package.json]
---

# Two installed copies of Radix focus internals make an overlay inside an overlay loop forever

## What Happened

On 2026-12-12 a review of the plan [[field-binding-and-form-drawer]] found that a
`Select` inside an open `Drawer` or `Dialog` could not be opened: clicking its
trigger started an endless loop of focus moves (`RangeError: Maximum call stack
size exceeded`, then the test process ran out of memory). It had been broken
for as long as the two packages were out of step; no test put a `Select` in an
overlay.

The cause was in `node_modules`, not in this repository's code. Radix keeps one
stack of focus scopes and one stack of dismissable layers per installed copy of
`@radix-ui/react-focus-scope` and `@radix-ui/react-dismissable-layer`, and its
packages pin those internals to exact versions. `@radix-ui/react-select` 2.2.6
and `@radix-ui/react-context-menu` 2.2.16 pinned older versions than
`react-dialog` and `react-popover` did, so pnpm installed a private copy under
each. The dialog's focus trap and the select's never learned of each other, and
each kept pulling focus back.

Fixed in `0145bef` by moving both packages to 2.4.4, which use the shared
versions. Confirmed in a browser on the built docs site the same day: a
`Select` inside the open `FormDrawer` example opens, and Escape closes only its
list.

## Tripwire

Raising, adding or pinning one `@radix-ui/*` package on its own; a test with one
Radix overlay inside another that hangs instead of failing.

## Why It Hurt

A hang, not a red test: on the old install the tests that cover this do not
finish even with a test timeout, so in CI a regression shows as a stuck job.

## What To Do Instead

After any change to a Radix dependency, reinstall from an empty `node_modules`
(the hoisted linker keeps stale nested copies otherwise) and count the copies
from the repository root:

```bash
find node_modules packages apps -path '*node_modules/@radix-ui/react-focus-scope/package.json' | wc -l
find node_modules packages apps -path '*node_modules/@radix-ui/react-dismissable-layer/package.json' | wc -l
```

Each must print 1. `packages/ui/src/components/Dialog/Drawer.test.tsx` has the
tests ("with a Select inside", "with a context menu inside").

An application that installs `@ship-it-ui/ui` beside Radix packages of its own
can still end up with several copies under npm (a reviewer reproduced it with a
stand-in package: 7 copies of focus-scope). `npm ls @radix-ui/react-focus-scope
@radix-ui/react-dismissable-layer` shows it, and the package manager's
`overrides` for those two packages fixes it. The changeset
`radix-shared-focus-internals` says so.

## Related

- [[field-binding-and-form-drawer]]: the plan whose T9 fixed it
- [[radix-select-needs-an-undefined-value-to-submit-blank]]: what else changed in `Select` with that release
