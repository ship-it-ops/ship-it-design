// @vitest-environment jsdom
import { createRequire } from 'node:module';

import type * as UiRoot from '@ship-it-ui/ui';
import * as esm from '@ship-it-ui/ui/theme';
import type * as ReactModule from 'react';
import type * as ReactDomClient from 'react-dom/client';
import { afterEach, beforeAll, expect, it } from 'vitest';

/**
 * A consumer that loads the theme entry as ESM and the root as CJS gets separate copies of
 * the theme code. They must still share one controller. The CJS root, `react` and
 * `react-dom/client` load through one `require`, so the root's hook and the renderer use the
 * same React.
 */
const require = createRequire(import.meta.url);
const cjsTheme = require('@ship-it-ui/ui/theme') as typeof esm;
const cjsRoot = require('@ship-it-ui/ui') as typeof UiRoot;
const React = require('react') as typeof ReactModule;
const { createRoot } = require('react-dom/client') as typeof ReactDomClient;

const STORAGE_KEY = 'fixture-theme';

let root: ReactDomClient.Root | undefined;
let container: HTMLElement | undefined;

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

afterEach(() => {
  // Unmount first, so no component still listens when the controller goes.
  if (root) React.act(() => root?.unmount());
  root = undefined;
  container?.remove();
  container = undefined;
  cjsTheme.getThemeController()?.destroy();
  localStorage.clear();
  document.cookie = `${STORAGE_KEY}=; path=/; max-age=0`;
  document.documentElement.removeAttribute('data-theme');
  delete (window as unknown as Record<string, unknown>).__shipItThemeScript;
});

function ModeProbe(): ReactModule.ReactElement {
  const { mode } = cjsRoot.useThemeMode();
  return React.createElement('p', null, mode ?? 'none');
}

it('shares one controller between the ESM and CJS copies, and the CJS root follows it', async () => {
  expect(cjsTheme.getThemeController()).toBeUndefined();

  const controller = esm.createThemeController({ storageKey: STORAGE_KEY });
  expect(cjsTheme.getThemeController()).toBe(controller);

  controller.start();
  cjsTheme.getThemeController()!.setMode('light');
  expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  expect(localStorage.getItem(STORAGE_KEY)).toBe('light');

  container = document.createElement('div');
  document.body.append(container);
  await React.act(async () => {
    root = createRoot(container!);
    root.render(React.createElement(ModeProbe));
  });
  expect(container.textContent).toBe('light');

  await React.act(async () => {
    esm.getThemeController()!.setMode('dark');
  });
  expect(container.textContent).toBe('dark');
});
