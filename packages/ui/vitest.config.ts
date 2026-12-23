import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    // A CI runner has 4 processors and runs every package's tests at once, so a test takes 20 to
    // 50 times as long on the clock there as on a developer's machine: ordinary tests ran at 3 to
    // 4 seconds against vitest's 5-second default. A hung test still fails, after 30 seconds.
    testTimeout: 30_000,
    typecheck: {
      tsconfig: './tsconfig.test.json',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/index.ts', 'src/**/*.stories.tsx', 'src/**/*.test.tsx', 'src/test/**'],
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
});
