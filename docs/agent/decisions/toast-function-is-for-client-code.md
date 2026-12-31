---
type: decision
status: active
created: 2026-12-11
updated: 2026-12-30
summary: 'toast() and toast.dismiss() raise toasts from client code outside React through a store kept on globalThis; one ToastProvider is still needed. It is not for server code: the package root is a client file, so the call throws there.'
paths: [packages/ui/src/components/Toast/toast-store.ts, packages/ui/src/components/Toast/Toast.tsx]
---

# toast() works outside React, in client code only, through a store on globalThis

## Context

A toast could only be raised through `useToast()`, inside React and inside a
`ToastProvider`. Code outside React, such as an API client, needs to raise one.
Built on 2026-12-11 as part of [[component-behaviour-additions]]; the maintainer
approved the plan, and the points below were settled by its two reviews.

## Decision

`toast(input)` and `toast.dismiss(id)` are exported from `@ship-it-ui/ui` and
talk to a small store (`packages/ui/src/components/Toast/toast-store.ts`, no
React in it) that every mounted `ToastProvider` subscribes to.

- The store's state lives on `globalThis` under
  `Symbol.for('@ship-it-ui/ui/toast-store')`. The package ships as ESM and
  CommonJS; two copies of the module must share one store.
- A call with no provider mounted is queued (newest 20 kept) and shown when one
  mounts. Without a `window` nothing is queued, so nothing leaks between
  requests while client components render on a server.
- The provider subscribes in a layout effect, because a child's effect runs
  before its parent's and a child may raise a toast as it mounts. It subscribes
  once per mount, through a ref, so changing `max` does not move it ahead of a
  provider mounted later.
- With several providers the most recently mounted one shows the toast;
  `dismiss` goes to all of them.
- It is for client code. The package root starts with `'use client'` (since
  2026-12-30 a generated file that names every export, see
  [[ssr-rsc-support-strategy]]), so in a Server Component, a route handler or a server action
  every export is a client reference and calling `toast()` throws.

## Alternatives Considered

- **A container the function mounts itself** (a second React root): no theme
  scope, no context, and a hydration hazard. The provider already renders the
  viewport.
- **A separate entry point without the client directive**, so server code could
  import a no-op: a second public path is permanent, and all it buys is a call
  that does nothing.

## Consequences

Error toasts are announced assertively and all others politely, and a provider
shows at most `max` toasts (default 5), for both `useToast()` and `toast()`,
because both go through the provider's own functions.

## Revisit Triggers

- A real caller needs to import `toast` from code that also runs on the server:
  then weigh the separate entry point.
- A queued toast showing long after it was raised becomes a complaint: then
  expire queued entries by their own duration.
