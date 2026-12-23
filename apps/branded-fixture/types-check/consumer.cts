/* eslint-disable @typescript-eslint/no-require-imports -- this file checks how `require` is typed */
// A CommonJS consumer. On `node16`, TypeScript must type these `require`s from the packages'
// `.d.cts` files. Typed from the ES `.d.ts` files, each one is error TS1471.
import tokens = require('@ship-it-ui/tokens');
import theme = require('@ship-it-ui/ui/theme');

export const script: string = theme.themeScript();
export const mode: theme.ThemeMode = 'system';
export const gap: string = tokens.spacing[4];
