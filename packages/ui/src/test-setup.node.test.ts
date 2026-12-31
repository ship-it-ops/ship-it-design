// @vitest-environment node
import { expect, it } from 'vitest';

it('loads without a window, and adds nothing a server does not have', async () => {
  expect(typeof window).toBe('undefined');
  await expect(import('./test-setup')).resolves.toBeDefined();
  expect(globalThis.ResizeObserver).toBeUndefined();
  expect(globalThis.IntersectionObserver).toBeUndefined();
});
