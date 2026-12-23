---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: 'Checking that a class reached the built docs CSS? Next 16 writes it under apps/docs-site/out/_next/static/chunks/*.css, not _next/static/css/, on one line: grep -c counts lines and always prints 1. Count matches with gr…'
paths: [apps/docs-site/*]
---

# The docs site's built CSS is in \_next/static/chunks, as one minified line

## What happened

The theme controller plan's AC-28 (written 2026-12-15) checked `grep -c "forced-colors" apps/docs-site/out/_next/static/css/*.css` "above the baseline". The T13 builder found the folder does not exist: Next 16 with Turbopack writes the stylesheets to `apps/docs-site/out/_next/static/chunks/*.css`. And the CSS is minified onto one line, so `grep -c` prints 1 before and after any change. The check was corrected in `6a8ddca`.

## What to do

- Look under `apps/docs-site/out/_next/static/chunks/*.css`.
- Count matches, not lines: `cat apps/docs-site/out/_next/static/chunks/*.css | grep -oF 'bg-\[Highlight\]' | wc -l`. Use `-F` with the class as written in the CSS, escapes included (`.forced-colors\:data-\[state\=checked\]\:…`).
- A class that other components already use adds no new rule: check a class only this change introduces.

## Tripwire

A plan or check that names `_next/static/css/`, or uses `grep -c` on minified output.
