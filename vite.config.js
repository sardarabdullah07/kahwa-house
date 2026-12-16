import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React app lives in /client; API calls to /api are proxied to Express on port 5000.
// `npm run build:pages` makes the static GitHub Pages demo: served under /kahwa-house/,
// with the API answered in the browser by client/src/demo/mockApi.js.
export default defineConfig(({ mode }) => ({
  root: 'client',
  base: mode === 'pages' ? '/kahwa-house/' : '/',
  define: { 'import.meta.env.VITE_DEMO': JSON.stringify(mode === 'pages' ? '1' : '') },
  plugins: [react()],
  server: {
    // 127.0.0.1 so both http://localhost:5173 and http://127.0.0.1:5173 work
    // (Vite otherwise listens on IPv6 only on some Windows machines).
    host: '127.0.0.1',
    port: 5173,
    strictPort: true, // fail clearly if an old server still holds the port
    open: true, // open the store in the browser on start
    proxy: { '/api': 'http://127.0.0.1:5000' },
  },
  build: { outDir: mode === 'pages' ? '../dist-pages' : '../dist', emptyOutDir: true },
}));
