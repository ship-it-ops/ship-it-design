import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // A CI runner has 4 processors and runs every package's tests at once, so a test takes 20 to
    // 50 times as long on the clock there as on a developer's machine: ordinary tests ran at 3 to
    // 4 seconds against vitest's 5-second default. A hung test still fails, after 30 seconds.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage',
      include: ['scripts/build-css.ts', 'src/emit-css.ts', 'src/contrast.ts', 'src/check.ts'],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
});
