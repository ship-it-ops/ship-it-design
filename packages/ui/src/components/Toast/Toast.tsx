'use client';

import * as RadixToast from '@radix-ui/react-toast';
import type { IconData } from '@ship-it-ui/icons';
import { Glyph } from '@ship-it-ui/icons/glyph';
import {
  bell as bellGlyph,
  circleCheck as circleCheckGlyph,
  circleX as circleXGlyph,
  close as closeGlyph,
  info as infoGlyph,
  warn as warnGlyph,
} from '@ship-it-ui/icons/glyphs';
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { cn } from '../../utils/cn';
import { TAP_AREA } from '../../utils/tap-area';
import { useDirection } from '../DirectionProvider';
import { useDefaultLabels } from '../LabelsProvider/LabelsProvider';

import { toastStore, type ToastEntry } from './toast-store';
import { ToastFocusBranchContext, useToastFocusBranches } from './ToastFocusBranch';

export { toast } from './toast-store';

export type ToastVariant = 'default' | 'info' | 'ok' | 'warn' | 'err';

export interface ToastInput {
  /** Optional ID; auto-generated when omitted. Useful for `dismiss(id)`. */
  id?: string;
  variant?: ToastVariant;
  title: ReactNode;
  description?: ReactNode;
  /** Inline action — typically a Button. */
  action?: ReactNode;
  /**
   * How long the toast stays, in milliseconds. `0` keeps it until dismissed.
   * Defaults to the provider's `durations` for its variant, else 4000.
   */
  duration?: number;
}

interface ToastContextValue {
  toast: (t: ToastInput) => string;
  dismiss: (id: string) => void;
}

/** How long a toast stays, in milliseconds, when nothing else says. */
const DEFAULT_DURATION = 4000;

const ToastContext = createContext<ToastContextValue | null>(null);

const variantIcon: Record<ToastVariant, IconData> = {
  default: bellGlyph,
  info: infoGlyph,
  ok: circleCheckGlyph,
  warn: warnGlyph,
  err: circleXGlyph,
};

/**
 * Colours the variant glyph only, a mark held to 3:1, so the status variants
 * keep their base roles (allow-listed in `styles/status-text.test.ts`).
 */
const variantTextColor: Record<ToastVariant, string> = {
  default: 'text-text-dim',
  info: 'text-info',
  ok: 'text-ok',
  warn: 'text-warn',
  err: 'text-err',
};

const variantBorderStart: Record<ToastVariant, string> = {
  default: 'border-s-border',
  info: 'border-s-info',
  ok: 'border-s-ok',
  warn: 'border-s-warn',
  err: 'border-s-err',
};

/**
 * Removes toasts from `toasts` until one more fits under `max`: the oldest
 * that closes on its own first, so a `duration: 0` toast is the last to go.
 * Each toast's `duration` is already settled, with its variant's applied.
 */
function makeRoom(toasts: ToastEntry[], max: number): ToastEntry[] {
  const kept = [...toasts];
  while (kept.length > 0 && kept.length >= max) {
    const selfClosing = kept.findIndex((t) => t.duration !== 0);
    kept.splice(selfClosing === -1 ? 0 : selfClosing, 1);
  }
  return kept;
}

export interface ToastProviderProps {
  /** The app, or the part of it whose components raise toasts with `useToast()`. */
  children: ReactNode;
  /**
   * The most toasts shown at once. A toast that would pass it first removes the
   * oldest toast that closes on its own, or the oldest of all when every toast
   * has `duration: 0`. Replacing a toast by its `id` removes none. Values below
   * 1 count as 1. Defaults to 5.
   */
  max?: number;
  /**
   * How long a toast of each variant stays, in milliseconds, when the toast
   * gives no `duration` of its own. `0` keeps it until dismissed. Variants not
   * listed stay 4000.
   */
  durations?: Partial<Record<ToastVariant, number>>;
  /** The word a screen reader reads before each toast. Defaults to "Notification". */
  label?: string;
  /**
   * The accessible name of the region that holds the toasts. `{hotkey}` in it
   * is replaced by the key that moves focus there. Defaults to
   * "Notifications ({hotkey})".
   */
  viewportLabel?: string;
  /**
   * The accessible name of each toast's dismiss button. Defaults to the
   * `dismiss` word of the nearest `LabelsProvider` outside this provider, else
   * "Dismiss".
   */
  dismissLabel?: string;
}

/**
 * Wrap your app once at the root. Components inside can call `useToast()` to
 * push transient messages from anywhere, and client code outside React can
 * call `toast()`. With several providers mounted, `toast()` reaches the most
 * recently mounted one.
 */
export function ToastProvider({
  children,
  max = 5,
  durations,
  label,
  viewportLabel,
  dismissLabel,
}: ToastProviderProps) {
  const direction = useDirection();
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const limit = Math.max(1, max);
  const { branches, setViewport } = useToastFocusBranches();

  // `toast` reads `durations` from a ref, so an inline object does not change
  // the function on each render and re-run every effect that depends on it.
  const latestDurations = useRef(durations);
  useIsomorphicLayoutEffect(() => {
    latestDurations.current = durations;
  });

  const toast = useCallback(
    (t: ToastInput) => {
      // Only dedupe when the consumer explicitly supplied an id — auto-generated
      // ids never collide, so the `find` would always miss. This makes
      // `toast({ id: 'save-status', ... })` a natural "replace existing" API.
      const explicitId = t.id;
      const id = explicitId ?? toastStore.nextId();
      const duration =
        t.duration ?? latestDurations.current?.[t.variant ?? 'default'] ?? DEFAULT_DURATION;
      const entry = { ...t, id, duration };
      setToasts((prev) => {
        if (explicitId !== undefined && prev.some((existing) => existing.id === explicitId)) {
          return prev.map((existing) => (existing.id === explicitId ? entry : existing));
        }
        return [...makeRoom(prev, limit), entry];
      });
      return id;
    },
    [limit],
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  // Toasts raised with `toast()` go through these same functions, so `max` and
  // replace-by-id apply to them too. The subscription reads them from a ref and
  // is made once, so a change of `max` does not resubscribe this provider and
  // put it ahead of one mounted after it.
  const latest = useRef(value);
  useIsomorphicLayoutEffect(() => {
    latest.current = value;
  });
  // A layout effect, not `useEffect`: a child's effects run before its
  // parent's, so a child that calls `toast()` as it mounts must find this
  // provider already subscribed.
  useIsomorphicLayoutEffect(
    () =>
      toastStore.subscribe({
        add: (entry) => latest.current.toast(entry),
        dismiss: (id) => latest.current.dismiss(id),
      }),
    [],
  );

  return (
    <ToastContext.Provider value={value}>
      <RadixToast.Provider swipeDirection={direction === 'rtl' ? 'left' : 'right'} label={label}>
        <ToastFocusBranchContext.Provider value={branches}>
          {children}
        </ToastFocusBranchContext.Provider>
        {toasts.map((t) => (
          <ToastCard
            key={t.id}
            toast={t}
            onDismiss={() => dismiss(t.id)}
            dismissLabel={dismissLabel}
          />
        ))}
        <RadixToast.Viewport
          ref={setViewport}
          label={viewportLabel}
          className="z-toast fixed end-5 bottom-5 flex w-[380px] max-w-[calc(100vw-40px)] flex-col gap-2 outline-none"
        />
      </RadixToast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be inside <ToastProvider>');
  return ctx;
}

interface ToastCardProps {
  toast: ToastEntry;
  onDismiss: () => void;
  /**
   * The accessible name of the dismiss button. Defaults to the `dismiss` word
   * of the nearest `LabelsProvider`, else "Dismiss".
   */
  dismissLabel?: string;
}

export const ToastCard = forwardRef<HTMLLIElement, ToastCardProps>(function ToastCard(
  { toast, onDismiss, dismissLabel },
  ref,
) {
  const labels = useDefaultLabels();
  const label = dismissLabel === undefined ? labels.dismiss : dismissLabel;
  const variant = toast.variant ?? 'default';
  const duration = toast.duration ?? DEFAULT_DURATION;
  return (
    <RadixToast.Root
      ref={ref}
      // `foreground` announces through an assertive live region and interrupts
      // a screen reader; only errors warrant that. The rest wait their turn.
      type={variant === 'err' ? 'foreground' : 'background'}
      // Radix reads 0 as "not given" and falls back to 5000; it sets no timer
      // for Infinity.
      duration={duration === 0 ? Infinity : duration}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
      // Radix gives a toast that was showing when a modal opened an inline
      // `pointer-events: none`, which a class cannot override.
      style={{ pointerEvents: 'auto' }}
      className={cn(
        'bg-panel border-border pointer-events-auto rounded-md border border-s-[2px] p-3 shadow-lg',
        'flex items-start gap-[10px]',
        'data-[state=open]:animate-[ship-toast-in_220ms_var(--easing-out)]',
        variantBorderStart[variant],
      )}
    >
      <span aria-hidden className={cn('mt-px inline-flex shrink-0', variantTextColor[variant])}>
        <Glyph icon={variantIcon[variant]} size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <RadixToast.Title className="text-text text-body font-medium">
          {toast.title}
        </RadixToast.Title>
        {toast.description && (
          <RadixToast.Description className="text-text-muted text-body-sm mt-[2px] leading-[1.5]">
            {toast.description}
          </RadixToast.Description>
        )}
        {toast.action && <div className="mt-2">{toast.action}</div>}
      </div>
      <RadixToast.Close
        aria-label={label}
        className={cn('text-text-dim hover:text-text relative -mt-px inline-flex', TAP_AREA)}
      >
        <Glyph icon={closeGlyph} size={14} />
      </RadixToast.Close>
    </RadixToast.Root>
  );
});

ToastCard.displayName = 'ToastCard';
