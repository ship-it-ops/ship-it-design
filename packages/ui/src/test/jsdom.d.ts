// jsdom ships no types and `@types/jsdom` is not installed. This declares only the
// part of its API that `src/theme/script.acceptance.test.ts` uses.
declare module 'jsdom' {
  export class JSDOM {
    constructor(
      html?: string,
      options?: {
        runScripts?: 'dangerously';
        url?: string;
        beforeParse?: (window: Window & typeof globalThis) => void;
      },
    );
    readonly window: Window & typeof globalThis;
  }
}
