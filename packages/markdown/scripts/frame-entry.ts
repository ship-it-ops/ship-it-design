// The script of the sandboxed frame: Mermaid and the runtime that draws with it, which
// build-frame.mjs bundles into frame.js. The build id is filled in there, once the bundle's hash
// is known, so the page can tell this build from another.
import mermaid from 'mermaid';

import type { MermaidLike } from '../src/mermaid/config';
import { startFrameRuntime } from '../src/mermaid/frame/runtime';

declare const __SHIP_MERMAID_FRAME_BUILD__: string;

startFrameRuntime({
  mermaid: mermaid as unknown as MermaidLike,
  window,
  build: __SHIP_MERMAID_FRAME_BUILD__,
});
