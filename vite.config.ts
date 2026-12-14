import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const isGas = mode === 'gas';
  const isGh = mode === 'ghpages';
  const disablePwa = isGas || isGh;
  return {
  base: isGh ? '/labtech-nexus-lims/' : '/',
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
  },
  build: {
    outDir: isGas ? 'dist-gas' : isGh ? 'dist-gh' : 'dist',
    assetsInlineLimit: isGas ? 100000000 : undefined,
  },
  plugins: [
    react(),
    tailwindcss(),
    ...(disablePwa
      ? [
          {
            name: 'gas-pwa-stub',
            resolveId(id: string) {
              if (id === 'virtual:pwa-register') return '\0virtual:pwa-register';
            },
            load(id: string) {
              if (id === '\0virtual:pwa-register') {
                return 'export function registerSW() { return function () {}; }';
              }
            },
          },
          ...(isGas ? [viteSingleFile()] : []),
        ]
      : [
          VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'favicon.svg',
        'labtech-logo.png',
        'apple-touch-icon.png',
        'pwa-192x192.png',
        'pwa-512x512.png',
        'pwa-maskable-512x512.png',
      ],
      manifest: {
        id: '/',
        name: 'LabTech Nexus LIMS',
        short_name: 'LabTech',
        description:
          'Civil & Geotechnical Testing Laboratory Information Management System (PC & Mobile Dual-Shell UI) with offline caching and live Google Drive sync.',
        theme_color: '#2563eb',
        background_color: '#f4f7fb',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,json}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/server-docs\//,
          /^\/templates\//,
          /\.(?:pdf|xlsx?|docx?|pptx?|csv|zip)$/i,
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: /\/api\/db/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'labtech-api-db-cache',
              networkTimeoutSeconds: 4,
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 14, // 14 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\/server-docs\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'labtech-server-docs-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'labtech-static-images-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: true,
        type: 'module',
      },
    }),
        ]),
  ],
  };
});
