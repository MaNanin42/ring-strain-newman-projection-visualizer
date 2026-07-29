import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    ...(command === 'serve'
      ? {
          optimizeDeps: {
            noDiscovery: true,
            include: [],
          },
        }
      : {}),
    server: {
      // AI Studio exports may set DISABLE_HMR. Local development keeps normal
      // Vite hot reload unless that environment variable is explicitly set.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
