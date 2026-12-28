import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // The glob below already covers every manifest icon in public/icons.
      includeManifestIcons: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
      manifest: {
        lang: 'zh-CN',
        name: 'Pocket 4P 随身拍摄指南',
        short_name: 'Pocket 4P',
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
  ],
})
