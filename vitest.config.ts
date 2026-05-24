import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Padrão node; testes de componente podem usar // @vitest-environment jsdom
    environment: 'node',
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**', 'out/**']
  }
})
