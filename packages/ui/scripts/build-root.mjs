/**
 * Replaces the built `dist/index.js`, a chain of `export *`, with a client root that names each
 * export and the file, or the package, that defines it:
 *
 *   'use client';
 *   export { Button } from './components/Button/Button.js';
 *
 * Next.js built with webpack refuses `export *` in a file with the directive, and Turbopack then
 * trims nothing. `tsup.config.ts` runs this after every ES build.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import ts from 'typescript';

const isRelative = (specifier) => /^\.\.?\//.test(specifier);

/**
 * What a built file exports: `named`, from each exported name to where the file has it from
 * (`from` is undefined when the file defines it), and `stars`, the files it exports all of.
 */
function readExports(file) {
  if (!existsSync(file)) throw new Error(`${file} does not exist`);
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);

  // esbuild writes `export { a } from './b.js'` as an import and an export.
  const imported = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
    const from = statement.moduleSpecifier.text;
    const { name, namedBindings } = statement.importClause;
    if (name) imported.set(name.text, { from, name: 'default' });
    if (namedBindings && ts.isNamedImports(namedBindings)) {
      for (const element of namedBindings.elements) {
        const { text } = element.propertyName ?? element.name;
        imported.set(element.name.text, { from, name: text });
      }
    }
  }

  const named = new Map();
  const stars = [];
  for (const statement of source.statements) {
    if (ts.isExportDeclaration(statement)) {
      const from = statement.moduleSpecifier?.text;
      if (!statement.exportClause) {
        if (!isRelative(from)) throw new Error(`${file} exports all of ${from}: name the exports`);
        stars.push(path.resolve(path.dirname(file), from));
      } else if (ts.isNamedExports(statement.exportClause)) {
        for (const element of statement.exportClause.elements) {
          const { text } = element.propertyName ?? element.name;
          const origin = from === undefined ? imported.get(text) : { from, name: text };
          named.set(element.name.text, origin ?? { from: undefined, name: element.name.text });
        }
      } else {
        // `export * as name`: this file is what makes the object.
        const { text } = statement.exportClause.name;
        named.set(text, { from: undefined, name: text });
      }
    } else if (
      ts.isExportAssignment(statement) ||
      (ts.canHaveModifiers(statement) &&
        ts.getModifiers(statement)?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword))
    ) {
      throw new Error(`${file} has an export in a form that esbuild does not write`);
    }
  }
  return { named, stars };
}

/** Writes the client root over `<distDir>/index.js` and removes the source map of the old one. */
export function buildRoot(distDir) {
  const read = new Map();
  const exportsOf = (file) => {
    if (!read.has(file)) read.set(file, readExports(file));
    return read.get(file);
  };

  /** The names a file exports, in its order. `export *` leaves out `default`. */
  const namesOf = (file) => {
    const { named, stars } = exportsOf(file);
    const fromStars = stars.flatMap(namesOf).filter((name) => name !== 'default');
    return [...new Set([...named.keys(), ...fromStars])];
  };

  /** The file or package that defines what `file` exports as `name`, and its name there. */
  const definitionOf = (file, name) => {
    const { named, stars } = exportsOf(file);
    const origin = named.get(name);
    if (origin) {
      if (origin.from === undefined) return { from: file, name };
      if (!isRelative(origin.from)) return origin;
      return definitionOf(path.resolve(path.dirname(file), origin.from), origin.name);
    }

    const found = stars
      .filter((star) => name !== 'default' && namesOf(star).includes(name))
      .map((star) => definitionOf(star, name));
    if (found.length === 0) throw new Error(`"${name}" leads to ${file}, which has no such export`);
    const [first, ...others] = found;
    if (others.some((other) => other.from !== first.from || other.name !== first.name)) {
      throw new Error(`${file} exports two different things as "${name}"`);
    }
    return first;
  };

  const root = path.join(distDir, 'index.js');
  const lines = namesOf(root).map((name) => {
    const definition = definitionOf(root, name);
    const from = path.isAbsolute(definition.from)
      ? `./${path.relative(distDir, definition.from).split(path.sep).join('/')}`
      : definition.from;
    const binding = definition.name === name ? name : `${definition.name} as ${name}`;
    return `export { ${binding} } from '${from}';`;
  });

  writeFileSync(root, `${["'use client';", ...lines].join('\n')}\n`);
  rmSync(`${root}.map`, { force: true });
}
