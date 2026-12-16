// An ES module consumer. On `node16`, TypeScript types these imports from the packages'
// `.d.ts` files.
import { spacing } from '@ship-it-ui/tokens';
import { themeScript, type ThemeMode } from '@ship-it-ui/ui/theme';

export const script: string = themeScript();
export const mode: ThemeMode = 'system';
export const gap: string = spacing[4];
