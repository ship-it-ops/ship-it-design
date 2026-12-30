---
'@ship-it-ui/ui': patch
---

Behaviour change: Tailwind CSS 4.1 or later is now a declared peer dependency. The package's stylesheet has always imported it; a package manager now reports it when it is missing or too old.
