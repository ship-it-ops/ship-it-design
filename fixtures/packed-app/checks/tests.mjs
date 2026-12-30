/** The app's own tests pass, with the stubs that the package has for jsdom. */
import { execFileSync } from 'node:child_process';

export const name = 'tests';

export async function run({ appDir }) {
  execFileSync('pnpm', ['exec', 'vitest', 'run'], {
    cwd: appDir,
    stdio: 'pipe',
    // The checks that call vite here set this to "production", and React's production build has no
    // `act`, which Testing Library needs.
    env: { ...process.env, NODE_ENV: 'test' },
  });
}
