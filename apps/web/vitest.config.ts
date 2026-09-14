import { defineConfig } from 'vitest/config';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  // tsconfig sets `jsx: preserve` because Next owns the JSX transform in the
  // app build. Vitest compiles the same files itself, so it needs to be told
  // to use the automatic runtime rather than falling back to classic.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
