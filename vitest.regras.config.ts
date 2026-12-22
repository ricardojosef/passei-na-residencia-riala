import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['testes/regras/**/*.test.ts'],
    environment: 'node',
    testTimeout: 20_000,
    fileParallelism: false,
  },
})
