import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsup sets the frame's build id from the built frame (tsup.config.ts); unit tests run without a
  // build.
  define: { __SHIP_MERMAID_FRAME_BUILD__: '"test-build"' },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    // A CI runner has 4 processors and runs every package's tests at once, so a test takes 20 to
    // 50 times as long on the clock there as on a developer's machine: ordinary tests ran at 3 to
    // 4 seconds against vitest's 5-second default. A hung test still fails, after 30 seconds.
    testTimeout: 30_000,
  },
});
