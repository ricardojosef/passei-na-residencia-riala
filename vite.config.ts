import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const pacote = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

// O GitHub Pages serve o site em /<nome-do-repositório>/.
const BASE = '/passei-na-residencia-riala/'

export default defineConfig({
  base: BASE,
  define: {
    __VERSAO_APP__: JSON.stringify(pacote.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'icone.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: BASE,
        name: 'Riala · Residência',
        short_name: 'Riala',
        description: 'Painel pessoal de estudos para a residência.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#f1f6f5',
        theme_color: '#1f4e5f',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico,webmanifest}', '**/lexend-latin-wght*.woff2'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    // O Firebase sozinho passa de 500 kB. O service worker guarda tudo no aparelho, então só pesa no 1º acesso.
    chunkSizeWarningLimit: 1200,
  },
  server: {
    host: true,
  },
})
