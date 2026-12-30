---
'@ship-it-ui/markdown': patch
---

The shipped `mermaid-frame/build.json` lists every package bundled into the Mermaid frame, with its versions, under `packages`, including those that Mermaid and its dependencies were published with already merged into their own files, such as `js-yaml` and `lodash`. `THIRD-PARTY-NOTICES.txt` now holds the licences of those too, and Mermaid's own notices. Read it to check the frame against security advisories: your own lockfile does not show which versions the frame carries.
