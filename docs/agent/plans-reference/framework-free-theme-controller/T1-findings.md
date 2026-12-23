# T1 findings — spike for a theme controller not tied to Next.js

These are the results of task T1 of the plan [framework-free-theme-controller](../../plans/framework-free-theme-controller.md). Every card after T1 reads this file first. The spike ran at commit `7282ea4` with Node 24.14.0, pnpm 9.12.0, tsup 8.5.1, React and React DOM 19.3.1, jsdom 29.1.1, vitest 5.1.2 and Next.js 16.5.1 (Turbopack). All its edits were temporary and have been reverted; `packages/ui/dist` was rebuilt without the stub.

The stub used for every question was the module from the card, in `packages/ui/src/theme/stub.ts`, re-exported by `packages/ui/src/theme.ts` and, for the spike only, by `packages/ui/src/index.ts`.

## Q1 — A second entry builds free of React and the directive

Answer: yes. With a second entry and tsup's default settings (code splitting on for ESM), the theme entry and the chunk it loads carry no `'use client'` and no `react` import, while the built root keeps `'use client';` on its first line; `splitting: false` was not needed.

Evidence:

- `pnpm exec turbo run build --filter=@ship-it-ui/ui --force` printed `CLI Building entry: src/index.ts, src/theme.ts`, then `ESM dist/chunk-46KI2MOB.js 454.00 B`, `ESM dist/theme.js 206.00 B`, `CJS dist/theme.cjs 1.54 KB`, `DTS dist/theme.d.ts 217.00 B`, `DTS dist/theme.d.cts 217.00 B`, and `3 successful, 3 total`.
- The file list of `packages/ui/dist`: `chunk-46KI2MOB.js`, `chunk-46KI2MOB.js.map`, `index.cjs`, `index.cjs.map`, `index.d.cts`, `index.d.ts`, `index.js`, `index.js.map`, `theme.cjs`, `theme.cjs.map`, `theme.d.cts`, `theme.d.ts`, `theme.js`, `theme.js.map`.
- First lines: `index.js` is `'use client';`; `index.cjs` is `'use client';`; `theme.js` is `import {` (it only re-exports from `./chunk-46KI2MOB.js`); `theme.cjs` is `"use strict";`; the chunk `chunk-46KI2MOB.js` is `// src/theme/stub.ts`.
- `grep -c "use client"` on `theme.js`, `theme.cjs` and the chunk printed 0 for each. A search for `from 'react` or `require('react` in the same three files printed 0 for each. `index.js` and `index.cjs` each hold exactly one `'use client'`, on line 1.
- `index.js` imports the same chunk on lines 3 to 7 (`import { createThemeController, getThemeController, themeScript } from "./chunk-46KI2MOB.js";`), so in ESM the root and the subpath share one module instance. `index.cjs` has no chunks: it inlines its own copy of the stub (the marker is at line 11479), and `theme.cjs` inlines another.
- `theme.d.ts` and `theme.d.cts` are identical and self-contained: three `declare function` lines and one `export { createThemeController, getThemeController, themeScript };`.
- The root declarations do not copy the shared declarations; they point at the theme entry's: line 24 of `index.d.ts` is `export { createThemeController, getThemeController, themeScript } from './theme.js';` and line 24 of `index.d.cts` is the same `from './theme.cjs';`.

For later cards:

- In `packages/ui/tsup.config.ts`, the line that worked is `entry: ['src/index.ts', 'src/theme.ts'],`. Leave `format`, `dts`, `treeshake: false`, `external` and the `preserveDirectivesPlugin` setting as they are; nothing else in the file needed to change.
- In `packages/ui/package.json`, the `exports` entry that worked, placed right after `"."`, is `"./theme": { "types": "./dist/theme.d.ts", "import": "./dist/theme.js", "require": "./dist/theme.cjs" }`.
- A file `src/theme.ts` and a folder `src/theme/` can live side by side: `from './theme'` resolves to the file `theme.ts` (the folder has no `index.ts`), both in esbuild and in the declaration build.
- Types the root exports from `src/theme/` will likewise reach `index.d.ts` as imports from `./theme.js` (and `index.d.cts` from `./theme.cjs`), so the root's types depend on `dist/theme.d.ts` and `dist/theme.d.cts` being published; `"files": ["dist", …]` already covers them.
- The ESM chunk's file name carries a hash and changes with its content. Nothing may refer to it by name; tests that inspect the build should follow the `import` lines of `theme.js`.
- Because the CJS root and the CJS subpath each carry their own copy of the code, the controller must live on `globalThis` (see Q4); a module-level variable would give two controllers to a CJS consumer that loads both.

## Q2 — The subpath imports in Node and in a server layout

Answer: yes. Plain Node loads `@ship-it-ui/ui/theme` both as ESM and as CJS, and the docs site's server layout (no `'use client'`) imports it and renders its text into every exported page.

Evidence:

- `(cd apps/branded-fixture && node --input-type=module -e "import('@ship-it-ui/ui/theme').then((m) => console.log(typeof m.themeScript, m.themeScript()))")` printed `function /*ship-it-theme-stub*/` and exited 0.
- `(cd apps/branded-fixture && node -e "const m = require('@ship-it-ui/ui/theme'); console.log(typeof m.createThemeController, m.themeScript())")` printed `function /*ship-it-theme-stub*/` and exited 0.
- With `import { themeScript } from '@ship-it-ui/ui/theme';` added to `apps/docs-site/app/layout.tsx` and `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />` rendered in `<head>` after the existing script, `pnpm exec turbo run build --filter=docs-site` printed `Next.js 16.5.1 (Turbopack)`, `Compiled successfully`, `Generating static pages using 17 workers (149/149)`, `11 successful, 11 total`, and exited 0.
- `grep -c "ship-it-theme-stub" apps/docs-site/out/index.html` printed `1` (the page is a few long lines; the marker appears both as `<script>/*ship-it-theme-stub*/</script>` in `<head>` and in the page's React Server Components payload). 148 `index.html` files under `apps/docs-site/out` held the marker.
- The docs build's own checks were unchanged: `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` printed 0 and the same for "No props metadata" printed 7.

For later cards:

- In a server component, `import { themeScript } from '@ship-it-ui/ui/theme';` and `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />` work as written; the layout needs no `'use client'` and no client wrapper.
- A one-off Node check of the subpath must run inside `apps/branded-fixture` or `apps/docs-site`, as the conventions say.

## Q3 — Hydrating a document over a script that changed `<html>`

Answer: yes, and a test in `packages/ui` shows it. In jsdom, hydrating the whole document over an inline script that set `data-theme` logs nothing when `<html>` carries `suppressHydrationWarning`, and logs one hydration mismatch naming `data-theme` when it does not; the same holds with `nonce="abc"`.

Evidence:

- `pnpm --filter @ship-it-ui/ui exec vitest run src/theme/spike-hydration` printed `Tests 4 passed (4)` (quiet and loud case, each without and with `nonce="abc"`).
- `renderToString(tree(true))` gave `<html lang="en"><head><script>document.documentElement.setAttribute('data-theme','light')</script></head><body><p>Body</p></body></html>` (with `nonce="abc"` on the `script` in the nonce case). `document.open(); document.write(markup); document.close();` worked in the test's own document and ran the inline script: vitest's jsdom environment defaults to `runScripts: 'dangerously'`, so a separate `new JSDOM(...)` was not needed. `data-theme` read `light` afterwards.
- Quiet case: `console.error` was called 0 times.
- Loud case (`suppressHydrationWarning={false}` on `<html>`): exactly one call, starting `A tree hydrated but some attributes of the server rendered HTML didn't match the client properties. This won't be patched up.` and ending with the diff `<html lang="en" suppressHydrationWarning={false} -   data-theme="light">`.
- An extra probe, beyond the card: browsers blank a script's `nonce` attribute after parsing it when the page's Content Security Policy came in a header; jsdom does not (`getAttribute('nonce')` still read `abc`). Simulating it with `script.setAttribute('nonce', '')` before hydrating, React logged a mismatch (`+ nonce="abc"`, `- nonce=""`) when the `script` element lacked `suppressHydrationWarning`, and nothing when it had it. In every case `data-theme` was still `light` after hydration: React does not remove the attribute.

For later cards:

- `suppressHydrationWarning` is needed in two places. The app's `<html>`, which the script changes, needs it; the `ThemeScript` component cannot add it there, so its docs must tell the app to. The component's own `<script>` should carry it too, so a nonce the browser blanked does not report a mismatch.
- The recipe, as it ran, with `SCRIPT` and `tree(suppress)` exactly as the card defines them (`act` from `react`; the ui test setup already sets the act environment):

```tsx
import { act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

let root: Root | undefined;
afterEach(() => {
  if (root) act(() => root!.unmount());
  root = undefined;
  vi.restoreAllMocks();
});

it('stays quiet with suppressHydrationWarning', async () => {
  const markup = renderToString(tree(true));
  document.open();
  document.write(markup);
  document.close();
  expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => {
    root = hydrateRoot(document, tree(true));
  });
  expect(error).not.toHaveBeenCalled();
});
```

- Spy on `console.error` after `document.write`, not before, so only hydration is measured. The test that shows the error is the same with `tree(false)` and `expect(error.mock.calls.map((a) => a.map(String).join(' ')).some((m) => m.includes('data-theme'))).toBe(true)`.
- Six such tests ran one after another in one file, each rewriting the document, without trouble. Whether they disturb React Testing Library tests in the same file was not tried; keeping them in a file of their own avoids the question.

## Q4 — The ESM and CJS copies share one controller

Answer: yes. The controller made through the ESM subpath is the one `getThemeController()` returns from the CJS subpath and from the CJS root, although all three are separate copies of the code.

Evidence:

- A temporary `apps/branded-fixture/spike-shared-controller.test.ts`, first line `// @vitest-environment jsdom`, imported `createThemeController` from `@ship-it-ui/ui/theme` and loaded `@ship-it-ui/ui/theme` and `@ship-it-ui/ui` through `createRequire(import.meta.url)`. `pnpm --filter branded-fixture exec vitest run spike-shared-controller.test.ts` printed `Tests 1 passed (1)`.
- `require.resolve` gave `packages/ui/dist/theme.cjs` and `packages/ui/dist/index.cjs`. The three `createThemeController` functions (ESM subpath, CJS subpath, CJS root) were pairwise different (`!==` printed `true true true`), so the sharing comes from `globalThis[Symbol.for('@ship-it-ui/theme-controller')]` and not from a shared module.
- jsdom loaded although `apps/branded-fixture` does not declare it (`typeof document` was `object`). It resolved to the repository's root `node_modules/jsdom`, because the workspace installs with `node-linker=hoisted` (see `.npmrc`). This works only by hoisting; T4 should still add it to the app's development dependencies as planned.

For later cards:

- Keep the slot key exactly `Symbol.for('@ship-it-ui/theme-controller')` and read it through `globalThis`; `createThemeController` returns the existing controller when the slot is filled.
- The test shape that worked:

```ts
// @vitest-environment jsdom
import { createRequire } from 'node:module';

import { createThemeController } from '@ship-it-ui/ui/theme';
import { expect, it } from 'vitest';

const require = createRequire(import.meta.url);

it('shares one controller across the ESM and CJS copies', () => {
  const cjsTheme = require('@ship-it-ui/ui/theme') as {
    getThemeController: () => object | undefined;
  };
  const cjsRoot = require('@ship-it-ui/ui') as { getThemeController: () => object | undefined };
  const esm = createThemeController();
  expect(cjsTheme.getThemeController()).toBe(esm);
  expect(cjsRoot.getThemeController()).toBe(esm);
});
```

- In the real build the root does not export `getThemeController` (the conventions keep the theme functions on the subpath). To prove the CJS root shares the controller, read the slot directly, `(globalThis as Record<symbol, unknown>)[Symbol.for('@ship-it-ui/theme-controller')]`, after using a root hook or component loaded through `require('@ship-it-ui/ui')`.

Verdict: continue
