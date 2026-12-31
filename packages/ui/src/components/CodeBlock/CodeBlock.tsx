'use client';

import { forwardRef, useId, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { CopyButton } from '../CopyButton';

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /**
   * The code as plain text. It is what the block shows unless `children` are
   * given, and always what the copy button copies.
   */
  code: string;
  /** A short label for the language, shown in the header, such as "ts" or "bash". */
  language?: string;
  /**
   * Shown in the header before the language, such as a file name. When given,
   * it also names the code area for assistive technology.
   */
  title?: ReactNode;
  /** Shows a copy button in the header. */
  copyable?: boolean;
  /** Wraps long lines instead of scrolling sideways. */
  wrap?: boolean;
  /**
   * The greatest height of the code area; a number is pixels. Taller code
   * scrolls.
   */
  maxHeight?: number | string;
  /** Names the scrolling code area when there is no `title`. */
  codeLabel?: string;
  /** The name of the copy button. */
  copyLabel?: string;
  /** What a screen reader hears once the code is copied. */
  copiedLabel?: string;
  /** What a screen reader hears when the code could not be copied. */
  failedLabel?: string;
  /**
   * Already-highlighted content, shown in place of the plain `code`. The copy
   * button still copies `code`.
   */
  children?: ReactNode;
}

/** True when `node` would render something. */
function isPresent(node: ReactNode): boolean {
  return node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';
}

/**
 * CodeBlock — a block of code, or of any text to be read exactly as written
 * (a URL, a command, a log), with a copy button. It does no syntax
 * highlighting: a caller with highlighted markup passes it as `children`,
 * and `code` stays what is copied.
 *
 * The code area is a focusable `group` that scrolls, named by the `title`
 * when there is one and by `codeLabel` otherwise. The header with the title,
 * the language and the copy button sits outside it, so the scroller cannot
 * clip the button or carry it away.
 */
export const CodeBlock = forwardRef<HTMLDivElement, CodeBlockProps>(function CodeBlock(
  {
    code,
    language,
    title,
    copyable = true,
    wrap = false,
    maxHeight,
    codeLabel = 'Code',
    copyLabel,
    copiedLabel,
    failedLabel,
    children,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = isPresent(title);
  const hasLanguage = language !== undefined && language !== '';
  const hasHeader = hasTitle || hasLanguage || copyable;

  return (
    <div
      ref={ref}
      className={cn('border-border bg-panel-2 overflow-hidden rounded-md border', className)}
      {...props}
    >
      {hasHeader ? (
        <div className="border-border bg-panel flex items-center gap-2 border-b ps-3 pe-1">
          {hasTitle ? (
            <span id={titleId} className="text-body-sm text-text min-w-0 truncate">
              {title}
            </span>
          ) : null}
          {hasLanguage ? (
            <span className="text-mono text-text-muted font-mono">{language}</span>
          ) : null}
          <span aria-hidden="true" className="flex-1" />
          {copyable ? (
            // The root hides its overflow and the header has no vertical
            // padding, so a ring or an outline drawn outside the button would
            // be cut off: both are drawn inside it.
            <CopyButton
              value={code}
              copyLabel={copyLabel}
              copiedLabel={copiedLabel}
              failedLabel={failedLabel}
              className="focus-visible:-outline-offset-2 focus-visible:ring-inset"
            />
          ) : null}
        </div>
      ) : null}
      <div
        role="group"
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-label={hasTitle ? undefined : codeLabel}
        // The code area always takes focus: whether it overflows cannot be
        // known when it renders, and a scroll area a keyboard cannot reach
        // fails WCAG 2.1.1. It is a group, not a region: a region is a
        // landmark, and two code blocks with the same name would be two
        // landmarks with the same name.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        // Code reads left to right in any page: under `dir="rtl"` the lines
        // would otherwise sit at the right edge, their indentation lost. The
        // header stays in the page's direction, for a title written in it.
        dir="ltr"
        style={maxHeight === undefined ? undefined : { maxHeight }}
        // The ring and the forced-colours outline sit inside the code area,
        // where the root, which hides its overflow, cannot cut them off.
        className="focus-visible:ring-focus-ring relative overflow-auto outline-none focus-visible:ring-[3px] focus-visible:outline-hidden focus-visible:-outline-offset-2 focus-visible:ring-inset"
      >
        <pre
          className={cn(
            'm-0 px-3 py-2',
            wrap ? 'break-words whitespace-pre-wrap' : 'whitespace-pre',
          )}
        >
          <code className="text-mono text-text font-mono">{children ?? code}</code>
        </pre>
      </div>
    </div>
  );
});

CodeBlock.displayName = 'CodeBlock';
