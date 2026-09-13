import { defineConfig } from 'tsup'

// Built (not source-exported like @repo/api-client) because apps/api compiles with plain
// `nest build`/tsc under node10 resolution and cannot consume raw .ts from outside its rootDir.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  target: 'es2022'
})
