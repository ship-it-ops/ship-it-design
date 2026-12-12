'use client';

import * as RadixToast from '@radix-ui/react-toast';
import { IconGlyph, type GlyphName } from '@ship-it-ui/icons';
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';

export type ToastVariant = 'default' | 'info' | 'ok' | 'warn' | 'err';

export interface ToastInput {
  /** Optional ID; auto-generated when omitted. Useful for `dismiss(id)`. */
  id?: string;
  variant?: ToastVariant;
  title: ReactNode;
  description?: ReactNode;
  /** Inline action — typically a Button. */
  action?: ReactNode;
  /** Auto-dismiss after N ms. Default 4000. Set to 0 to require manual dismiss. */
  duration?: number;
}

interface ToastEntry extends ToastInput {
  id: string;
}

interface ToastContextValue {
  toast: (t: ToastInput) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const variantIcon: Record<ToastVariant, GlyphName> = {
  default: 'bell',
  info: 'info',
  ok: 'circleCheck',
  warn: 'warn',
  err: 'circleX',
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

const variantBorderLeft: Record<ToastVariant, string> = {
  default: 'border-l-border',
  info: 'border-l-info',
  ok: 'border-l-ok',
  warn: 'border-l-warn',
  err: 'border-l-err',
};

// Module-scope counter for auto-generated IDs. SSR-safe (no browser APIs)
// and unique within a session — safer than `Math.random()` for keys.
let toastIdCounter = 0;
const nextToastId = () => `toast-${++toastIdCounter}`;

/**
 * Removes toasts from `toasts` until one more fits under `max`: the oldest
 * that closes on its own first, so a `duration: 0` toast is the last to go.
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
}

/**
 * Wrap your app once at the root. Components inside can call `useToast()` to
 * push transient messages from anywhere.
 */
export function ToastProvider({ children, max = 5 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const limit = Math.max(1, max);

  const toast = useCallback(
    (t: ToastInput) => {
      // Only dedupe when the consumer explicitly supplied an id — auto-generated
      // ids never collide, so the `find` would always miss. This makes
      // `toast({ id: 'save-status', ... })` a natural "replace existing" API.
      const explicitId = t.id;
      const id = explicitId ?? nextToastId();
      const entry = { ...t, id };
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

  return (
    <ToastContext.Provider value={value}>
      <RadixToast.Provider swipeDirection="right">
        {children}
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
        <RadixToast.Viewport className="z-toast fixed right-5 bottom-5 flex w-[380px] max-w-[calc(100vw-40px)] flex-col gap-2 outline-none" />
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
}

export const ToastCard = forwardRef<HTMLLIElement, ToastCardProps>(function ToastCard(
  { toast, onDismiss },
  ref,
) {
  const variant = toast.variant ?? 'default';
  return (
    <RadixToast.Root
      ref={ref}
      // `foreground` announces through an assertive live region and interrupts
      // a screen reader; only errors warrant that. The rest wait their turn.
      type={variant === 'err' ? 'foreground' : 'background'}
      duration={toast.duration ?? 4000}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
      className={cn(
        'bg-panel border-border pointer-events-auto rounded-md border border-l-[2px] p-3 shadow-lg',
        'flex items-start gap-[10px]',
        'data-[state=open]:animate-[ship-toast-in_220ms_var(--easing-out)]',
        variantBorderLeft[variant],
      )}
    >
      <span aria-hidden className={cn('mt-px inline-flex shrink-0', variantTextColor[variant])}>
        <IconGlyph name={variantIcon[variant]} size={14} />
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
        aria-label="Dismiss"
        className="text-text-dim hover:text-text -mt-px inline-flex"
      >
        <IconGlyph name="close" size={14} />
      </RadixToast.Close>
    </RadixToast.Root>
  );
});

ToastCard.displayName = 'ToastCard';
