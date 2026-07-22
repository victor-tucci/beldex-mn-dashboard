import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During dev the client proxies /api to the Express server so there are no CORS
// hurdles and the frontend can be served from a single origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
