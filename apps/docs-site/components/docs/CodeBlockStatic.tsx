'use client';

import { CodeBlock } from '@ship-it-ui/ui';
import { Fragment, useEffect, useState, type CSSProperties } from 'react';
import type { Highlighter, ThemedToken } from 'shiki';

interface Props {
  source: string;
  language?: string;
}

/** The languages the highlighter loads. Code in any other is shown plain. */
const LANGUAGES = ['tsx', 'ts', 'jsx', 'js', 'css', 'bash', 'json'] as const;

function isLoaded(language: string): language is (typeof LANGUAGES)[number] {
  return (LANGUAGES as readonly string[]).includes(language);
}

/** Loaded lazily and shared across instances. */
let highlighterPromise: Promise<Highlighter> | null = null;
function getHighlighter() {
  highlighterPromise ??= import('shiki').then((shiki) =>
    shiki.createHighlighter({
      themes: ['github-dark-default', 'github-light-default'],
      langs: [...LANGUAGES],
    }),
  );
  return highlighterPromise;
}

/** A string's tokens, line by line, with the string they were made from. */
interface Highlighted extends Required<Props> {
  lines: ThemedToken[][];
}

/**
 * A code block for a string that is not part of an MDX page, so was not
 * highlighted by `rehype-pretty-code` when the page was built: an example's
 * source in `LivePreview`, a command in `InstallTabs`. It is ui's `CodeBlock`,
 * which shows the string plain until Shiki has loaded in the browser, then
 * Shiki's tokens as its children. The copy button copies `source` either way.
 */
export function CodeBlockStatic({ source, language = 'tsx' }: Props) {
  const [highlighted, setHighlighted] = useState<Highlighted | null>(null);

  useEffect(() => {
    if (!isLoaded(language)) return;
    let cancelled = false;
    void (async () => {
      const highlighter = await getHighlighter();
      const { tokens } = highlighter.codeToTokens(source, {
        lang: language,
        themes: { dark: 'github-dark-default', light: 'github-light-default' },
        defaultColor: false,
      });
      if (!cancelled) setHighlighted({ source, language, lines: tokens });
    })();
    return () => {
      cancelled = true;
    };
  }, [source, language]);

  // Tokens made from an earlier string are not shown for a new one: the block
  // would show one text and copy another.
  const lines =
    highlighted?.source === source && highlighted.language === language ? highlighted.lines : null;

  return (
    <CodeBlock
      // Both callers put the block under a row of tabs, inside a frame that has
      // the border and the rounded corners: the block draws neither again.
      className="rounded-none border-0"
      code={source}
      language={language}
    >
      {lines?.map((line, index) => (
        // A line has no identity but its place, and the lines of one string
        // never change order.
        <Fragment key={index}>
          {index > 0 ? '\n' : null}
          {line.map((token) => (
            // With two themes Shiki gives each token its colours as custom
            // properties, one per theme, which `CSSProperties` does not list.
            <span key={token.offset} style={token.htmlStyle as CSSProperties}>
              {token.content}
            </span>
          ))}
        </Fragment>
      ))}
    </CodeBlock>
  );
}
