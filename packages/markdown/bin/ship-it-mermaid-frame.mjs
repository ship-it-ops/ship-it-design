#!/usr/bin/env node
/**
 * Copies the Mermaid frame's files into a folder an app serves:
 *
 *   ship-it-mermaid-frame <folder>
 *
 * It copies `frame.html`, `frame.js` and `THIRD-PARTY-NOTICES.txt` from the package's
 * `mermaid-frame` folder, creating `<folder>` if it does not exist, and prints each path it wrote.
 * Exit status: 0 when the files are copied, 1 with no folder or when the package was not built.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FRAME_DIR = fileURLToPath(new URL('../mermaid-frame', import.meta.url));
const FILES = ['frame.html', 'frame.js', 'THIRD-PARTY-NOTICES.txt'];

const target = process.argv[2];
if (!target) {
  console.error('usage: ship-it-mermaid-frame <folder>');
  process.exit(1);
}

if (!existsSync(FRAME_DIR)) {
  console.error(
    `ship-it-mermaid-frame: ${FRAME_DIR} does not exist; the package was not built (run its build first).`,
  );
  process.exit(1);
}

const missing = FILES.filter((file) => !existsSync(path.join(FRAME_DIR, file)));
if (missing.length > 0) {
  console.error(
    `ship-it-mermaid-frame: ${missing.join(', ')} missing from ${FRAME_DIR}; the package was not built.`,
  );
  process.exit(1);
}

const folder = path.resolve(target);
mkdirSync(folder, { recursive: true });
for (const file of FILES) {
  const written = path.join(folder, file);
  copyFileSync(path.join(FRAME_DIR, file), written);
  console.log(written);
}
