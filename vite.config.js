import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React app lives in /client; API calls to /api are proxied to Express on port 5000.
export default defineConfig({
  root: 'client',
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
  build: { outDir: '../dist', emptyOutDir: true },
});
