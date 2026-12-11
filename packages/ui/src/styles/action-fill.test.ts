// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { compile } from '@tailwindcss/node';
import { beforeAll, describe, expect, it } from 'vitest';

/**
 * Filled actions and a control's "on" state read the `primary` role, so a
 * brand can set its action colour apart from its accent. A fill with text or a
 * glyph on top that the user presses, and the state indicator of a form
 * control, read `primary`; a mark with nothing on top (dot, underline,
 * progress bar, caret) stays `accent`.
 *
 * `globals.base.css` imports the generated `@ship-it-ui/tokens/styles/tokens.css`,
 * so the tokens package must be built first (turbo's `test` task does that).
 */
const stylesDir = dirname(fileURLToPath(import.meta.url));
const srcDir = join(stylesDir, '..');

async function compileClasses(classes: readonly string[]): Promise<string> {
  const entry = readFileSync(join(stylesDir, 'globals.base.css'), 'utf8');
  const compiler = await compile(entry, { base: stylesDir, onDependency: () => {} });
  return compiler.build([...classes]);
}

/** Every non-test component source file under `src/`. */
function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) sourceFiles(path, found);
    else if (name.endsWith('.tsx') && !name.endsWith('.test.tsx')) found.push(path);
  }
  return found;
}

/** A class name as it appears in a CSS selector. */
const selector = (className: string) => `.${className.replace(/[^a-zA-Z0-9_-]/g, '\\$&')}`;

interface Finding {
  line: number;
  text: string;
}

/** Lines that use `on-accent`, and whether each sits beside a status fill. */
function onAccentUses(source: string): (Finding & { besideStatusFill: boolean })[] {
  const found: (Finding & { besideStatusFill: boolean })[] = [];
  source.split('\n').forEach((text, index) => {
    if (!text.includes('on-accent')) return;
    found.push({
      line: index + 1,
      text: text.trim(),
      besideStatusFill: /(?<![\w-])bg-(?:err|ok)(?![\w-])/.test(text),
    });
  });
  return found;
}

/**
 * An accent fill, border (all sides or one), ring, outline, SVG fill or stroke,
 * or variable reference left on a filled action or "on" state. `bg-accent-dim`
 * and the like are different tokens, so a hyphen or word character after the
 * name does not count.
 */
function leftoverAccent(source: string): Finding[] {
  const found: Finding[] = [];
  source.split('\n').forEach((text, index) => {
    if (
      /(?:bg|border(?:-[trblxy])?|ring|outline|fill|stroke)-accent(?![-\w])|--color-accent\)/.test(
        text,
      )
    ) {
      found.push({ line: index + 1, text: text.trim() });
    }
  });
  return found;
}

/**
 * The class group holding the class at `index`: the enclosing `cn(` ... `)`
 * call when there is one, since its strings all land on one element even when
 * they sit on separate lines; otherwise the enclosing string literal (a `cva`
 * variant or a `className="..."`), since the variants of one `cva` call do not
 * apply together. Returns the group's start and end offsets.
 */
function classGroup(source: string, index: number): [number, number] {
  let depth = 0;
  for (let at = index - 1; at >= 0; at--) {
    const char = source[at];
    if (char === ')') depth++;
    else if (char === '(') {
      if (depth > 0) {
        depth--;
        continue;
      }
      const callee = /\b(cn|cva)\s*$/.exec(source.slice(0, at))?.[1];
      if (callee === 'cva') break;
      if (callee !== 'cn') continue;
      let close = at + 1;
      for (let open = 1; close < source.length && open > 0; close++) {
        if (source[close] === '(') open++;
        else if (source[close] === ')') open--;
      }
      return [source.lastIndexOf('cn', at), close];
    }
  }
  const before = source.slice(0, index);
  const start = Math.max(...['"', "'", '`'].map((quote) => before.lastIndexOf(quote)));
  const end = start < 0 ? -1 : source.indexOf(source[start]!, index);
  return [Math.max(start, 0), end < 0 ? source.length : end + 1];
}

/**
 * A class group that sets a primary fill and a brightening hover. Brightening
 * is invisible on a near-black primary fill, so a primary action's hover mixes
 * toward its text colour instead. Reports each group once, at the line of its
 * first primary fill.
 */
function primaryBrightnessHover(source: string): Finding[] {
  const found: Finding[] = [];
  const seen = new Set<number>();
  for (const match of source.matchAll(/bg-primary(?![-\w])/g)) {
    const [start, end] = classGroup(source, match.index);
    if (seen.has(start)) continue;
    seen.add(start);
    const group = source.slice(start, end);
    if (!group.includes('hover:brightness-')) continue;
    found.push({
      line: source.slice(0, match.index).split('\n').length,
      text: group.replace(/\s+/g, ' ').trim(),
    });
  }
  return found;
}

describe('on-accent', () => {
  /** The count badges on an active row and the done step stay on the accent. */
  const allowed = [
    'patterns/Sidebar/Sidebar.tsx',
    'patterns/NavBar/NavBar.tsx',
    'patterns/Stepper/Stepper.tsx',
  ];

  it('appears only in the allow-listed files', () => {
    const files = sourceFiles(srcDir)
      .filter((file) => onAccentUses(readFileSync(file, 'utf8')).length > 0)
      .map((file) => relative(srcDir, file));
    expect(files.filter((file) => !allowed.includes(file))).toEqual([]);
  });

  it('never sits beside an error or success fill', () => {
    const offenders: string[] = [];
    for (const file of sourceFiles(srcDir)) {
      for (const use of onAccentUses(readFileSync(file, 'utf8'))) {
        if (use.besideStatusFill) offenders.push(`${relative(srcDir, file)}:${use.line}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('the scanner reports `on-accent` on an error fill', () => {
    expect(onAccentUses("'bg-err text-on-accent min-w-[16px]'")).toEqual([
      { line: 1, text: "'bg-err text-on-accent min-w-[16px]'", besideStatusFill: true },
    ]);
  });
});

describe('filled actions and "on" states', () => {
  const files = [
    'components/Button/Button.tsx',
    'components/Button/IconButton.tsx',
    'components/Button/SplitButton.tsx',
    'components/Button/FAB.tsx',
    'components/Checkbox/Checkbox.tsx',
    'components/Switch/Switch.tsx',
    'components/Radio/Radio.tsx',
    'components/Slider/Slider.tsx',
    'components/SwatchGroup/SwatchGroup.tsx',
    'patterns/TabBar/TabBar.tsx',
    'patterns/DatePicker/Calendar.tsx',
    'patterns/DataTable/DataTable.tsx',
    'patterns/Carousel/Carousel.tsx',
  ];

  /** Intended remaining accent uses in the files above, each with its reason. */
  const allowList: { file: string; reason: string }[] = [];

  it('no longer read an accent fill, border, ring or variable', () => {
    const allowedFiles = new Set(allowList.map((entry) => entry.file));
    const offenders = files
      .filter((file) => !allowedFiles.has(file))
      .flatMap((file) =>
        leftoverAccent(readFileSync(join(srcDir, file), 'utf8')).map(
          (finding) => `${file}:${finding.line} ${finding.text}`,
        ),
      );
    expect(offenders).toEqual([]);
  });

  it('the scanner reports an accent state fill', () => {
    expect(leftoverAccent("'data-[state=indeterminate]:bg-accent border'")).toHaveLength(1);
  });

  it('the scanner ignores the dim accent tint', () => {
    expect(leftoverAccent("isInRange && 'bg-accent-dim text-text'")).toEqual([]);
  });

  it('the scanner reports an accent border on one side, an outline, a fill and a stroke', () => {
    const forms = [
      'border-t-accent',
      'border-r-accent',
      'border-b-accent',
      'border-l-accent',
      'border-x-accent',
      'border-y-accent',
      'outline-accent',
      'fill-accent',
      'stroke-accent',
    ];
    const sample = forms.map((form) => `'data-[state=checked]:${form} border'`).join('\n');
    expect(leftoverAccent(sample).map((finding) => finding.line)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
    ]);
  });

  it('the scanner ignores the dim accent tint on a side border, an outline, a fill and a stroke', () => {
    expect(
      leftoverAccent("'border-t-accent-dim outline-accent-dim fill-accent-dim stroke-accent-dim'"),
    ).toEqual([]);
  });
});

describe('primary role utilities', () => {
  const classes = [
    'bg-primary',
    'text-on-primary',
    'border-primary',
    'ring-primary',
    'bg-on-primary',
    'text-err-fg',
    'text-ok-fg',
    'border-r-on-primary/20',
    'hover:bg-[color-mix(in_oklab,var(--color-primary),var(--color-on-primary)_10%)]',
  ];
  let css = '';

  beforeAll(async () => {
    css = await compileClasses(classes);
  });

  /** A rule for the class itself, or for it under its variant (`:hover`). */
  it.each(classes)('`%s` generates a rule', (className) => {
    const escaped = selector(className).replace(/[.*+?^$|()[\]{}\\]/g, '\\$&');
    expect(css).toMatch(new RegExp(`${escaped}(?::hover)? \\{`));
  });

  it('the primary hover mixes the fill toward its text colour', () => {
    expect(css).toContain(
      'background-color: color-mix(in oklab,var(--color-primary),var(--color-on-primary) 10%)',
    );
  });
});

describe('primary hover', () => {
  it('no primary fill brightens on hover', () => {
    const offenders = sourceFiles(srcDir).flatMap((file) =>
      primaryBrightnessHover(readFileSync(file, 'utf8')).map(
        (finding) => `${relative(srcDir, file)}:${finding.line} ${finding.text}`,
      ),
    );
    expect(offenders).toEqual([]);
  });

  it('the scanner reports a primary fill that brightens on hover', () => {
    expect(primaryBrightnessHover("'bg-primary text-on-primary hover:brightness-110'")).toEqual([
      { line: 1, text: "'bg-primary text-on-primary hover:brightness-110'" },
    ]);
  });

  it('the scanner ignores a brightening hover on another fill', () => {
    expect(primaryBrightnessHover("'bg-err text-err-fg hover:brightness-110'")).toEqual([]);
  });

  it('the scanner reports the two classes on separate lines of one `cn()` call', () => {
    const sample = [
      'className={cn(',
      "  'bg-primary text-on-primary grid place-items-center',",
      "  'transition-[filter,transform] duration-(--duration-micro)',",
      "  'hover:brightness-110 active:scale-95',",
      ')}',
    ].join('\n');
    expect(primaryBrightnessHover(sample)).toEqual([
      {
        line: 2,
        text: "cn( 'bg-primary text-on-primary grid place-items-center', 'transition-[filter,transform] duration-(--duration-micro)', 'hover:brightness-110 active:scale-95', )",
      },
    ]);
  });

  it('the scanner ignores a brightening hover in an unrelated class group', () => {
    const sample = [
      '<button className="bg-primary text-on-primary rounded-md">Save</button>',
      'const fill = cn(',
      "  'bg-primary text-on-primary',",
      "  'hover:bg-[color-mix(in_oklab,var(--color-primary),var(--color-on-primary)_10%)]',",
      ');',
      'const danger = cn(',
      "  'bg-err text-err-fg',",
      "  'hover:brightness-110',",
      ');',
      "const variants = cva('inline-flex', {",
      '  variants: {',
      '    variant: {',
      "      primary: 'bg-primary text-on-primary',",
      "      destructive: 'bg-err text-err-fg hover:brightness-110',",
      '    },',
      '  },',
      '});',
    ].join('\n');
    expect(primaryBrightnessHover(sample)).toEqual([]);
  });

  it('the scanner reports the TabBar action as it was before the primary hover fix', () => {
    let source: string;
    try {
      source = execFileSync(
        'git',
        ['show', '04f5d67^:packages/ui/src/patterns/TabBar/TabBar.tsx'],
        { cwd: srcDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
      );
    } catch {
      // The commit is not in this checkout (a shallow clone): the old `cn()` call.
      source = [
        'className={cn(',
        "  'bg-primary text-on-primary rounded-m-card grid place-items-center shadow-lg',",
        "  '-mt-[10px] h-[52px] w-[52px]',",
        "  'transition-[filter,transform] duration-(--duration-micro)',",
        "  'hover:brightness-110 active:scale-95',",
        "  'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',",
        "  'disabled:cursor-not-allowed disabled:opacity-40',",
        ')}',
      ].join('\n');
    }
    const findings = primaryBrightnessHover(source);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.text).toContain('hover:brightness-110');
  });
});
