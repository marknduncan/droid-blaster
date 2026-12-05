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
    watch: {
      // cap copy rewrites these; watching them reloads the game mid-session.
      ignored: ['**/android/**', '**/ios/**', '**/dist/**'],
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
});
