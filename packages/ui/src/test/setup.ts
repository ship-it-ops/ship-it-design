import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';
import * as axeMatchers from 'vitest-axe/matchers';
import 'vitest-axe/extend-expect';

import '../test-setup';

// vitest-axe registers `toHaveNoViolations` against Vitest's expect.
expect.extend(axeMatchers);

// Suppress a noisy upstream act() warning from `@radix-ui/react-toast`:
// `ToastAnnounce` schedules a 1-second `setTimeout` to flip its
// `isAnnounced` state, and that timer fires after the test body has moved
// on — outside React's act scope. We can't wrap it from user-land, and
// using fake timers across every Toast test is invasive. Filter only this
// exact message so genuine act warnings still surface.
const originalConsoleError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  const first = args[0];
  if (
    typeof first === 'string' &&
    first.includes('An update to ToastAnnounce inside a test was not wrapped in act')
  ) {
    return;
  }
  originalConsoleError(...args);
};

afterEach(() => {
  cleanup();
});
