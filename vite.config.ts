import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so Capacitor can load the bundle from the native app bundle.
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1600,
  },
});
