import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5055',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5055',
        changeOrigin: true,
      },
      '/sitemap.xml': {
        target: 'http://localhost:5055',
        changeOrigin: true,
      },
      '/robots.txt': {
        target: 'http://localhost:5055',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          icons: ['lucide-react'],
          vision: ['@mediapipe/tasks-vision'],
        },
      },
    },
  },
});
