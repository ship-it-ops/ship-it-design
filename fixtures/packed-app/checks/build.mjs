/** The app builds, and its stylesheet has the classes that the packed components use. */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const name = 'build';

export async function run({ appDir }) {
  execFileSync('pnpm', ['exec', 'vite', 'build'], { cwd: appDir, stdio: 'pipe' });

  const outDir = path.join(appDir, 'dist');
  const css = readdirSync(outDir, { recursive: true })
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(path.join(outDir, file), 'utf8'))
    .join('\n');
  // The app names no class itself, so the rule is there only if Tailwind read the packed files.
  if (!/\.bg-primary\s*[,{]/.test(css)) {
    throw new Error('The CSS that vite wrote has no rule for .bg-primary');
  }
}
