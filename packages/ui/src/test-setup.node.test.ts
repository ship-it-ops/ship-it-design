// @vitest-environment node
import { expect, it } from 'vitest';

it('loads without a window', async () => {
  expect(typeof window).toBe('undefined');
  await expect(import('./test-setup')).resolves.toBeDefined();
  expect(globalThis.ResizeObserver).toBeTypeOf('function');
  expect(globalThis.IntersectionObserver).toBeTypeOf('function');
});
