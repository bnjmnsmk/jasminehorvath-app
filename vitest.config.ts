import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts on purpose: the Cloudflare plugin there
// starts a Workers runtime, which unit tests don't need.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    // polyfills.ts must come first: it has to run before React is loaded.
    setupFiles: ['./src/tests/polyfills.ts', './src/tests/setup.ts'],
    include: ['src/tests/**/*.test.{ts,tsx}'],
  },
})
