import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }
const isTest = Boolean(process.env.VITEST)

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: isTest
    ? {
        alias: {
          'virtual:pwa-register/react': fileURLToPath(new URL('./src/test/pwaRegisterStub.ts', import.meta.url)),
        },
      }
    : undefined,
  plugins: [
    react(),
    tailwindcss(),
    ...(!isTest
      ? [
          VitePWA({
            registerType: 'prompt',
            // The glob below already covers every manifest icon in public/icons.
            includeManifestIcons: false,
            workbox: {
              cleanupOutdatedCaches: true,
              globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
            },
            manifest: {
              lang: 'zh-CN',
              name: 'Pocket 随身拍摄指南',
              short_name: 'Pocket 指南',
              start_url: './',
              scope: './',
              display: 'standalone',
              theme_color: '#0A0B0E',
              background_color: '#0A0B0E',
              icons: [
                { src: 'icons/icon-192.png', type: 'image/png', sizes: '192x192' },
                { src: 'icons/icon-512.png', type: 'image/png', sizes: '512x512' },
                { src: 'icons/icon.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'any' },
                { src: 'icons/icon-maskable.svg', type: 'image/svg+xml', sizes: 'any', purpose: 'maskable' },
              ],
            },
          }),
        ]
      : []),
  ],
})
