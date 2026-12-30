---
'@ship-it-ui/markdown': patch
---

`MermaidSandbox` takes `loadTimeoutMs`: how long, in milliseconds, a new frame may take to say it is ready before the diagrams waiting for it fail with `'load'`. The default is still 60 seconds. Changing it makes a new frame.

The README now says how to serve the frame's folder on a site that forbids framing (`frame-ancestors 'none'` or `X-Frame-Options: DENY`), and on one whose static files need a session.
