import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createToastStore, toast, toastStore, type ToastSubscriber } from './toast-store';

const STATE_KEY = Symbol.for('@ship-it-ui/ui/toast-store');

/** A subscriber that records every toast and dismissal it is handed. */
function recorder() {
  return {
    add: vi.fn<ToastSubscriber['add']>(),
    dismiss: vi.fn<ToastSubscriber['dismiss']>(),
  };
}

/** The titles of the toasts `subscriber` was handed, in order. */
const titlesHandedTo = (subscriber: ReturnType<typeof recorder>) =>
  subscriber.add.mock.calls.map(([entry]) => entry.title);

/** A store that behaves as it does in a browser. */
const browserStore = () => createToastStore({ isServer: () => false });

beforeEach(() => {
  // The store keeps its state on `globalThis`; start every test with none.
  delete (globalThis as Record<symbol, unknown>)[STATE_KEY];
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('toast store', () => {
  it('hands a toast to the most recently subscribed subscriber only', () => {
    const store = browserStore();
    const first = recorder();
    const second = recorder();
    store.subscribe(first);
    store.subscribe(second);

    const id = store.add({ title: 'Saved' });

    expect(second.add).toHaveBeenCalledWith({ title: 'Saved', id });
    expect(first.add).not.toHaveBeenCalled();
  });

  it('keeps the id a toast is given', () => {
    const store = browserStore();
    const subscriber = recorder();
    store.subscribe(subscriber);

    expect(store.add({ id: 'save-status', title: 'Saved' })).toBe('save-status');
    expect(subscriber.add).toHaveBeenCalledWith({ id: 'save-status', title: 'Saved' });
  });

  it('queues toasts raised with no subscriber and hands them, oldest first, to the next', () => {
    const store = browserStore();
    store.add({ title: 'One' });
    store.add({ title: 'Two' });

    const subscriber = recorder();
    store.subscribe(subscriber);
    expect(titlesHandedTo(subscriber)).toEqual(['One', 'Two']);

    const later = recorder();
    store.subscribe(later);
    expect(later.add).not.toHaveBeenCalled();
  });

  it('queues only the newest 20 toasts', () => {
    const store = browserStore();
    for (let n = 1; n <= 25; n++) store.add({ title: `Toast ${n}` });

    const subscriber = recorder();
    store.subscribe(subscriber);

    expect(titlesHandedTo(subscriber)).toEqual(
      Array.from({ length: 20 }, (_, index) => `Toast ${index + 6}`),
    );
  });

  it('queues nothing on a server', () => {
    const store = createToastStore({ isServer: () => true });
    store.add({ title: 'Nowhere to go' });

    const subscriber = recorder();
    store.subscribe(subscriber);

    expect(subscriber.add).not.toHaveBeenCalled();
  });

  it('asks every subscriber to dismiss a toast', () => {
    const store = browserStore();
    const first = recorder();
    const second = recorder();
    store.subscribe(first);
    store.subscribe(second);

    store.dismiss('save-status');

    expect(first.dismiss).toHaveBeenCalledWith('save-status');
    expect(second.dismiss).toHaveBeenCalledWith('save-status');
  });

  it('drops a queued toast when it is dismissed', () => {
    const store = browserStore();
    store.add({ title: 'Kept' });
    const dropped = store.add({ title: 'Dropped' });

    store.dismiss(dropped);
    const subscriber = recorder();
    store.subscribe(subscriber);

    expect(titlesHandedTo(subscriber)).toEqual(['Kept']);
  });

  it('hands nothing more to a subscriber once it unsubscribes', () => {
    const store = browserStore();
    const first = recorder();
    const second = recorder();
    store.subscribe(first);
    const unsubscribe = store.subscribe(second);

    unsubscribe();
    const id = store.add({ title: 'After' });
    store.dismiss(id);

    expect(second.add).not.toHaveBeenCalled();
    expect(second.dismiss).not.toHaveBeenCalled();
    expect(titlesHandedTo(first)).toEqual(['After']);
    expect(first.dismiss).toHaveBeenCalledWith(id);
  });

  it('queues toasts again once the last subscriber unsubscribes', () => {
    const store = browserStore();
    const unsubscribe = store.subscribe(recorder());
    unsubscribe();

    store.add({ title: 'Waiting' });
    const subscriber = recorder();
    store.subscribe(subscriber);

    expect(titlesHandedTo(subscriber)).toEqual(['Waiting']);
  });

  it('shares one store between two copies of the module', async () => {
    vi.resetModules();
    const copy = await import('./toast-store');
    expect(copy.toastStore).not.toBe(toastStore);

    const subscriber = recorder();
    toastStore.subscribe(subscriber);
    copy.toast({ title: 'From the other copy' });

    expect(titlesHandedTo(subscriber)).toEqual(['From the other copy']);
  });

  it('never gives two toasts the same id across two copies of the module', async () => {
    // Two fresh copies over cleared shared state, so neither copy has raised a
    // toast before: their ids differ only if the copies share one counter.
    delete (globalThis as Record<symbol, unknown>)[STATE_KEY];
    vi.resetModules();
    const first = await import('./toast-store');
    vi.resetModules();
    const second = await import('./toast-store');
    expect(second.toastStore).not.toBe(first.toastStore);

    const firstId = first.toast({ title: 'One' });
    const secondId = second.toast({ title: 'Two' });

    expect(secondId).not.toBe(firstId);
  });
});

describe('toast()', () => {
  it('hands toasts and dismissals to the store', () => {
    const subscriber = recorder();
    toastStore.subscribe(subscriber);

    const id = toast({ variant: 'ok', title: 'Saved' });
    toast.dismiss(id);

    expect(subscriber.add).toHaveBeenCalledWith({ variant: 'ok', title: 'Saved', id });
    expect(subscriber.dismiss).toHaveBeenCalledWith(id);
  });

  it('neither throws nor queues a toast where there is no window', () => {
    vi.stubGlobal('window', undefined);
    expect(() => toast({ title: 'On a server' })).not.toThrow();
    vi.unstubAllGlobals();

    const subscriber = recorder();
    toastStore.subscribe(subscriber);

    expect(subscriber.add).not.toHaveBeenCalled();
  });
});
