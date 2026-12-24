import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// File OCR disajikan dari situs sendiri, bukan CDN. Versi ada di alamatnya supaya cache lama tidak terpakai.
const ocr = `/ocr/${JSON.parse(readFileSync('node_modules/tesseract.js/package.json', 'utf8')).version}`
mkdirSync(`public${ocr}`, { recursive: true })
for (const file of [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  'tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js',
  '@tesseract.js-data/ind/4.0.0_best_int/ind.traineddata.gz',
]) copyFileSync(`node_modules/${file}`, `public${ocr}/${file.split('/').pop()}`)

export default defineConfig({
  define: { __OCR_PATH__: JSON.stringify(ocr) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'SandwichBank',
        short_name: 'SandwichBank',
        description: 'Catatan uang untuk generasi sandwich',
        lang: 'id',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffcf40',
        theme_color: '#ffcf40',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        // Besar, jadi baru diunduh saat scan pertama, lalu disimpan untuk dipakai offline.
        globIgnores: ['ocr/**'],
        runtimeCaching: [{
          urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/ocr/'),
          handler: 'CacheFirst',
          options: { cacheName: 'ocr', expiration: { maxEntries: 6 }, cacheableResponse: { statuses: [200] } },
        }],
      },
    }),
  ],
})
