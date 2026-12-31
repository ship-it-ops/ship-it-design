import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const observers = ['ResizeObserver', 'IntersectionObserver'] as const;
const elementMethods = [
  'scrollIntoView',
  'scrollTo',
  'hasPointerCapture',
  'setPointerCapture',
  'releasePointerCapture',
] as const;

const stubs: [string, object][] = [
  ...observers.map((name): [string, object] => [name, globalThis]),
  ['matchMedia', window],
  ...elementMethods.map((name): [string, object] => [name, Element.prototype]),
];

/** Runs the module again, as a second copy of it would run. */
async function loadAgain() {
  vi.resetModules();
  await import('./test-setup');
}

describe('the stubs', () => {
  let originals: (PropertyDescriptor | undefined)[];

  beforeEach(() => {
    originals = stubs.map(([name, owner]) => Object.getOwnPropertyDescriptor(owner, name));
    stubs.forEach(([name, owner]) => Reflect.deleteProperty(owner, name));
  });

  afterEach(() => {
    stubs.forEach(([name, owner], index) => {
      Reflect.deleteProperty(owner, name);
      const original = originals[index];
      if (original) Object.defineProperty(owner, name, original);
    });
  });

  it.each(stubs)('adds %s when it is missing', async (name, owner) => {
    expect(Reflect.get(owner, name)).toBeUndefined();
    await loadAgain();
    expect(Reflect.get(owner, name)).toBeTypeOf('function');
  });

  it.each(stubs)('leaves an existing %s alone', async (name, owner) => {
    const existing = () => undefined;
    Object.defineProperty(owner, name, { value: existing, configurable: true, writable: true });
    await loadAgain();
    expect(Reflect.get(owner, name)).toBe(existing);
  });

  it('observes without doing anything', async () => {
    await loadAgain();
    const resize = new ResizeObserver(() => undefined);
    const intersection = new IntersectionObserver(() => undefined);
    for (const observer of [resize, intersection]) {
      expect(() => {
        observer.observe(document.body);
        observer.unobserve(document.body);
        observer.disconnect();
      }).not.toThrow();
    }
    expect(intersection.takeRecords()).toEqual([]);
  });

  it('matches no media query, and takes old and new listeners', async () => {
    await loadAgain();
    const list = window.matchMedia('(min-width: 1px)');
    const listener = () => undefined;
    expect(list.matches).toBe(false);
    expect(list.media).toBe('(min-width: 1px)');
    expect(() => {
      list.addListener(listener);
      list.removeListener(listener);
      list.addEventListener('change', listener);
      list.removeEventListener('change', listener);
    }).not.toThrow();
  });

  it('has elements that scroll nowhere and capture no pointer', async () => {
    await loadAgain();
    const element = document.createElement('div');
    expect(() => {
      element.scrollIntoView();
      element.scrollTo({ left: 10 });
      element.setPointerCapture(1);
      element.releasePointerCapture(1);
    }).not.toThrow();
    expect(element.hasPointerCapture(1)).toBe(false);
  });
});

describe('the blur filter', () => {
  const onBlur = vi.fn();

  beforeEach(() => {
    onBlur.mockClear();
    window.addEventListener('blur', onBlur);
  });

  afterEach(() => {
    window.removeEventListener('blur', onBlur);
    document.body.replaceChildren();
  });

  it('stops a blur of the window that names where focus went', () => {
    window.dispatchEvent(new FocusEvent('blur', { relatedTarget: document.body }));
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('lets a real blur of the window through', () => {
    window.dispatchEvent(new FocusEvent('blur'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('lets the blur of an element through when focus moves to another', () => {
    const from = document.createElement('input');
    const to = document.createElement('input');
    document.body.append(from, to);
    const onInputBlur = vi.fn();
    from.addEventListener('blur', onInputBlur);

    from.focus();
    to.focus();

    expect(onInputBlur).toHaveBeenCalledTimes(1);
    expect(onInputBlur.mock.calls[0]?.[0]).toHaveProperty('relatedTarget', to);
  });

  it('is added once when the module is loaded twice', async () => {
    await loadAgain();
    await loadAgain();
    // Every copy of the filter would read `relatedTarget` of a blur that it lets through.
    const readRelatedTarget = vi.fn(() => null);
    const event = new FocusEvent('blur');
    Object.defineProperty(event, 'relatedTarget', { get: readRelatedTarget });
    window.dispatchEvent(event);
    expect(readRelatedTarget).toHaveBeenCalledTimes(1);
  });
});
