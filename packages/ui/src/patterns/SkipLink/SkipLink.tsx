'use client';

import {
  forwardRef,
  type AnchorHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';

import { Anchor } from '../../components/LinkProvider';
import { cn } from '../../utils/cn';

export interface SkipLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /**
   * The target: `#` followed by the id of the page's main content. An
   * application shell gives its `<main>` this id. Defaults to `#main-content`.
   */
  href?: string;
  /** The link's text. Defaults to "Skip to content". */
  children?: ReactNode;
}

/** The id an address such as `#main-content` points at, or `null` for another address. */
function targetId(href: string): string | null {
  if (!href.startsWith('#')) return null;
  const raw = href.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Focuses `target`, making it focusable from script until it loses focus. */
function focusTarget(target: HTMLElement) {
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
    // Without this, a later click on empty page space would focus the content.
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
  // Focusing scrolls the target into view.
  target.focus();
}

/**
 * SkipLink — lets a keyboard user jump past the navigation to the page's main
 * content. It is visually hidden until it has focus; when focused it shows
 * fixed at the top start of the window, above everything.
 *
 * Put it first in the page, before any navigation, so it is the first thing
 * Tab reaches. The target is an element with the id in `href` (by default
 * `main-content`). It should not show a focus ring of its own
 * (`focus:outline-none` on a `<main>`), because the global focus outline
 * would otherwise draw around the whole content.
 *
 * A click, or Enter, moves focus to the target instead of following the link,
 * so the address and the browser's history do not change, and a router that
 * reads the hash does not change route. A target with no `tabindex` gets
 * `tabindex="-1"` until it loses focus. A click with a modifier key held, or
 * one whose default the caller's `onClick` prevented, is left alone.
 */
export const SkipLink = forwardRef<HTMLAnchorElement, SkipLinkProps>(function SkipLink(
  { href = '#main-content', children = 'Skip to content', className, onClick, ...props },
  ref,
) {
  const handleClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    const id = targetId(href);
    if (id === null) return;
    // Even with no target: a hash link would change the route under a router
    // that reads the hash.
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) focusTarget(target);
  };

  return (
    <Anchor
      ref={ref}
      href={href}
      onClick={handleClick}
      className={cn(
        'z-tooltip border-border bg-panel text-body-sm text-text focus-visible:ring-focus-ring fixed start-3 top-3 rounded-md border px-3 py-2 font-medium shadow outline-none not-focus:sr-only focus-visible:ring-[3px] focus-visible:outline-hidden',
        className,
      )}
      {...props}
    >
      {children}
    </Anchor>
  );
});
SkipLink.displayName = 'SkipLink';
