---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: Changing packages/markdown/src/mermaid/scan.ts? Two reviews each found a route the check before them missed. Do not loosen a rule without a security review of that change, keep the docs' limit and the Content-Security-P…
paths: [packages/markdown/src/mermaid/*]
---

# A check that reads diagram text before Mermaid draws cannot be proven complete

## What happened

`MermaidDiagram` draws text written by other people. Mermaid 12.4.1 puts some style statements from that text into the live page while it draws, before the drawn SVG can be cleaned, so a statement that names an address makes the browser load it. `scan.ts` therefore refuses suspicious text before Mermaid is loaded.

- The first security review found a state or block diagram's `classDef` loading CSS from another host. The check was added (`f60fe18`).
- The second found a C4 style statement with a CSS escape (`\75rl(`) passing it, because the check looked for escapes only on lines holding certain keywords, and found the keyword pattern took 8.8 seconds on 400 KB of text. Fixed in `5151b07`: escapes are decoded across the whole text and the rules read both the raw and the decoded text.
- A third review found no route, and found the docs promising more than the code does (fixed in `2819509`).

## What follows from it

- A list of known routes says nothing about unknown ones. The docs page and README say so, require a Content-Security-Policy for text written by others, and must keep saying so.
- The check errs on the side of refusing: a line holding `image(`, `url(` or `src(` with a colon, `//` or a backslash later on the line is refused, which catches ordinary text (a gantt task "Optimise image(s)"). Narrowing that is a change to a security check. It was deliberately not made after the last review; make it only together with a review of that change.
- Text Mermaid itself decodes after the check (entity codes, escapes its parser collapses) is read by neither pass. No route is known in 12.4.1; a Mermaid upgrade can change that, so re-run the reviewers' inputs when the peer range moves.
- The real fix for the class is to draw inside a sandboxed frame. It is a follow-up, not built.

## Tripwire

Every regular expression in `scan.ts` is timed in `scan.test.ts` on 400,000 characters. A new pattern that backtracks will fail there; do not raise the limit to make it pass.
