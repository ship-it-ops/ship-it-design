/** The app type-checks against the packed declarations, which `skipLibCheck: false` checks too. */
import { execFileSync } from 'node:child_process';

export const name = 'types';

export async function run({ appDir }) {
  execFileSync('pnpm', ['exec', 'tsc', '--noEmit'], { cwd: appDir, stdio: 'pipe' });
}
