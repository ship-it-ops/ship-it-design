import { CodeBlock as UiCodeBlock } from '@ship-it-ui/ui';
import { isValidElement, type HTMLAttributes, type ReactNode } from 'react';

type Props = HTMLAttributes<HTMLPreElement> & {
  /** The fence's language, which `rehype-pretty-code` puts on the `<pre>`. */
  'data-language'?: string;
};

/**
 * MDX `<pre>` replacement: a fenced code block, drawn by ui's `CodeBlock`.
 * `rehype-pretty-code` has already highlighted the fence when the page was
 * built, so the markup arrives as children and is shown as it is; the copy
 * button copies the same lines read back as plain text.
 *
 * ui's `CodeBlock` draws its own `<pre>` inside a code area that already takes
 * focus, so of the `<pre>`'s own attributes only `className` is passed on (to
 * the block). `rehype-pretty-code` sets two more: a `tabindex`, which that
 * code area replaces, and a `data-theme`, which the lines carry too.
 */
export function CodeBlock({ children, className, 'data-language': language }: Props) {
  const lines = linesOf(children);
  return (
    <UiCodeBlock
      className={className ? `my-4 ${className}` : 'my-4'}
      code={textOf(lines)}
      language={language}
    >
      {lines}
    </UiCodeBlock>
  );
}

/**
 * The lines inside the `<code>` that `rehype-pretty-code` puts in the `<pre>`.
 * ui's `CodeBlock` draws the `<code>` itself, and a second one inside it would
 * bring that plugin's inline `display: grid` with it.
 */
function linesOf(children: ReactNode): ReactNode {
  if (isValidElement<{ children?: ReactNode }>(children) && children.type === 'code') {
    return children.props.children;
  }
  return children;
}

/** The plain text of highlighted markup: what the fence held. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (!isValidElement<{ children?: ReactNode; 'data-line'?: string }>(node)) return '';
  // `rehype-pretty-code` puts one space in the span of an empty line, to give
  // the line its height. The fence had nothing there.
  if (node.props['data-line'] !== undefined && node.props.children === ' ') return '';
  return textOf(node.props.children);
}
