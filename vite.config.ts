import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [],
        manifest: {
          id: '/',
          name: 'RUVYQO — Your Ride. Your Way.',
          short_name: 'RUVYQO',
          description:
            'Planned intercity and local carpooling across Pune, Mumbai, Nashik, Nagpur, and Maharashtra.',
          lang: 'en-IN',
          dir: 'ltr',
          theme_color: '#101D35',
          background_color: '#0A1426',
          display: 'standalone',
          display_override: ['standalone', 'minimal-ui'],
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          prefer_related_applications: false,
          categories: ['travel', 'navigation', 'lifestyle'],
          launch_handler: {
            client_mode: ['navigate-existing', 'auto'],
          },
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
          shortcuts: [
            {
              name: 'Find a Ride',
              short_name: 'Search',
              description: 'Search planned intercity and local carpool rides',
              url: '/search',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'Publish a Ride',
              short_name: 'Publish',
              description: 'Share empty seats on your upcoming journey',
              url: '/publish',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
            {
              name: 'My Bookings',
              short_name: 'Bookings',
              description: 'View upcoming bookings and trip receipts',
              url: '/bookings',
              icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
            },
          ],
          screenshots: [
            {
              src: '/store/screenshot-mobile-home.png',
              sizes: '824x1630',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'RUVYQO home screen and ride search on mobile',
            },
            {
              src: '/store/screenshot-mobile-search.png',
              sizes: '824x1630',
              type: 'image/png',
              form_factor: 'narrow',
              label: 'Browse planned carpool rides across Maharashtra',
            },
            {
              src: '/store/screenshot-desktop-home.png',
              sizes: '1280x720',
              type: 'image/png',
              form_factor: 'wide',
              label: 'RUVYQO desktop ride search and booking experience',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          // Keep HTML network-first via runtimeCaching so a deploy never serves stale
          // index.html pointing at deleted hashed JS/CSS bundles (white screen).
          globPatterns: ['**/*.{js,css,ico,png,svg,jpg,woff,woff2}'],
          globIgnores: [
            '**/assets/aistudio/**',
            'assets/aistudio/**',
            '**/store/**',
            'store/**',
            '**/.well-known/**',
            '.well-known/**',
            'index.html',
          ],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({request, url}) =>
                request.mode === 'navigate' &&
                !url.pathname.startsWith('/__/') &&
                !url.pathname.startsWith('/__cookie_check') &&
                !url.pathname.startsWith('/.well-known/'),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'ruvyqo-pages-v1',
                networkTimeoutSeconds: 4,
                cacheableResponse: {
                  statuses: [200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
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
                cacheName: 'google-fonts-webfonts',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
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
          navigateFallbackAllowlist: [/^\/$/],
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
