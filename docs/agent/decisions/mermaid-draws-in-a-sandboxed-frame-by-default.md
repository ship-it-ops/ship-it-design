---
type: decision
status: active
created: 2026-12-18
updated: 2026-12-19
summary: MermaidDiagram draws in a hidden sandboxed frame by default and fails closed without one; the frame bundles Mermaid without ELK. Drawing in the page, with the text check, only through loadMermaid. Do not make the page p…
paths: [packages/markdown/src/mermaid/*, packages/markdown/scripts/*, packages/markdown/bin/*]
---

# Mermaid diagrams draw in a sandboxed frame by default; drawing in the page needs loadMermaid

## Context

`@ship-it-ui/markdown/mermaid` draws diagram text other people write. Mermaid
makes requests while it draws, before the drawing can be cleaned, and the only
defence was a check that reads the text first; four reviews found three ways
past it ([[a-text-check-before-mermaid-cannot-be-proven-complete]]). The
package had not been released yet.

## Decision

The maintainer, 2026-12-17: "Can we get this working for this branch on before
the PR to incliude it in the release?" and, on 2026-12-18, at the checkpoint and
the approval of [[sandboxed-mermaid-renderer]]:

- The guarantee: while a diagram is drawn in the sandbox, the browser blocks
  every request for an image, a style, a font, media or a script made from its
  text. The frame navigating itself, possible only if Mermaid's own label
  cleaning failed, is outside it. Clarified 2026-12-19, at execution: for
  scripts it is not the frame's policy that holds it (the policy allows
  `script-src 'self'`, which is how the frame loads its own script); no script
  is made from the text, because Mermaid's label cleaning removes scripts and a
  `script` element written with `innerHTML` never loads or runs.
- The sandbox is the default and fails closed. Drawing in the page is an
  explicit opt-in for text the app trusts, through `loadMermaid`.
- The package bundles the Mermaid version it was tested with, and leaves ELK
  out of the frame ("Drop ELK from the frame"): `layout="elk"` works only with
  `loadMermaid`.
- The host page must allow inline styles, as drawing in the page already needs.
- Chrome only in CI.

## Alternatives Considered

- One visible frame per diagram: the strongest isolation, about twice the work.
- Keep extending the text check: it cannot give the guarantee.
- One self-contained frame file allowed by a hash: a host's own policy for
  static files would block it; two files allowed by `'self'` work there.
- Ship Mermaid's published single file, ELK included, with a notices file: the
  maintainer chose to leave ELK's EPL-2.0 or GPL-3.0 code out instead.

## Consequences

- An app hosts two static files, copied by `ship-it-mermaid-frame`, and wraps
  itself in `MermaidSandbox`; a stale copy is refused by a build id.
- About 1.1 MB (gzipped) loads with the first diagram of a page.
- Diagrams drawn in the frame use the system font.

## Revisit Triggers

- A consumer needs the ELK layout for text it does not trust.
- A consumer's page forbids inline styles.
- A Mermaid upgrade changes how its module build reaches ELK.
