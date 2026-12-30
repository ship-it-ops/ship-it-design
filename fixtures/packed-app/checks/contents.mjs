/** Every tarball holds the files it should, and a manifest that installs outside the workspace. */
import { existsSync } from 'node:fs';
import path from 'node:path';

export const name = 'contents';

/** Packages that have no README yet. Take a package off the list when it gains one. */
const WITHOUT_README = [
  '@ship-it-ui/cytoscape',
  '@ship-it-ui/graph-tokens',
  '@ship-it-ui/map',
  '@ship-it-ui/next',
];

/** Files that one package has to hold besides the ones that all of them do. */
const ALSO_REQUIRED = {
  '@ship-it-ui/icons': ['THIRD-PARTY-NOTICES.md'],
};

export async function run({ packages }) {
  const problems = [];
  for (const { name: packageName, manifest, dir } of packages) {
    const has = (file) => existsSync(path.join(dir, file));

    for (const file of ['LICENSE', 'CHANGELOG.md', ...(ALSO_REQUIRED[packageName] ?? [])]) {
      if (!has(file)) problems.push(`${packageName} has no ${file}`);
    }
    if (WITHOUT_README.includes(packageName)) {
      if (has('README.md')) {
        problems.push(`${packageName} has a README.md now: take it off WITHOUT_README`);
      }
    } else if (!has('README.md')) {
      problems.push(`${packageName} has no README.md`);
    }
    if (JSON.stringify(manifest).includes('"workspace:')) {
      problems.push(`${packageName} has a workspace: range in its manifest`);
    }
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));
}
