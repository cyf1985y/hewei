import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: '雞排攤 POS',
        short_name: '雞排POS',
        description: '手機點單 + 平板看單 + 藍牙熱感列印',
        lang: 'zh-TW',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#b45309',
        background_color: '#fffbeb',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // spike 頁是獨立工具頁,不要被 SPA fallback 劫持
        navigateFallbackDenylist: [/^\/spikes\//],
      },
    }),
  ],
})
