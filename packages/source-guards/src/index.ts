/**
 * The scans behind the guard tests that several packages run over their own
 * source. Each package's test names its source folder, the file kinds it reads
 * and its allow-list; the walker, the patterns and the reports live here, so a
 * rule cannot mean one thing in one package and another in the next.
 *
 * Internal and unbuilt: a package lists this one in `devDependencies` as
 * `workspace:*` and its tests import the TypeScript source.
 */
export {
  readSources,
  sourceFiles,
  type AllowedFiles,
  type SourceKind,
  type Sources,
} from './source-files';
export {
  ACCENT_FOCUS_BORDER_RULE,
  ACCENT_TEXT_RULES,
  accentOffenders,
  accentUses,
  type AccentRule,
  type AccentUse,
} from './accent';
export {
  allowedFontSizeLiterals,
  fontSizeLiterals,
  fontSizeLiteralsByFile,
  type FontSizeAllowList,
  type FontSizeReason,
} from './font-size-literals';
export {
  physicalDirectionUses,
  type PhysicalDirectionAllowance,
  type PhysicalDirectionAllowList,
} from './physical-direction';
export { radixDirectionGaps } from './radix-direction';
export { rawAnchorLines, rawAnchors } from './raw-anchor';
export {
  baseStatusTextUses,
  statusTextMismatches,
  type StatusTextAllowance,
  type StatusTextAllowList,
} from './status-text';
