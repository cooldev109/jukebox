import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
                runtimeCaching: [
                    {
                        urlPattern: /\/covers\/.*/i,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'covers',
                            expiration: { maxEntries: 500, maxAgeSeconds: 30 * 24 * 60 * 60 },
                        },
                    },
                    {
                        urlPattern: /\/api\/songs/i,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'songs-api',
                            expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 },
                        },
                    },
                ],
            },
            manifest: {
                name: 'Jukebox',
                short_name: 'Jukebox',
                description: 'Digital Jukebox - Select and play your favorite songs',
                theme_color: '#1a1a2e',
                background_color: '#1a1a2e',
                display: 'standalone',
                orientation: 'portrait',
                start_url: '/',
                icons: [
                    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
                    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                ],
            },
        }),
    ],
    server: {
        port: 5173,
        host: true,
    },
});
//# sourceMappingURL=vite.config.js.map