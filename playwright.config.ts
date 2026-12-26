import { defineConfig, devices } from '@playwright/test'

const PORTA = 5174
const URL_BASE = `http://127.0.0.1:${PORTA}/passei-na-residencia-riala/`

/**
 * Testes de ponta a ponta no WebKit (o motor do Safari), com tamanhos de iPad e iPhone.
 * Rodam contra os emuladores do Firebase: `npm run test:e2e`.
 * Um teste por vez, porque todos usam o mesmo emulador.
 */
export default defineConfig({
  testDir: 'testes/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: URL_BASE,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      // O perfil do Playwright usa 944 px de largura; o iPad de verdade tem 1180 × 820 em paisagem.
      name: 'ipad-paisagem',
      use: { ...devices['iPad (gen 11) landscape'], viewport: { width: 1180, height: 820 } },
    },
    { name: 'ipad-retrato', use: { ...devices['iPad (gen 11)'] } },
    {
      // Split View: o app ocupa metade da tela do iPad em paisagem.
      name: 'ipad-split-view',
      use: { ...devices['iPad (gen 11) landscape'], viewport: { width: 590, height: 820 } },
    },
    { name: 'iphone', use: { ...devices['iPhone 16'] } },
  ],
  webServer: {
    command: `npx vite --mode emulador --port ${PORTA} --strictPort`,
    url: URL_BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
