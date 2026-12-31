import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // These tests load and build whole packages, which takes seconds on a busy CI machine.
    testTimeout: 30_000,
  },
});
