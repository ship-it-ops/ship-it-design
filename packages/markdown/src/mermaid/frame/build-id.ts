// The id of the frame build the page code is compiled with: tsup sets it from the build.json that
// scripts/build-frame.mjs writes, and the frame announces its own, so the page can tell a copy of
// the frame from another build. Unit tests run with "test-build" (vitest.config.ts).
declare const __SHIP_MERMAID_FRAME_BUILD__: string;

export const FRAME_BUILD: string = __SHIP_MERMAID_FRAME_BUILD__;
