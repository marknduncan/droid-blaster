import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so Capacitor can load the bundle from the native app bundle.
  base: './',
  server: {
    host: true,
    port: 5173,
    // Do not silently hop to 5174 while an old process keeps serving 5173.
    strictPort: true,
    allowedHosts: true,
    // Local DEV → Herd Laravel API for shared high scores.
    proxy: {
      '/api': {
        target: 'http://markduncan.me.test',
        changeOrigin: true,
      },
    },
    watch: {
      // cap copy rewrites these; watching them reloads the game mid-session.
      ignored: ['**/android/**', '**/ios/**', '**/dist/**'],
    },
  },
  // Same URL as DEV so playtesting does not bounce between ports.
  preview: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://markduncan.me.test',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
});
