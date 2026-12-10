import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const NIGHT = '#07040f';

// `vite build --mode site` : simple site web (pas d'appli installable ni de mode hors ligne), dans dist-site/.
export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // Appli installable et hors ligne : tout est mis en cache (les sons sont synthétisés, rien à télécharger).
    VitePWA({
      disable: mode === 'site',
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'P4 IN DE BEAT',
        short_name: 'P4 IN DE BEAT',
        description: 'Ton premier beat, ce soir. Studio de beatmaking gratuit pour débutants, sans compte.',
        lang: 'fr',
        start_url: '/studio',
        scope: '/',
        display: 'standalone',
        background_color: NIGHT,
        theme_color: NIGHT,
        categories: ['music', 'education'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: mode === 'site' ? { outDir: 'dist-site' } : undefined,
  test: { environment: 'node' },
}));
