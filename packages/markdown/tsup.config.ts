import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { preserveDirectivesPlugin } from 'esbuild-plugin-preserve-directives';
import { defineConfig } from 'tsup';

// The page code is compiled with the id of the frame it will draw in, so it can refuse a copy of
// the frame from another build. scripts/build-frame.mjs writes the id before tsup runs.
const frameBuildFile = fileURLToPath(new URL('./mermaid-frame/build.json', import.meta.url));
if (!existsSync(frameBuildFile)) {
  throw new Error(`${frameBuildFile} does not exist: run node scripts/build-frame.mjs first.`);
}
const { build: frameBuild } = JSON.parse(readFileSync(frameBuildFile, 'utf8')) as {
  build: string;
};

export default defineConfig({
  entry: ['src/index.ts', 'src/mermaid.ts'],
  format: ['esm'],
  tsconfig: './tsconfig.build.json',
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: false,
  external: [/^react/, /^@ship-it-ui\//, /^remark-/, /^mermaid/, /^dompurify/],
  define: { __SHIP_MERMAID_FRAME_BUILD__: JSON.stringify(frameBuild) },
  esbuildPlugins: [
    preserveDirectivesPlugin({
      directives: ['use client', 'use server'],
      include: /\.(js|ts|jsx|tsx)$/,
      exclude: /node_modules/,
    }),
  ],
});
