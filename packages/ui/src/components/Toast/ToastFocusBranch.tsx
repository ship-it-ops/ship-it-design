'use client';

import { useFocusScopeBranch } from '@radix-ui/react-focus-scope';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useEscapeWithin } from '../../hooks/useEscapeWithin';

interface ToastFocusBranchValue {
  /** The list the toasts are drawn in, once it has mounted. */
  viewport: HTMLElement | null;
  /** Counts one mounted `ToastFocusBranch`. Returns what removes it from the count. */
  addBranch: () => () => void;
}

export const ToastFocusBranchContext = createContext<ToastFocusBranchValue | null>(null);

/**
 * Lets focus move from the modal overlay it is rendered in to the toasts, which
 * the overlay's focus trap would otherwise pull back. Render it inside the
 * overlay's Radix content. It draws nothing, and does nothing without a
 * `ToastProvider` above it.
 */
export function ToastFocusBranch() {
  const context = useContext(ToastFocusBranchContext);
  useFocusScopeBranch(context?.viewport ?? null);

  const addBranch = context?.addBranch;
  useEffect(() => addBranch?.(), [addBranch]);

  return null;
}

/** The dialog, alert dialog or drawer opened last: each is added at the end of the page. */
function findTopModal(): HTMLElement | null {
  const open = document.querySelectorAll<HTMLElement>(
    '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
  );
  return open[open.length - 1] ?? null;
}

/**
 * The provider's side of `ToastFocusBranch`: the value for its context, and the
 * ref for the toast viewport. While a branch is mounted, Escape in the viewport
 * moves focus back to where it came from. The overlay is the layer that would
 * otherwise catch the key, and close.
 */
export function useToastFocusBranches() {
  const [viewport, setViewport] = useState<HTMLElement | null>(null);
  const [branchCount, setBranchCount] = useState(0);
  const hasBranch = branchCount > 0;

  const addBranch = useCallback(() => {
    setBranchCount((count) => count + 1);
    return () => setBranchCount((count) => count - 1);
  }, []);

  const cameFromRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!viewport || !hasBranch) return;
    // The region around the viewport also holds the hidden elements Radix uses
    // to catch Tab at either end of the list. They are not outside it.
    const region = viewport.closest('[role="region"]') ?? viewport;
    const onFocusIn = ({ relatedTarget }: FocusEvent) => {
      // Null when the window itself gets focus back: what is remembered holds.
      if (relatedTarget instanceof HTMLElement && !region.contains(relatedTarget)) {
        cameFromRef.current = relatedTarget;
      }
    };
    viewport.addEventListener('focusin', onFocusIn);
    return () => {
      viewport.removeEventListener('focusin', onFocusIn);
      cameFromRef.current = null;
    };
  }, [viewport, hasBranch]);

  const viewportRef = useMemo(() => ({ current: viewport }), [viewport]);
  const returnFocus = useCallback(() => {
    cameFromRef.current?.focus();
    // That element may have been removed or disabled since, as a submit button
    // is while its request runs.
    if (viewport?.contains(document.activeElement)) findTopModal()?.focus();
  }, [viewport]);
  useEscapeWithin(viewportRef, returnFocus, hasBranch);

  const branches = useMemo(() => ({ viewport, addBranch }), [viewport, addBranch]);
  return { branches, setViewport };
}
