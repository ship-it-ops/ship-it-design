import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsup sets the frame's build id from the built frame (tsup.config.ts); unit tests run without a
  // build.
  define: { __SHIP_MERMAID_FRAME_BUILD__: '"test-build"' },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
  },
});
