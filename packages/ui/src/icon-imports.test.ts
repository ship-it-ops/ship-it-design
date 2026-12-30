// @vitest-environment node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readSources } from '@ship-it-ui/source-guards';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

/**
 * A component imports the glyphs it draws one by one, from
 * `@ship-it-ui/icons/glyphs`, and draws them with `Glyph`. Only a component that
 * takes an icon's name from the app looks the name up, with `IconGlyph` or
 * `DynamicIconGlyph` from the root of `@ship-it-ui/icons`. A type from the root
 * costs nothing, so it is allowed anywhere.
 */
const srcDir = dirname(fileURLToPath(import.meta.url));

const ICONS_ROOT = '@ship-it-ui/icons';

/** The files that draw an icon the app names, by path from `src/`. */
const LOOKUPS = [
  'components/Accordion/Accordion.tsx',
  'components/SegmentedControl/SegmentedControl.tsx',
  'patterns/ComparisonTable/ComparisonTable.tsx',
  'patterns/ListingCard/ListingCard.tsx',
  'patterns/ListingDetail/ListingDetail.tsx',
];

const MESSAGE =
  `A value import from the root of \`${ICONS_ROOT}\` ships all 635 icons to every app that uses ` +
  `the component. Import \`Glyph\` from \`${ICONS_ROOT}/glyph\` and each icon from ` +
  `\`${ICONS_ROOT}/glyphs\`. Only a component that takes an icon's name from the app may look it up.`;

function isIconsRoot(node: ts.Node | undefined): boolean {
  return node !== undefined && ts.isStringLiteralLike(node) && node.text === ICONS_ROOT;
}

/** Whether every name in the braces is marked `type`. */
function onlyTypes(names: ts.NamedImports | ts.NamedExports): boolean {
  return names.elements.length > 0 && names.elements.every((name) => name.isTypeOnly);
}

/** Whether `node` itself loads a value from the root: an import, a re-export, `import()` or `require()`. */
function loadsIconsRoot(node: ts.Node): boolean {
  if (ts.isImportDeclaration(node) && isIconsRoot(node.moduleSpecifier)) {
    const clause = node.importClause;
    if (!clause) return true;
    if (clause.isTypeOnly) return false;
    const { name, namedBindings } = clause;
    return !(
      !name &&
      namedBindings &&
      ts.isNamedImports(namedBindings) &&
      onlyTypes(namedBindings)
    );
  }
  if (ts.isExportDeclaration(node) && isIconsRoot(node.moduleSpecifier)) {
    if (node.isTypeOnly) return false;
    const { exportClause } = node;
    return !(exportClause && ts.isNamedExports(exportClause) && onlyTypes(exportClause));
  }
  if (ts.isCallExpression(node) && isIconsRoot(node.arguments[0])) {
    const { expression } = node;
    return (
      expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(expression) && expression.text === 'require')
    );
  }
  return false;
}

function importsIconsValue(source: string): boolean {
  const visit = (node: ts.Node): boolean =>
    loadsIconsRoot(node) || (ts.forEachChild(node, visit) ?? false);
  return visit(ts.createSourceFile('source.tsx', source, ts.ScriptTarget.Latest));
}

describe('imports from the root of @ship-it-ui/icons', () => {
  it.each([
    ["import { IconGlyph } from '@ship-it-ui/icons';", true],
    ["import { IconGlyph, type GlyphName } from '@ship-it-ui/icons';", true],
    ["import {\n  type GlyphName,\n  IconGlyph,\n} from '@ship-it-ui/icons';", true],
    ["import * as icons from '@ship-it-ui/icons';", true],
    ["import '@ship-it-ui/icons';", true],
    ["export { IconGlyph } from '@ship-it-ui/icons';", true],
    ["export * from '@ship-it-ui/icons';", true],
    ["const icons = () => import('@ship-it-ui/icons');", true],
    ["const icons = require('@ship-it-ui/icons');", true],
    ["import type { GlyphName } from '@ship-it-ui/icons';", false],
    ["import { type GlyphName } from '@ship-it-ui/icons';", false],
    ["export type { GlyphName } from '@ship-it-ui/icons';", false],
    ["type Name = import('@ship-it-ui/icons').GlyphName;", false],
    ["import { Glyph } from '@ship-it-ui/icons/glyph';", false],
    ["import { close as closeGlyph } from '@ship-it-ui/icons/glyphs';", false],
    ["// import { IconGlyph } from '@ship-it-ui/icons';", false],
  ])('reads %j as a value import: %s', (source, expected) => {
    expect(importsIconsValue(source)).toBe(expected);
  });

  it('are values only in the components that take an icon by its name', () => {
    const files = Object.entries(readSources(srcDir, ['ts', 'tsx']))
      .filter(([, source]) => importsIconsValue(source))
      .map(([file]) => file)
      .sort();
    expect(files, MESSAGE).toEqual(LOOKUPS);
  });
});
