import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // Roda em UTC de propósito: o código precisa acertar America/Sao_Paulo sozinho.
    env: { TZ: 'UTC' },
  },
})
