---
type: pattern
status: active
created: 2026-12-15
updated: 2026-12-15
summary: 'Writing a test that fails when code is too slow (a regex that backtracks, a quadratic loop)? Time three runs and assert on the fastest: real slowness shows in every run, a busy machine only in some. Never raise the limi…'
paths: [packages/markdown/src/mermaid/scan.test.ts]
---

# A test that sets a time limit takes the fastest of three runs, and keeps its limit

## The situation

`packages/markdown/src/mermaid/scan.test.ts` checks that the Mermaid check before drawing answers hostile 400,000-character inputs in under 200 ms; a pattern that backtracks took 8.8 seconds there once. On 2026-12-15 it failed at 261 ms while every package's tests ran at once (`pnpm test:force`), and passed every time alone. CI runs packages in parallel too.

## What was done (`9f39b1c`)

```ts
const times = [0, 1, 2].map(() => {
  const start = performance.now();
  asksForImage(text);
  return performance.now() - start;
});
expect(Math.min(...times)).toBeLessThan(200);
```

A pattern that really is slow is slow on every run, so the fastest of three still fails; a moment of load slows only some runs. With the check slowed on every run, all 16 timing cases failed.

## Rules

- Keep the limit. Raising it to pass under load hides the regression it exists for.
- Show the test failing once with real slowness planted in the code under test.
- Three runs of a cheap input cost little; for an expensive one, fewer and larger inputs.
