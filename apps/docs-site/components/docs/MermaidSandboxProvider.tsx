'use client';

import { MermaidSandbox } from '@ship-it-ui/markdown/mermaid';
import type { ReactNode } from 'react';

/**
 * Gives every Mermaid diagram of the docs site the sandboxed frame to draw in. The frame's files
 * are copied into `public/mermaid-frame` by the `mermaid-frame` script, which `prebuild` and
 * `predev` run, so they are served under the site's base path like any other static file. The
 * frame is made only when a page's first diagram draws, so a page with no diagram loads nothing.
 */
export function MermaidSandboxProvider({ children }: { children: ReactNode }) {
  return (
    <MermaidSandbox src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/mermaid-frame/frame.html`}>
      {children}
    </MermaidSandbox>
  );
}
