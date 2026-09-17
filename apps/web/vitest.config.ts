import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const require = createRequire(import.meta.url)
const resolvePackage = (name: string) => dirname(require.resolve(`${name}/package.json`))

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./', import.meta.url)),
      // Radix resolves its own React copy in the workspace, and two Reacts break every hook the
      // moment a test renders a @repo/ui component. Next dedupes these when it bundles.
      react: resolvePackage('react'),
      'react-dom': resolvePackage('react-dom')
    }
  },
  test: {
    environment: 'jsdom',
    include: ['**/*.spec.{ts,tsx}'],
    exclude: ['node_modules', '.next'],
    setupFiles: ['./vitest.setup.ts']
  }
})
