/** Every package that a published file imports is one its own package declares. */
import { readdirSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import path from 'node:path';

import ts from 'typescript';

export const name = 'declared';

/** Finished bundles, by package: what they contain is already inside them. */
const BUNDLES = { '@ship-it-ui/markdown': [path.join('mermaid-frame', 'frame.js')] };

const CSS_COMMENT = /\/\*[\s\S]*?\*\//g;
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']?([^"'\s);]+)/g;

function importsOf(file) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.css')) {
    return [...text.replace(CSS_COMMENT, '').matchAll(CSS_IMPORT)].map((match) => match[1]);
  }
  return ts.preProcessFile(text, true, true).importedFiles.map((imported) => imported.fileName);
}

/** The package an import names, or null for a relative path or a URL. */
function packageOf(specifier) {
  if (/^(\.|\/|[a-z]+:\/\/|data:)/i.test(specifier)) return null;
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

export async function run({ packages }) {
  const problems = [];
  for (const { name: packageName, manifest, dir } of packages) {
    const declared = new Set([
      packageName,
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.peerDependencies ?? {}),
    ]);
    const undeclared = new Map();
    for (const file of readdirSync(dir, { recursive: true })) {
      if (!/\.(js|d\.ts|css)$/.test(file) || BUNDLES[packageName]?.includes(file)) continue;
      for (const specifier of importsOf(path.join(dir, file))) {
        const imported = packageOf(specifier);
        if (imported === null || isBuiltin(specifier) || declared.has(imported)) continue;
        if (!undeclared.has(imported)) undeclared.set(imported, file);
      }
    }
    for (const [imported, file] of undeclared) {
      problems.push(`${packageName} imports ${imported} (${file}) but does not declare it`);
    }
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));
}
