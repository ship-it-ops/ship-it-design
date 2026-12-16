'use client';

import { IconGlyph } from '@ship-it-ui/icons';
import { Badge, Kbd, Topbar } from '@ship-it-ui/ui';
import type { ReactNode } from 'react';

import { ThemeMenu } from './ThemeMenu';

import { SYSTEM_VERSION } from '@/lib/version';

const REPO_URL = 'https://github.com/ship-it-ops/ship-it-design';

interface Props {
  onOpenSearch: () => void;
  /** The menu button that opens the navigation drawer below `md`. */
  navMenu?: ReactNode;
}

/**
 * Below `md` the bar fits a 320px window: the menu button that opens the
 * navigation drawer comes first, the padding and gaps are tighter, the search
 * button shrinks to an icon (it keeps its name), the title can truncate, and
 * the brand glyph and the version badge are hidden. From `md` up it is as it
 * was.
 */
export function AppTopbar({ onOpenSearch, navMenu }: Props) {
  return (
    <Topbar
      className="gap-2 px-3 md:gap-4 md:px-5"
      title={
        <span className="flex min-w-0 items-center gap-2">
          <span className="text-text truncate">Ship-It Design</span>
          <Badge variant="outline" className="hidden md:inline-flex">
            {SYSTEM_VERSION}
          </Badge>
        </span>
      }
      leading={
        <>
          {navMenu}
          <span aria-hidden className="text-accent hidden md:inline-flex">
            <IconGlyph name="brand" size={16} />
          </span>
        </>
      }
      actions={
        <>
          <button
            type="button"
            onClick={onOpenSearch}
            className="border-border bg-panel-2 hover:bg-panel-2/80 text-text-muted focus-visible:ring-focus-ring flex h-8 w-8 items-center justify-center gap-2 rounded-xs border px-2 text-[12px] outline-none focus-visible:ring-[3px] md:w-64 md:justify-start"
            aria-label="Search docs"
          >
            <span aria-hidden className="inline-flex md:hidden">
              <IconGlyph name="search" size={16} />
            </span>
            <span aria-hidden className="hidden md:inline">
              ⌕
            </span>
            <span className="hidden flex-1 text-left md:block">Search…</span>
            <Kbd className="hidden md:inline-flex">⌘K</Kbd>
          </button>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="text-text-muted hover:text-text text-[13px]"
          >
            GitHub
          </a>
          <ThemeMenu />
        </>
      }
    />
  );
}
