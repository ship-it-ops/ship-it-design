import type { ToastInput } from './Toast';

/** A toast whose id is settled. */
export interface ToastEntry extends ToastInput {
  id: string;
}

/** How a `ToastProvider` takes part: it shows a toast, and removes one by its id. */
export interface ToastSubscriber {
  add(entry: ToastEntry): void;
  dismiss(id: string): void;
}

export interface ToastStore {
  /**
   * Adds `subscriber` and hands it every queued toast, emptying the queue.
   * Returns the function that removes it.
   */
  subscribe(subscriber: ToastSubscriber): () => void;
  /**
   * Hands the toast to the most recently added subscriber, or queues it until
   * one is added. Returns its id.
   */
  add(input: ToastInput): string;
  /** Asks every subscriber to remove the toast with this id, and drops it from the queue. */
  dismiss(id: string): void;
  /** A new id for a toast given none, unique among every toast this store has seen. */
  nextId(): string;
}

/**
 * The most toasts queued while no provider is mounted. A newer one drops the
 * oldest, so an app that never mounts a provider cannot grow the queue
 * without limit.
 */
export const MAX_QUEUED_TOASTS = 20;

interface ToastStoreState {
  /** In the order they subscribed. The last one receives new toasts. */
  subscribers: ToastSubscriber[];
  /** Toasts raised while there was no subscriber, oldest first. */
  queue: ToastEntry[];
  /** The number in the last generated id. */
  lastId: number;
}

// The package ships as both ESM and CommonJS, and an app can load both copies.
// The state lives on `globalThis` under a registered symbol so that both copies
// share it; otherwise a toast raised through one is never seen by a provider
// rendered from the other.
const STATE_KEY = Symbol.for('@ship-it-ui/ui/toast-store');

function getState(): ToastStoreState {
  const host = globalThis as typeof globalThis & { [STATE_KEY]?: ToastStoreState };
  host[STATE_KEY] ??= { subscribers: [], queue: [], lastId: 0 };
  return host[STATE_KEY];
}

/**
 * Builds a store over the shared state. `isServer` says whether the code runs
 * with no `window`; there a toast with no subscriber is not queued, so nothing
 * carries over from one request to the next.
 */
export function createToastStore({ isServer }: { isServer: () => boolean }): ToastStore {
  const nextId = () => `toast-${++getState().lastId}`;

  return {
    subscribe(subscriber) {
      const state = getState();
      state.subscribers.push(subscriber);
      const queued = state.queue;
      state.queue = [];
      queued.forEach((entry) => subscriber.add(entry));
      return () => {
        state.subscribers = state.subscribers.filter((current) => current !== subscriber);
      };
    },

    add(input) {
      const state = getState();
      const entry = { ...input, id: input.id ?? nextId() };
      const latest = state.subscribers.at(-1);
      if (latest) latest.add(entry);
      else if (!isServer()) state.queue = [...state.queue, entry].slice(-MAX_QUEUED_TOASTS);
      return entry.id;
    },

    dismiss(id) {
      const state = getState();
      state.subscribers.forEach((subscriber) => subscriber.dismiss(id));
      state.queue = state.queue.filter((entry) => entry.id !== id);
    },

    nextId,
  };
}

/** Whether this code runs with no `window`, as it does on a server. */
export const isServer = () => typeof window === 'undefined';

/** The store behind `toast()` and every `ToastProvider`. */
export const toastStore = createToastStore({ isServer });

/**
 * Raises a toast from client code outside React, such as an API client, and
 * returns its id. The most recently mounted `ToastProvider` shows it, with its
 * `max` and its replace-by-id behaviour. A toast raised before any provider
 * mounts is queued, the newest 20, and shown when one does. Where there is no
 * `window` it does nothing.
 */
export function toast(input: ToastInput): string {
  return toastStore.add(input);
}

/** Removes the toast with this id, whether it is showing or still queued. */
toast.dismiss = (id: string): void => {
  toastStore.dismiss(id);
};
