/**
 * The processor time `run` takes, in milliseconds: the fastest of three runs.
 *
 * For a test that fails when code is too slow (a pattern that backtracks, a loop that reads its
 * input again for every character). It measures the time this process spent running, not the time
 * on the clock: on a machine running more work than it has processors, as a CI runner does with
 * every package's tests at once, the clock also counts the time spent waiting for a processor, and
 * that was 20 to 100 times the work itself there, for the whole run. Slow code uses processor time
 * on every run, so it still fails; keep the limit where it is.
 *
 * Each test file runs in a process of its own (vitest's `forks` pool), so the time is this file's.
 */
export function fastestCpuMs(run: () => void): number {
  const times = [0, 1, 2].map(() => {
    const start = process.cpuUsage();
    run();
    const used = process.cpuUsage(start);
    return (used.user + used.system) / 1000;
  });
  return Math.min(...times);
}
