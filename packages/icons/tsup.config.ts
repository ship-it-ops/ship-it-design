import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts', 'src/glyph.tsx', 'src/glyphs.ts', 'src/logos.ts'],
  format: ['esm', 'cjs'],
  tsconfig: './tsconfig.build.json',
  dts: true,
  // The entries share their chunks in both formats (tsup splits only ESM by default), so `iconData`
  // from the root and an export of `./glyphs` are the same object.
  splitting: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  external: ['react', 'react-dom'],
});
