---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-19
summary: Changing packages/markdown/src/mermaid/scan.ts? Three reviews each found a route the check before them missed. Do not loosen a rule without a security review of that change, keep the docs' limit and the Content-Security-P…
paths: [packages/markdown/src/mermaid/*]
---

# A check that reads diagram text before Mermaid draws cannot be proven complete

## What happened

`MermaidDiagram` draws text written by other people. Mermaid 12.4.1 puts some style statements from that text into the live page while it draws, before the drawn SVG can be cleaned, so a statement that names an address makes the browser load it. `scan.ts` therefore refuses suspicious text before Mermaid is loaded.

- The first security review found a state or block diagram's `classDef` loading CSS from another host. The check was added (`f60fe18`).
- The second found a C4 style statement with a CSS escape (`\75rl(`) passing it, because the check looked for escapes only on lines holding certain keywords, and found the keyword pattern took 8.8 seconds on 400 KB of text. Fixed in `5151b07`: escapes are decoded across the whole text and the rules read both the raw and the decoded text.
- A third review found no route, and found the docs promising more than the code does (fixed in `2819509`).
- A fourth, of the whole branch on 2026-12-17, found two more. A sequence diagram's `properties` statement gives an actor an icon, which Mermaid attaches as an `<image>` while it draws; the check did not know the statement. And Mermaid deletes every directive before it reads the text, so a directive written inside a word (`u%%{init: {}}%%rl(`, `i%%{init: {}}%%mg:`) hid that word from every rule, while Mermaid drew the word whole. Fixed the same day (not committed when this was written): `asksForImage` reads the text a second time as Mermaid reads it (`asMermaidReads`), and refuses `properties` and `details` statements wherever Mermaid's lexer would take one.

## What follows from it

- A list of known routes says nothing about unknown ones. The docs page and README say so, require a Content-Security-Policy for text written by others, and must keep saying so.
- The check errs on the side of refusing: a line holding `image(`, `url(` or `src(` with a colon, `//` or a backslash later on the line is refused, which catches ordinary text (a gantt task "Optimise image(s)"). Narrowing that is a change to a security check. It was deliberately not made after the last review; make it only together with a review of that change.
- Mermaid rewrites the text before it reads a statement: line endings, front matter, directives, comment lines. Only the directive removal joins text on either side. `asMermaidReads` mirrors it with Mermaid's own pattern, and `secure-config.test.ts` compares its result with `diagram.text` from the installed Mermaid and checks each place the parser takes a `properties` statement, so a release that rewrites the text differently fails there. A new rule must be applied to both readings.
- Text Mermaid itself decodes after the check (entity codes, escapes its parser collapses) is read by neither pass. No route is known in 12.4.1; a Mermaid upgrade can change that, so re-run the reviewers' inputs when the peer range moves.
- The real fix for the class is to draw inside a sandboxed frame (a follow-up when this was written).
- 2026-12-19: the sandbox is now the default ([[mermaid-draws-in-a-sandboxed-frame-by-default]]); a diagram is drawn in the page only when `loadMermaid` is given, so this check now guards only `loadMermaid`. The rules above still hold for that path.

## Tripwire

Every regular expression in `scan.ts` is timed in `scan.test.ts` on 400,000 characters. A new pattern that backtracks will fail there; do not raise the limit to make it pass.
