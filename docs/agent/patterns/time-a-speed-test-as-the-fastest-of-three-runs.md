---
type: pattern
status: active
created: 2026-12-15
updated: 2026-12-23
summary: 'Writing a test that fails when code is too slow (a regex that backtracks, a quadratic loop)? Measure processor time with process.cpuUsage(), not the clock, take the fastest of three runs, and never raise the limit. On the CI runner the clock ran 20 to 100 times slow for a whole job.'
paths:
  [
    packages/markdown/src/test/cpu-time.ts,
    packages/markdown/src/mermaid/scan.test.ts,
    packages/markdown/src/mermaid/sanitize-svg.test.ts,
  ]
---

# A test that sets a time limit measures processor time, takes the fastest of three runs, and keeps its limit

## The situation

`packages/markdown/src/mermaid/scan.test.ts` checks that the Mermaid check before drawing answers hostile 400,000-character inputs in under 200 ms; a pattern that backtracks took 8.8 seconds there once. On 2026-12-15 it failed at 261 ms while every package's tests ran at once (`pnpm test:force`), and passed every time alone.

## What was done first, and why it was not enough (`9f39b1c`)

The test timed three runs with `performance.now()` and asserted on the fastest: real slowness shows in every run, a moment of load only in some. That holds on a developer's machine. It does not hold on the CI runner: on the release pull request (2026-12-19 and 2026-12-23) the same tests, and the ones in `sanitize-svg.test.ts`, took 200 ms to 1.2 s as the fastest of three, where they take 10 to 30 ms locally. The runner has 4 processors and turbo runs every package's tests at once, each with several workers, so the load lasts the whole job and every run waits for a processor. The clock counts that wait.

It was reproduced locally by running 300 busy processes beside the tests: the same four tests failed, with a clock time of 474 ms for work that used 23 ms of processor time.

## What is done now

`packages/markdown/src/test/cpu-time.ts`:

```ts
export function fastestCpuMs(run: () => void): number {
  const times = [0, 1, 2].map(() => {
    const start = process.cpuUsage();
    run();
    const used = process.cpuUsage(start);
    return (used.user + used.system) / 1000;
  });
  return Math.min(...times);
}
```

`process.cpuUsage()` counts the time this process spent running, not the time it spent waiting. Vitest's default `forks` pool runs each test file in a process of its own, so the time is that file's work. Under the 300 busy processes every test passed, and with the slow pattern put back in `safe-url.ts` the test still failed (836 ms of processor time against the 200 ms limit).

## Rules

- Measure processor time, not the clock. Put only the work inside `run`, and assert on what it returned afterwards.
- Keep the limit. Raising it to pass under load hides the regression it exists for.
- Show the test failing once with real slowness planted in the code under test.
- Three runs of a cheap input cost little; for an expensive one, fewer and larger inputs.
- A time limit on a test that is not about speed (vitest's `testTimeout`, 5 s by default) is the clock's, and the CI runner needs 20 to 50 times a developer's machine: a test that takes a second locally needs an explicit limit (the third argument of `it`).
