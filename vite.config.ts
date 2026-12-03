import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = (env.VITE_BACKEND_TARGET || 'http://localhost/flow_backend').replace(
    /\/+$/,
    ''
  );

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      host: true,
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          rewrite: (reqPath) => reqPath.replace(/^\/api/, ''),
        },
        '/flow_backend/uploads': {
          target: backendTarget.replace(/\/flow_backend$/, ''),
          changeOrigin: true,
        },
      },
    },
  };
});
