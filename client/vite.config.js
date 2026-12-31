import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    // Запити /api під час розробки передаються серверу Express
    proxy: { '/api': 'http://localhost:4000' },
  },
});
